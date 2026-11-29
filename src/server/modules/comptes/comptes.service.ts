/**
 * Comptes clients : connexion, inscription, déconnexion, profil, mot de passe.
 * L'ERP décide (identifiants, verrouillage, unicité du téléphone…) ; ce
 * service ouvre et ferme la session web et convertit les données pour le front.
 * Voir docs/back/CONTEXTE-ERP-ECOMMERCE.md §5.2 et §7.1.
 */
import type {
  AccountProfile,
  ChangePasswordRequest,
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
} from "@/types/account";

import { ErreurApi, renommerChampsErreur } from "../../common/errors/erreur-api";
import { clientErp, type ClientErp } from "../../core/erp/client-erp";
import {
  sessionsClient,
  type SessionErp,
  type SessionsClient,
} from "../../core/session/sessions-client";
import {
  CHAMPS_ERP_VERS_FRONT,
  convertirProfil,
  type ProfilClientErp,
  versChangementMotDePasseErp,
  versConnexionErp,
  versInscriptionErp,
  versModificationProfilErp,
} from "./convertir-comptes";

export interface SessionOuverte {
  idSession: string;
  profil: AccountProfile;
}

/** Relaie un refus de l'ERP avec les noms de champs du front. */
async function relayer<T>(action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (erreur) {
    throw renommerChampsErreur(erreur, CHAMPS_ERP_VERS_FRONT);
  }
}

export function creerServiceComptes(dependances: { client: ClientErp; sessions: SessionsClient }) {
  const { client, sessions } = dependances;

  async function ouvrirSession(chemin: string, corps: unknown, requestId: string) {
    const reponse = await relayer(() =>
      client.appeler<SessionErp>({ methode: "POST", chemin, corps, requestId }),
    );
    const idSession = await sessions.ouvrir(reponse.data);
    return { idSession, profil: convertirProfil(reponse.data.client) };
  }

  return {
    connecter(demande: LoginRequest, requestId: string): Promise<SessionOuverte> {
      return ouvrirSession("/clients/connexion", versConnexionErp(demande), requestId);
    },

    /** L'ERP crée le compte et ouvre la session dans le même appel. */
    inscrire(demande: RegisterRequest, requestId: string): Promise<SessionOuverte> {
      return ouvrirSession("/clients/inscription", versInscriptionErp(demande), requestId);
    },

    /**
     * Ferme la session web dans tous les cas ; la fermeture côté ERP est faite
     * au mieux (un échec ne doit pas laisser le client connecté sur le site).
     */
    async deconnecter(idSession: string | null, requestId: string): Promise<void> {
      if (!idSession) return;
      const session = await sessions.trouver(idSession);
      if (session) {
        try {
          await sessions.appeler(idSession, {
            methode: "POST",
            chemin: "/clients/deconnexion",
            corps: { refreshToken: session.refreshToken },
            requestId,
          });
        } catch (erreur) {
          const code = erreur instanceof ErreurApi ? erreur.code : "inconnue";
          console.warn(`[BFF] ${requestId} déconnexion ERP non confirmée : ${code}`);
        }
      }
      await sessions.fermer(idSession);
    },

    /** Profil du client connecté, ou `null` s'il n'y a pas (ou plus) de session valide. */
    async lireSession(idSession: string | null, requestId: string): Promise<AccountProfile | null> {
      if (!idSession) return null;
      try {
        const reponse = await sessions.appeler<ProfilClientErp>(idSession, {
          chemin: "/clients/moi",
          requestId,
        });
        return convertirProfil(reponse.data);
      } catch (erreur) {
        if (
          erreur instanceof ErreurApi &&
          (erreur.code === "CLIENT_NON_AUTHENTIFIE" || erreur.code === "SESSION_INVALIDE")
        ) {
          await sessions.fermer(idSession);
          return null;
        }
        throw erreur;
      }
    },

    async obtenirProfil(idSession: string, requestId: string): Promise<AccountProfile> {
      const reponse = await sessions.appeler<ProfilClientErp>(idSession, {
        chemin: "/clients/moi",
        requestId,
      });
      return convertirProfil(reponse.data);
    },

    async modifierProfil(
      idSession: string,
      demande: UpdateProfileRequest,
      requestId: string,
    ): Promise<AccountProfile> {
      const reponse = await relayer(() =>
        sessions.appeler<ProfilClientErp>(idSession, {
          methode: "PATCH",
          chemin: "/clients/moi",
          corps: versModificationProfilErp(demande),
          requestId,
        }),
      );
      return convertirProfil(reponse.data);
    },

    /** En cas de succès, l'ERP renvoie une session neuve : les deux jetons sont remplacés. */
    async changerMotDePasse(
      idSession: string,
      demande: ChangePasswordRequest,
      requestId: string,
    ): Promise<AccountProfile> {
      const reponse = await relayer(() =>
        sessions.appeler<SessionErp>(idSession, {
          methode: "PATCH",
          chemin: "/clients/moi/mot-de-passe",
          corps: versChangementMotDePasseErp(demande),
          requestId,
        }),
      );
      await sessions.remplacer(idSession, reponse.data);
      return convertirProfil(reponse.data.client);
    },
  };
}

export type ServiceComptes = ReturnType<typeof creerServiceComptes>;

let serviceParDefaut: ServiceComptes | undefined;

export function serviceComptes(): ServiceComptes {
  serviceParDefaut ??= creerServiceComptes({ client: clientErp(), sessions: sessionsClient() });
  return serviceParDefaut;
}
