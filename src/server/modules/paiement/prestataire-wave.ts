/**
 * Prestataire WAVE (Wave Checkout, https://docs.wave.com/checkout).
 *
 * - Session : POST /v1/checkout/sessions → `wave_launch_url` (page Wave avec le
 *   QR code sur ordinateur, ouverture de l'application sur téléphone). Montant
 *   en chaîne, sans décimales en XOF ; `client_reference` = référence de commande.
 *   Wave fixe lui-même l'échéance de la session : un paiement arrivé après
 *   l'échéance de l'ERP est refusé par l'ERP, donc remboursé.
 * - Webhook : URL déclarée UNE fois dans le portail Wave Business
 *   (`…/api/v1/payments/webhook/wave`), stratégie « signing secret ». En-tête
 *   `Wave-Signature: t=…,v1=…`, HMAC-SHA256 de `t` + corps brut.
 * - Confirmation : la session est relue chez Wave avant toute déclaration.
 * - Remboursement : POST /v1/checkout/sessions/:id/refund (idempotent chez Wave).
 *
 * Pas de bac à sable chez Wave : les essais se font en réel, à petit montant.
 */
import { erreurBff } from "../../common/errors/erreur-api";
import type { EvenementPaiement, EvenementTransaction, PrestatairePaiement } from "./prestataire";
import { FORMAT_WAVE, signatureValide, signer } from "./signature";

export const URL_API_WAVE = "https://api.wave.com";
const DELAI_WAVE_MS = 15_000;

/** Session de paiement telle que Wave la décrit (champs utilisés seulement). */
interface SessionWave {
  id: string;
  amount: string;
  client_reference: string | null;
  payment_status: "processing" | "cancelled" | "succeeded" | string;
  transaction_id: string | null;
  wave_launch_url: string;
  when_completed: string | null;
}

interface WebhookWave {
  id: string;
  type: string;
  data: Partial<SessionWave> & { id?: string };
}

/** Réponse non 2xx de Wave (`statut` null : Wave injoignable). */
class ErreurWave extends Error {
  constructor(
    readonly statut: number | null,
    readonly codeWave: string | null,
  ) {
    super(`Wave ${statut ?? "injoignable"} ${codeWave ?? ""}`.trim());
  }

  /** Erreur qui peut disparaître seule : réessayer plus tard a un sens. */
  get passagere(): boolean {
    return this.statut === null || this.statut === 429 || this.statut >= 500;
  }
}

