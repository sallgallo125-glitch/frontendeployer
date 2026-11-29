import { describe, expect, it, vi } from "vitest";

import { ErreurApi } from "../../common/errors/erreur-api";
import type { ClientErp, ReponseErp, RequeteErp } from "../erp/client-erp";
import { creerSessionsClient, type SessionErp } from "./sessions-client";
import { creerSourceSessionsMemoire } from "./source-sessions";

function sessionErp(n: number, expireDansSecondes = 900): SessionErp {
  return {
    accessToken: `acces-${n}`,
    refreshToken: `rafraichissement-${n}`,
    typeJeton: "Bearer",
    expireDansSecondes,
    client: { id: "client-awa" } as SessionErp["client"],
  };
}

function reponse<T>(data: T): ReponseErp<T> {
  return {
    statut: 200,
    data,
    meta: null,
    requestId: "r",
    versionContrat: "1.3.0",
    rejeuIdempotent: false,
  };
}

const nonAuthentifie = () => new ErreurApi(401, "CLIENT_NON_AUTHENTIFIE", "Jeton expiré");

/**
 * ERP factice : `/clients/rafraichir` fait tourner les jetons (un refreshToken
 * déjà consommé est refusé, comme dans l'ERP) ; `/clients/moi` exige le jeton courant.
 */
function erpFactice() {
  let generation = 1;
  const consommes = new Set<string>();
  const appeler = vi.fn(async (requete: RequeteErp): Promise<ReponseErp<unknown>> => {
    await new Promise((resoudre) => setTimeout(resoudre, 1));
    if (requete.chemin === "/clients/rafraichir") {
      const { refreshToken } = requete.corps as { refreshToken: string };
      if (consommes.has(refreshToken) || refreshToken !== `rafraichissement-${generation}`) {
        throw new ErreurApi(401, "SESSION_INVALIDE", "Session révoquée");
      }
      consommes.add(refreshToken);
      generation += 1;
      return reponse(sessionErp(generation));
    }
    if (requete.jetonClient !== `acces-${generation}`) throw nonAuthentifie();
    return reponse({ jeton: requete.jetonClient });
  });
  return {
    client: { appeler } as unknown as ClientErp,
    appeler,
    rafraichissements: () =>
      appeler.mock.calls.filter(([r]) => r.chemin === "/clients/rafraichir").length,
    forcerRotationExterne: () => {
      // Simule un accessToken invalidé côté ERP sans que la session le sache.
      consommes.add(`rafraichissement-${generation}`);
      generation += 1;
    },
  };
}

function preparer(options: { maintenant?: () => number } = {}) {
  const erp = erpFactice();
  const source = creerSourceSessionsMemoire();
  let compteur = 0;
  const sessions = creerSessionsClient({
    client: erp.client,
    source,
    genererId: () => `session-${++compteur}`,
    ...(options.maintenant ? { maintenant: options.maintenant } : {}),
  });
  return { erp, source, sessions };
}

