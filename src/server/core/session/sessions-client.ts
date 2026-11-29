/**
 * Sessions des clients connectés et appels à l'ERP faits en leur nom.
 *
 * Règle critique du contrat (§5.2) : un refreshToken est à usage unique, et
 * le réutiliser révoque TOUTES les sessions du client. Le rafraîchissement
 * est donc sérialisé par session : une seule promesse partagée à la fois, et
 * une requête qui revient en 401 avec un jeton déjà remplacé rejoue avec le
 * nouveau sans rafraîchir une seconde fois.
 *
 * Limite de l'adaptateur mémoire : la sérialisation vaut pour une instance.
 * Avec plusieurs instances, il faudra un verrou partagé dans la source.
 */
import { ErreurApi, erreurBff } from "../../common/errors/erreur-api";
import type { components } from "../../shared/erp-types/ecommerce";
import { clientErp, type ClientErp, type ReponseErp, type RequeteErp } from "../erp/client-erp";
import { genererIdSession } from "./cookie-session";
import {
  creerSourceSessionsMemoire,
  type EntreesSessions,
  type SessionClient,
  type SourceSessions,
} from "./source-sessions";

export type SessionErp = components["schemas"]["SessionClientDto"];

/** Marge avant l'expiration de l'accessToken pour rafraîchir sans attendre un 401. */
const MARGE_EXPIRATION_MS = 30_000;

export interface SessionsClient {
  /** Enregistre la session renvoyée par l'ERP (connexion, inscription) ; renvoie son identifiant. */
  ouvrir(sessionErp: SessionErp): Promise<string>;
  /** Remplace les deux jetons (changement de mot de passe). */
  remplacer(idSession: string, sessionErp: SessionErp): Promise<void>;
  trouver(idSession: string): Promise<SessionClient | null>;
  fermer(idSession: string): Promise<void>;
  /** Appelle une route « client » de l'ERP avec le jeton de la session, en le rafraîchissant si besoin. */
  appeler<T>(idSession: string, requete: Omit<RequeteErp, "jetonClient">): Promise<ReponseErp<T>>;
}

export function creerSessionsClient(dependances: {
  client: ClientErp;
  source: SourceSessions;
  maintenant?: () => number;
  genererId?: () => string;
}): SessionsClient {
  const { client, source } = dependances;
  const maintenant = dependances.maintenant ?? Date.now;
  const genererId = dependances.genererId ?? genererIdSession;
  const rafraichissementsEnCours = new Map<string, Promise<SessionClient>>();

  function depuisErp(sessionErp: SessionErp): SessionClient {
    return {
      clientId: sessionErp.client.id,
      accessToken: sessionErp.accessToken,
      refreshToken: sessionErp.refreshToken,
      accessExpireA: maintenant() + sessionErp.expireDansSecondes * 1000,
    };
  }

  async function obtenir(idSession: string): Promise<SessionClient> {
    const session = await source.trouver(idSession);
    if (!session) throw erreurBff("CLIENT_NON_AUTHENTIFIE");
    return session;
  }

  async function rafraichirMaintenant(
    idSession: string,
    jetonPerime: string,
    requestId: string | undefined,
  ): Promise<SessionClient> {
    const actuelle = await obtenir(idSession);
    // Une autre requête a déjà fait tourner les jetons : on prend les nouveaux.
    if (actuelle.accessToken !== jetonPerime) return actuelle;
    try {
      const reponse = await client.appeler<SessionErp>({
        methode: "POST",
        chemin: "/clients/rafraichir",
        corps: { refreshToken: actuelle.refreshToken },
        ...(requestId ? { requestId } : {}),
      });
      const nouvelle = depuisErp(reponse.data);
      await source.enregistrer(idSession, nouvelle);
      return nouvelle;
    } catch (erreur) {
      if (erreur instanceof ErreurApi && erreur.code === "SESSION_INVALIDE") {
        await source.supprimer(idSession);
        throw erreurBff(
          "SESSION_INVALIDE",
          erreur.requestId ? { requestId: erreur.requestId } : {},
        );
      }
      throw erreur;
    }
  }

  function rafraichir(idSession: string, jetonPerime: string, requestId?: string) {
    const enCours = rafraichissementsEnCours.get(idSession);
    if (enCours) return enCours;
    const promesse = rafraichirMaintenant(idSession, jetonPerime, requestId).finally(() =>
      rafraichissementsEnCours.delete(idSession),
    );
    rafraichissementsEnCours.set(idSession, promesse);
    return promesse;
  }

  return {
    async ouvrir(sessionErp) {
      const idSession = genererId();
      await source.enregistrer(idSession, depuisErp(sessionErp));
      return idSession;
    },

    async remplacer(idSession, sessionErp) {
      await source.enregistrer(idSession, depuisErp(sessionErp));
    },

    trouver: (idSession) => source.trouver(idSession),

    fermer: (idSession) => source.supprimer(idSession),

    async appeler<T>(idSession: string, requete: Omit<RequeteErp, "jetonClient">) {
      let session = await obtenir(idSession);
      if (maintenant() >= session.accessExpireA - MARGE_EXPIRATION_MS) {
        session = await rafraichir(idSession, session.accessToken, requete.requestId);
      }
      try {
        return await client.appeler<T>({ ...requete, jetonClient: session.accessToken });
      } catch (erreur) {
        if (!(erreur instanceof ErreurApi) || erreur.code !== "CLIENT_NON_AUTHENTIFIE")
          throw erreur;
        // §5.2 : rafraîchir, remplacer les deux jetons, rejouer UNE fois.
        const nouvelle = await rafraichir(idSession, session.accessToken, requete.requestId);
        return client.appeler<T>({ ...requete, jetonClient: nouvelle.accessToken });
      }
    },
  };
}

// Seules les DONNÉES de session survivent au rechargement à chaud de Vite en dev :
// garder ici des objets porteurs de code (classes d'erreur…) mélangerait deux
// versions des modules et casserait les `instanceof`.
const memoire = globalThis as { __loEntreesSessions?: EntreesSessions };

let sessionsParDefaut: SessionsClient | undefined;

export function sessionsClient(): SessionsClient {
  memoire.__loEntreesSessions ??= new Map();
  sessionsParDefaut ??= creerSessionsClient({
    client: clientErp(),
    source: creerSourceSessionsMemoire({ entrees: memoire.__loEntreesSessions }),
  });
  return sessionsParDefaut;
}
