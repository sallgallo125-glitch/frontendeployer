/**
 * LE client HTTP vers le canal e-commerce de l'ERP (`/api/v1/ecommerce`).
 * Tout appel à l'ERP passe par ici : aucun module ne fait de `fetch` lui-même.
 *
 * - envoie `X-Cle-Canal` et `X-Request-Id` sur chaque appel, `Authorization`
 *   sur les routes client, `Idempotency-Key` quand elle est fournie ;
 * - déballe l'enveloppe `{ success, data, meta }`, lève une `ErreurApi` sinon
 *   (code de l'ERP relayé tel quel, ou code de transport du catalogue du BFF) ;
 * - aucun nouvel essai automatique : seule la création de commande se rejoue,
 *   et c'est au module commandes de le faire avec la même `Idempotency-Key`.
 *
 * Voir docs/back/CONTEXTE-ERP-ECOMMERCE.md §4-5 et docs/back/REGLES-BACKEND-SITE.md §4.
 */
import { configServeur } from "../config/config-serveur";
import { ErreurApi, erreurBff } from "../../common/errors/erreur-api";

const PREFIXE_CANAL = "/api/v1/ecommerce";

export const DELAIS_ERP = {
  lecture: 5_000,
  creationCommande: 15_000,
} as const;

export interface MetaPaginationErp {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface RequeteErp {
  methode?: "GET" | "POST" | "PATCH" | "DELETE";
  /** Chemin relatif au canal, ex. `/clients/moi`. */
  chemin: string;
  query?: Record<string, string | number | boolean | undefined>;
  corps?: unknown;
  /** `accessToken` du client, pour les routes « client ». */
  jetonClient?: string;
  idempotencyKey?: string;
  /** Corrélation reçue du front ; générée si absente. */
  requestId?: string;
  delaiMs?: number;
}

export interface ReponseErp<T> {
  statut: number;
  data: T;
  meta: MetaPaginationErp | null;
  requestId: string;
  versionContrat: string | null;
  /** `Idempotent-Replayed: true` : l'ERP a renvoyé une commande déjà créée. */
  rejeuIdempotent: boolean;
}

export interface ClientErp {
  appeler<T>(requete: RequeteErp): Promise<ReponseErp<T>>;
}

export interface OptionsClientErp {
  urlBase: string;
  cleCanal: string;
  fetch?: typeof fetch;
  genererId?: () => string;
}

interface EnveloppeErp {
  success: boolean;
  data?: unknown;
  meta?: unknown;
  error?: { code?: unknown; message?: unknown; details?: unknown };
}

function construireUrl(urlBase: string, chemin: string, query: RequeteErp["query"]): string {
  const recherche = new URLSearchParams();
  for (const [nom, valeur] of Object.entries(query ?? {})) {
    if (valeur !== undefined && valeur !== "") recherche.append(nom, String(valeur));
  }
  const suffixe = recherche.toString();
  return `${urlBase}${PREFIXE_CANAL}${chemin}${suffixe ? `?${suffixe}` : ""}`;
}

function estObjet(valeur: unknown): valeur is object {
  return typeof valeur === "object" && valeur !== null && !Array.isArray(valeur);
}

/** L'enveloppe `{ success, … }`, ou `null` si le corps n'en est pas une. */
function lireEnveloppe(corps: unknown): EnveloppeErp | null {
  if (!estObjet(corps) || !("success" in corps) || typeof corps.success !== "boolean") return null;
  return corps as EnveloppeErp;
}

export function creerClientErp(options: OptionsClientErp): ClientErp {
  const executer = options.fetch ?? fetch;
  const genererId = options.genererId ?? (() => crypto.randomUUID());

  return {
    async appeler<T>(requete: RequeteErp): Promise<ReponseErp<T>> {
      const requestId = requete.requestId ?? genererId();
      const entetes: Record<string, string> = {
        Accept: "application/json",
        "X-Cle-Canal": options.cleCanal,
        "X-Request-Id": requestId,
      };
      if (requete.jetonClient) entetes["Authorization"] = `Bearer ${requete.jetonClient}`;
      if (requete.idempotencyKey) entetes["Idempotency-Key"] = requete.idempotencyKey;
      if (requete.corps !== undefined) entetes["Content-Type"] = "application/json";

      let reponse: Response;
      let corps: unknown;
      try {
        reponse = await executer(construireUrl(options.urlBase, requete.chemin, requete.query), {
          method: requete.methode ?? "GET",
          headers: entetes,
          ...(requete.corps !== undefined ? { body: JSON.stringify(requete.corps) } : {}),
          signal: AbortSignal.timeout(requete.delaiMs ?? DELAIS_ERP.lecture),
        });
        corps = await reponse.json().catch(() => null);
      } catch (erreur) {
        if (erreur instanceof DOMException && erreur.name === "TimeoutError") {
          throw erreurBff("ERP_DELAI_DEPASSE", { requestId });
        }
        throw erreurBff("ERP_INDISPONIBLE", { requestId });
      }

      const requestIdErp = reponse.headers.get("X-Request-Id") ?? requestId;

      const enveloppe = lireEnveloppe(corps);
      if (!enveloppe) {
        throw erreurBff("ERP_REPONSE_INVALIDE", {
          message: `Réponse inattendue de l'ERP (HTTP ${reponse.status}).`,
          requestId: requestIdErp,
        });
      }

      if (!enveloppe.success || !reponse.ok) {
        const erreur = estObjet(enveloppe.error) ? enveloppe.error : {};
        throw new ErreurApi(
          reponse.status,
          typeof erreur.code === "string" ? erreur.code : "ERP_REPONSE_INVALIDE",
          typeof erreur.message === "string"
            ? erreur.message
            : `L'ERP a répondu ${reponse.status}.`,
          estObjet(erreur.details) ? (erreur.details as Record<string, unknown>) : null,
          requestIdErp,
        );
      }

      return {
        statut: reponse.status,
        data: enveloppe.data as T,
        meta: estObjet(enveloppe.meta) ? (enveloppe.meta as MetaPaginationErp) : null,
        requestId: requestIdErp,
        versionContrat: reponse.headers.get("X-Version-Contrat"),
        rejeuIdempotent: reponse.headers.get("Idempotent-Replayed") === "true",
      };
    },
  };
}

let clientParDefaut: ClientErp | undefined;

/** Client branché sur la configuration du serveur (ERP_API_URL, ERP_CLE_CANAL). */
export function clientErp(): ClientErp {
  if (!clientParDefaut) {
    const { urlBase, cleCanal } = configServeur().erp;
    clientParDefaut = creerClientErp({ urlBase, cleCanal });
  }
  return clientParDefaut;
}