describe("sessions client", () => {
  it("ouvre une session et appelle l'ERP avec son accessToken", async () => {
    const { erp, sessions } = preparer();
    const id = await sessions.ouvrir(sessionErp(1));
    const r = await sessions.appeler<{ jeton: string }>(id, { chemin: "/clients/moi" });
    expect(r.data.jeton).toBe("acces-1");
    expect(erp.rafraichissements()).toBe(0);
  });

  it("refuse un appel sans session (CLIENT_NON_AUTHENTIFIE)", async () => {
    const { sessions } = preparer();
    await expect(sessions.appeler("inconnue", { chemin: "/clients/moi" })).rejects.toMatchObject({
      code: "CLIENT_NON_AUTHENTIFIE",
      statut: 401,
    });
  });

  it("sur 401 : rafraîchit, remplace les deux jetons et rejoue une fois", async () => {
    const { erp, sessions } = preparer();
    const id = await sessions.ouvrir(sessionErp(1));
    // L'ERP passe à la génération 2 : l'accessToken 1 n'est plus accepté,
    // mais le refreshToken 1 reste le bon.
    erp.appeler.mockImplementationOnce(async () => {
      throw nonAuthentifie();
    });
    const r = await sessions.appeler<{ jeton: string }>(id, { chemin: "/clients/moi" });
    expect(r.data.jeton).toBe("acces-2");
    expect(erp.rafraichissements()).toBe(1);
    expect((await sessions.trouver(id))?.refreshToken).toBe("rafraichissement-2");
  });

  it("deux requêtes simultanées en 401 ne déclenchent qu'un seul rafraîchissement", async () => {
    const { erp, sessions } = preparer();
    const id = await sessions.ouvrir(sessionErp(1));
    erp.appeler.mockImplementationOnce(async () => {
      throw nonAuthentifie();
    });
    erp.appeler.mockImplementationOnce(async () => {
      throw nonAuthentifie();
    });
    const resultats = await Promise.all([
      sessions.appeler<{ jeton: string }>(id, { chemin: "/clients/moi" }),
      sessions.appeler<{ jeton: string }>(id, { chemin: "/clients/moi" }),
    ]);
    expect(resultats.map((r) => r.data.jeton)).toEqual(["acces-2", "acces-2"]);
    expect(erp.rafraichissements()).toBe(1);
  });

  it("une requête en retard avec un jeton déjà remplacé rejoue sans rafraîchir à nouveau", async () => {
    const { erp, sessions } = preparer();
    const id = await sessions.ouvrir(sessionErp(1));

    // A part avec acces-1 et reste en vol.
    let rejeterA: ((erreur: unknown) => void) | undefined;
    erp.appeler.mockImplementationOnce(
      () => new Promise((_resoudre, rejeter) => (rejeterA = rejeter)),
    );
    const a = sessions.appeler<{ jeton: string }>(id, { chemin: "/clients/moi" });
    await vi.waitFor(() => expect(rejeterA).toBeDefined());

    // B reçoit un 401 et fait tourner les jetons 1 → 2.
    erp.appeler.mockImplementationOnce(async () => {
      throw nonAuthentifie();
    });
    await sessions.appeler(id, { chemin: "/clients/moi" });

    // A revient enfin en 401 avec acces-1 : il doit reprendre acces-2.
    rejeterA?.(nonAuthentifie());
    expect((await a).data.jeton).toBe("acces-2");
    expect(erp.rafraichissements()).toBe(1);
  });

  it("rafraîchit d'avance un accessToken sur le point d'expirer", async () => {
    let maintenant = 0;
    const { erp, sessions } = preparer({ maintenant: () => maintenant });
    const id = await sessions.ouvrir(sessionErp(1, 900));
    maintenant = 900_000 - 10_000; // dans la marge de 30 s
    const r = await sessions.appeler<{ jeton: string }>(id, { chemin: "/clients/moi" });
    expect(r.data.jeton).toBe("acces-2");
    expect(erp.rafraichissements()).toBe(1);
  });

  it("SESSION_INVALIDE au rafraîchissement : détruit la session", async () => {
    const { erp, sessions } = preparer();
    const id = await sessions.ouvrir(sessionErp(1));
    erp.forcerRotationExterne(); // refreshToken 1 consommé ailleurs
    await expect(sessions.appeler(id, { chemin: "/clients/moi" })).rejects.toMatchObject({
      code: "SESSION_INVALIDE",
      statut: 401,
    });
    expect(await sessions.trouver(id)).toBeNull();
  });

  it("ne rejoue qu'une fois : un second 401 est relayé", async () => {
    const { erp, sessions } = preparer();
    const id = await sessions.ouvrir(sessionErp(1));
    erp.appeler.mockImplementationOnce(async () => {
      throw nonAuthentifie();
    });
    erp.appeler.mockImplementationOnce(async () => reponse(sessionErp(2))); // rafraîchissement
    erp.appeler.mockImplementationOnce(async () => {
      throw nonAuthentifie();
    });
    await expect(sessions.appeler(id, { chemin: "/clients/moi" })).rejects.toMatchObject({
      code: "CLIENT_NON_AUTHENTIFIE",
    });
  });
});