export function creerPrestataireWave(dependances: {
  cleApi: string;
  secretWebhook: string;
  /** Secret de signature des requêtes, si la clé API a été créée avec signature obligatoire. */
  secretSignatureApi: string | null;
  urlApi?: string;
  envoyer?: typeof fetch;
  maintenant?: () => number;
}): PrestatairePaiement {
  const urlApi = dependances.urlApi ?? URL_API_WAVE;
  const envoyer = dependances.envoyer ?? fetch;
  const maintenant = dependances.maintenant ?? Date.now;

  async function appeler<T>(methode: "GET" | "POST", chemin: string, corps?: unknown) {
    const texte = corps === undefined ? "" : JSON.stringify(corps);
    const entetes: Record<string, string> = { Authorization: `Bearer ${dependances.cleApi}` };
    if (corps !== undefined) entetes["Content-Type"] = "application/json";
    if (dependances.secretSignatureApi) {
      entetes["Wave-Signature"] = await signer(
        dependances.secretSignatureApi,
        texte,
        Math.floor(maintenant() / 1000),
        FORMAT_WAVE,
      );
    }
    let reponse: Response;
    try {
      reponse = await envoyer(`${urlApi}${chemin}`, {
        method: methode,
        headers: entetes,
        ...(corps === undefined ? {} : { body: texte }),
        signal: AbortSignal.timeout(DELAI_WAVE_MS),
      });
    } catch {
      throw new ErreurWave(null, null);
    }
    const lu = await reponse.json().catch(() => null);
    if (!reponse.ok) {
      // La doc annonce { error: { code } } ; l'API répond aussi { code, message } (constaté).
      const erreur = lu as { code?: string; error?: { code?: string } } | null;
      const code = erreur?.error?.code ?? erreur?.code ?? null;
      throw new ErreurWave(reponse.status, code);
    }
    return lu as T;
  }

  /** Une erreur de Wave devient une erreur du BFF ; le détail reste dans les journaux. */
  function indisponible(erreur: unknown, contexte: string) {
    console.error(
      `[PAIEMENT] Wave ${contexte} :`,
      erreur instanceof Error ? erreur.message : erreur,
    );
    return erreurBff("PRESTATAIRE_PAIEMENT_INDISPONIBLE");
  }

  return {
    code: "WAVE",

    async creerSession(demande) {
      if (!Number.isInteger(demande.montant) || demande.montant <= 0) {
        throw new Error(`Montant Wave invalide (XOF entier attendu) : ${demande.montant}`);
      }
      try {
        const session = await appeler<SessionWave>("POST", "/v1/checkout/sessions", {
          amount: String(demande.montant),
          currency: demande.devise,
          success_url: demande.urlSucces,
          error_url: demande.urlErreur,
          client_reference: demande.referenceCommande,
        });
        return { idSession: session.id, urlPaiement: session.wave_launch_url };
      } catch (erreur) {
        throw indisponible(erreur, `ouverture de session ${demande.referenceCommande}`);
      }
    },

    async lireWebhook(corpsBrut, entetes): Promise<EvenementPaiement> {
      // La signature d'abord : rien n'est lu d'un message non authentifié.
      const valide = await signatureValide(
        dependances.secretWebhook,
        corpsBrut,
        entetes.get("Wave-Signature"),
        Math.floor(maintenant() / 1000),
        FORMAT_WAVE,
      );
      if (!valide) throw erreurBff("SIGNATURE_WEBHOOK_INVALIDE");

      const { type, data } = JSON.parse(corpsBrut) as WebhookWave;
      const idSession = data.id ?? null;
      if (type === "checkout.session.completed") {
        return {
          type: "PAIEMENT_REUSSI",
          referenceTransaction: data.transaction_id ?? "",
          idSession,
          referenceCommande: data.client_reference ?? "",
          montant: Number(data.amount),
          moyen: "WAVE",
          payeLe: data.when_completed ?? new Date(maintenant()).toISOString(),
        };
      }
      if (type === "checkout.session.payment_failed") {
        // Pas de transaction sur un échec : la session en tient lieu (simple trace).
        return {
          type: "PAIEMENT_ECHOUE",
          referenceTransaction: idSession ?? "",
          idSession,
          referenceCommande: data.client_reference ?? "",
          montant: Number(data.amount ?? 0),
          moyen: "WAVE",
          payeLe: new Date(maintenant()).toISOString(),
        };
      }
      return { type: "EVENEMENT_IGNORE", description: type };
    },

    async confirmer(evenement: EvenementTransaction) {
      if (!evenement.idSession) throw erreurBff("PAIEMENT_NON_CONFIRME");
      let session: SessionWave;
      try {
        session = await appeler<SessionWave>(
          "GET",
          `/v1/checkout/sessions/${encodeURIComponent(evenement.idSession)}`,
        );
      } catch (erreur) {
        throw indisponible(erreur, `relecture de la session ${evenement.idSession}`);
      }
      if (
        session.payment_status !== "succeeded" ||
        session.transaction_id !== evenement.referenceTransaction ||
        session.client_reference !== evenement.referenceCommande
      ) {
        console.error(
          `[PAIEMENT] Wave ne confirme pas ${evenement.referenceTransaction} :`,
          session.payment_status,
          session.transaction_id,
          session.client_reference,
        );
        throw erreurBff("PAIEMENT_NON_CONFIRME");
      }
      return {
        ...evenement,
        montant: Number(session.amount),
        payeLe: session.when_completed ?? evenement.payeLe,
      };
    },

    async rembourser({ idSession, referenceTransaction }) {
      if (!idSession) {
        console.error(`[PAIEMENT] Wave : session inconnue pour ${referenceTransaction}`);
        return { statut: "A_REMBOURSER", referenceRemboursement: null };
      }
      try {
        await appeler<null>(
          "POST",
          `/v1/checkout/sessions/${encodeURIComponent(idSession)}/refund`,
        );
        return { statut: "REMBOURSE", referenceRemboursement: idSession };
      } catch (erreur) {
        if (erreur instanceof ErreurWave && !erreur.passagere) {
          console.error(
            `[PAIEMENT] Wave refuse de rembourser ${referenceTransaction} :`,
            erreur.message,
          );
          return { statut: "A_REMBOURSER", referenceRemboursement: null };
        }
        throw indisponible(erreur, `remboursement de ${referenceTransaction}`);
      }
    },
  };
}
