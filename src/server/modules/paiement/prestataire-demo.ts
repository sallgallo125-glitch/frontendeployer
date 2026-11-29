/**
 * Prestataire de DÉMONSTRATION : il se comporte comme un vrai prestataire
 * (session, page de paiement, webhook signé HMAC, remboursement), pour
 * dérouler le paiement en ligne de bout en bout sans clés réelles (Étape 1).
 * Actif seulement si un moyen lui est routé (ex. PAIEMENT_MOYENS=WAVE:demo).
 */
import { erreurBff } from "../../common/errors/erreur-api";
import { genererIdentifiantOpaque } from "../../common/http/cookies";
import type {
  EvenementPaiement,
  PrestatairePaiement,
  SessionPaiementDemandee,
} from "./prestataire";
import { signatureValide, signer } from "./signature";

export const ENTETE_SIGNATURE_DEMO = "X-Demo-Signature";

export interface SessionDemo extends SessionPaiementDemandee {
  id: string;
  statut: "OUVERTE" | "PAYEE" | "ECHOUEE";
  transactions: string[];
}

export type SessionsDemo = Map<string, SessionDemo>;

/** Corps du webhook de démonstration (format « prestataire », en anglais). */
interface WebhookDemo {
  type: "checkout.completed" | "checkout.failed";
  data: {
    session_id: string;
    transaction_id: string;
    client_reference: string;
    amount: number;
    payment_method: string | null;
    when_completed: string;
  };
}

export interface PrestataireDemo extends PrestatairePaiement {
  lireSession(idSession: string): SessionDemo | null;
  /**
   * Ce que ferait le prestataire quand le client valide ou abandonne : il
   * envoie le webhook signé au site. `montant` permet de simuler une anomalie.
   */
  conclure(
    idSession: string,
    issue: "PAYEE" | "ECHOUEE",
    options?: { montant?: number },
  ): Promise<{ urlRetour: string; statutWebhook: number; reponseWebhook: unknown }>;
}

export function creerPrestataireDemo(dependances: {
  secret: string;
  urlSite: string;
  sessions?: SessionsDemo;
  envoyer?: typeof fetch;
  genererId?: () => string;
}): PrestataireDemo {
  const sessions: SessionsDemo = dependances.sessions ?? new Map();
  const envoyer = dependances.envoyer ?? fetch;
  const genererId = dependances.genererId ?? genererIdentifiantOpaque;

  return {
    code: "DEMO",

    async creerSession(demande) {
      const id = genererId();
      sessions.set(id, { ...demande, id, statut: "OUVERTE", transactions: [] });
      return { idSession: id, urlPaiement: `${dependances.urlSite}/paiement/demo/${id}` };
    },

    async lireWebhook(corpsBrut, entetes): Promise<EvenementPaiement> {
      // La signature d'abord : rien n'est lu d'un message non authentifié.
      const valide = await signatureValide(
        dependances.secret,
        corpsBrut,
        entetes.get(ENTETE_SIGNATURE_DEMO),
      );
      if (!valide) throw erreurBff("SIGNATURE_WEBHOOK_INVALIDE");
      const corps = JSON.parse(corpsBrut) as WebhookDemo;
      return {
        type: corps.type === "checkout.completed" ? "PAIEMENT_REUSSI" : "PAIEMENT_ECHOUE",
        referenceTransaction: corps.data.transaction_id,
        idSession: corps.data.session_id,
        referenceCommande: corps.data.client_reference,
        montant: corps.data.amount,
        moyen: corps.data.payment_method,
        payeLe: corps.data.when_completed,
      };
    },

    async rembourser() {
      return {
        statut: "REMBOURSE",
        referenceRemboursement: `RMB-DEMO-${genererId().slice(0, 12)}`,
      };
    },

    lireSession: (idSession) => sessions.get(idSession) ?? null,

    async conclure(idSession, issue, options = {}) {
      const session = sessions.get(idSession);
      if (!session) throw erreurBff("SESSION_PAIEMENT_INTROUVABLE");
      const transaction = `TX-DEMO-${genererId().slice(0, 16)}`;
      session.transactions.push(transaction);
      session.statut = issue;
      const corps = JSON.stringify({
        type: issue === "PAYEE" ? "checkout.completed" : "checkout.failed",
        data: {
          session_id: session.id,
          transaction_id: transaction,
          client_reference: session.referenceCommande,
          amount: options.montant ?? session.montant,
          payment_method: session.moyen,
          when_completed: new Date().toISOString(),
        },
      } satisfies WebhookDemo);
      const reponse = await envoyer(session.urlWebhook, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          [ENTETE_SIGNATURE_DEMO]: await signer(dependances.secret, corps),
        },
        body: corps,
      });
      return {
        urlRetour: issue === "PAYEE" ? session.urlSucces : session.urlErreur,
        statutWebhook: reponse.status,
        reponseWebhook: await reponse.json().catch(() => null),
      };
    },
  };
}
