import { describe, expect, it, vi } from "vitest";

import { ErreurApi } from "../../common/errors/erreur-api";
import type { ClientErp, ReponseErp, RequeteErp } from "../../core/erp/client-erp";
import { creerSessionsClient, type SessionErp } from "../../core/session/sessions-client";
import { creerSourceSessionsMemoire } from "../../core/session/source-sessions";
import { creerServiceComptes } from "./comptes.service";
import type { ProfilClientErp } from "./convertir-comptes";

const PROFIL_AWA: ProfilClientErp = {
  id: "client-awa",
  prenom: "Awa",
  nom: "Diop",
  telephone: "+221770000001",
  email: "awa.diop@exemple.sn",
  ville: "Dakar",
  consentements: { sms: true, email: false, whatsapp: true },
  telephoneVerifie: false,
  dateCreation: "2026-09-01T10:00:00.000Z",
};

function sessionErp(n: number): SessionErp {
  return {
    accessToken: `acces-${n}`,
    refreshToken: `rafraichissement-${n}`,
    typeJeton: "Bearer",
    expireDansSecondes: 900,
    client: PROFIL_AWA,
  };
}

function reponse<T>(data: T, statut = 200): ReponseErp<T> {
  return {
    statut,
    data,
    meta: null,
    requestId: "r",
    versionContrat: "1.3.0",
    rejeuIdempotent: false,
  };
}

function preparer(repondre: (requete: RequeteErp) => Promise<ReponseErp<unknown>>) {
  const appeler = vi.fn(repondre);
  const client = { appeler } as unknown as ClientErp;
  const sessions = creerSessionsClient({ client, source: creerSourceSessionsMemoire() });
  return { appeler, sessions, service: creerServiceComptes({ client, sessions }) };
}

describe("service comptes", () => {
  it("connexion : envoie identifiant/motDePasse, ouvre la session, renvoie le profil converti", async () => {
    const { appeler, sessions, service } = preparer(async () => reponse(sessionErp(1)));
    const { idSession, profil } = await service.connecter(
      { identifier: "+221770000001", password: "Demo-LOmultimedia-2026" },
      "req-1",
    );

    expect(appeler).toHaveBeenCalledWith({
      methode: "POST",
      chemin: "/clients/connexion",
      corps: { identifiant: "+221770000001", motDePasse: "Demo-LOmultimedia-2026" },
      requestId: "req-1",
    });
    expect(profil).toEqual({
      id: "client-awa",
      firstName: "Awa",
      lastName: "Diop",
      phone: "+221770000001",
      email: "awa.diop@exemple.sn",
      city: "Dakar",
      consents: { sms: true, email: false, whatsapp: true },
      phoneVerified: false,
      createdAt: "2026-09-01T10:00:00.000Z",
    });
    expect((await sessions.trouver(idSession))?.accessToken).toBe("acces-1");
  });

  it("connexion refusée : relaie le code de l'ERP sans ouvrir de session", async () => {
    const { service } = preparer(async () => {
      throw new ErreurApi(403, "COMPTE_VERROUILLE", "Compte verrouillé", {
        deverrouillageLe: "2026-10-02T12:15:00.000Z",
      });
    });
    await expect(service.connecter({ identifier: "x", password: "y" }, "r")).rejects.toMatchObject({
      code: "COMPTE_VERROUILLE",
      details: { deverrouillageLe: "2026-10-02T12:15:00.000Z" },
    });
  });

  it("inscription : renomme vers le front le champ en conflit et les erreurs de validation", async () => {
    const { service } = preparer(async (requete) => {
      if ((requete.corps as { telephone: string }).telephone === "+221770000001") {
        throw new ErreurApi(409, "COMPTE_CLIENT_EXISTANT", "Compte existant", {
          champ: "telephone",
        });
      }
      throw new ErreurApi(400, "VALIDATION_INVALIDE", "Champs invalides", {
        champs: { motDePasse: ["12 caractères minimum"], "adresse.commune": ["requis"] },
      });
    });
    const demande = {
      firstName: "Awa",
      lastName: "Diop",
      phone: "+221770000001",
      password: "court",
      city: "Dakar",
    };

    await expect(service.inscrire(demande, "r")).rejects.toMatchObject({
      code: "COMPTE_CLIENT_EXISTANT",
      details: { champ: "phone" },
    });
    await expect(
      service.inscrire({ ...demande, phone: "+221780000009" }, "r"),
    ).rejects.toMatchObject({
      code: "VALIDATION_INVALIDE",
      details: { champs: { password: ["12 caractères minimum"], "adresse.commune": ["requis"] } },
    });
  });

  it("changement de mot de passe : remplace les deux jetons de la session", async () => {
    const { sessions, service } = preparer(async (requete) =>
      requete.chemin === "/clients/moi/mot-de-passe"
        ? reponse(sessionErp(2))
        : reponse(sessionErp(1)),
    );
    const { idSession } = await service.connecter({ identifier: "a", password: "b" }, "r");
    await service.changerMotDePasse(idSession, { currentPassword: "b", newPassword: "c" }, "r");
    const session = await sessions.trouver(idSession);
    expect(session?.accessToken).toBe("acces-2");
    expect(session?.refreshToken).toBe("rafraichissement-2");
  });

  it("mot de passe actuel incorrect : la session reste valide", async () => {
    const { sessions, service } = preparer(async (requete) => {
      if (requete.chemin === "/clients/moi/mot-de-passe") {
        throw new ErreurApi(422, "MOT_DE_PASSE_ACTUEL_INCORRECT", "Incorrect");
      }
      return reponse(sessionErp(1));
    });
    const { idSession } = await service.connecter({ identifier: "a", password: "b" }, "r");
    await expect(
      service.changerMotDePasse(idSession, { currentPassword: "x", newPassword: "c" }, "r"),
    ).rejects.toMatchObject({ code: "MOT_DE_PASSE_ACTUEL_INCORRECT" });
    expect((await sessions.trouver(idSession))?.accessToken).toBe("acces-1");
  });

  it("déconnexion : ferme la session web même si l'ERP échoue", async () => {
    const { appeler, sessions, service } = preparer(async (requete) => {
      if (requete.chemin === "/clients/deconnexion") {
        throw new ErreurApi(503, "ERP_INDISPONIBLE", "ERP injoignable");
      }
      return reponse(sessionErp(1));
    });
    const { idSession } = await service.connecter({ identifier: "a", password: "b" }, "r");
    await service.deconnecter(idSession, "r");
    expect(appeler).toHaveBeenLastCalledWith(
      expect.objectContaining({
        chemin: "/clients/deconnexion",
        corps: { refreshToken: "rafraichissement-1" },
        jetonClient: "acces-1",
      }),
    );
    expect(await sessions.trouver(idSession)).toBeNull();
  });

  it("lireSession : null sans session, et ferme une session devenue invalide", async () => {
    const { sessions, service } = preparer(async (requete) => {
      if (requete.chemin === "/clients/connexion") return reponse(sessionErp(1));
      if (requete.chemin === "/clients/rafraichir") {
        throw new ErreurApi(401, "SESSION_INVALIDE", "Révoquée");
      }
      throw new ErreurApi(401, "CLIENT_NON_AUTHENTIFIE", "Expiré");
    });
    expect(await service.lireSession(null, "r")).toBeNull();
    const { idSession } = await service.connecter({ identifier: "a", password: "b" }, "r");
    expect(await service.lireSession(idSession, "r")).toBeNull();
    expect(await sessions.trouver(idSession)).toBeNull();
  });
});
