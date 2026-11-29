/**
 * Port vers un prestataire de paiement (Wave, Orange Money, démonstration…).
 * Le paiement appartient au site, jamais à l'ERP (contrat §3, §8) : le BFF
 * encaisse par le prestataire, reçoit son webhook, puis DÉCLARE le paiement
 * à l'ERP. Changer de prestataire = changer d'adaptateur, rien d'autre.
 */

import type { OnlinePaymentMethod } from "@/types/order";

/**
 * Moyens proposés au client. Chacun est encaissé par le prestataire que la
 * configuration lui associe (PAIEMENT_MOYENS, cf. config-paiement.ts).
 */
export const MOYENS_PAIEMENT = [
  "WAVE",
  "ORANGE_MONEY",
] as const satisfies readonly OnlinePaymentMethod[];
export type MoyenPaiement = (typeof MOYENS_PAIEMENT)[number];

export interface SessionPaiementDemandee {
  referenceCommande: string;
  /** Moyen choisi par le client : un prestataire qui en propose plusieurs le présélectionne. */
  moyen: MoyenPaiement;
  /** Toujours `montantAPayerEnLigne` de l'ERP, jamais recalculé. */
  montant: number;
  devise: "XOF";
  /** Au plus tard l'échéance de l'ERP (`paiementEnLigneAvant`). */
  expireA: string;
  urlSucces: string;
  urlErreur: string;
  urlWebhook: string;
}

export interface SessionPaiementOuverte {
  idSession: string;
  /** Page du prestataire où envoyer le client. */
  urlPaiement: string;
}

/** Paiement signalé par un webhook, traduit dans un format commun à tous les prestataires. */
export interface EvenementTransaction {
  type: "PAIEMENT_REUSSI" | "PAIEMENT_ECHOUE";
  /** Identifiant de la transaction chez le prestataire : clé d'idempotence de la déclaration. */
  referenceTransaction: string;
  /** Session chez le prestataire (Wave : `cos-…`) : il en a besoin pour rembourser. */
  idSession: string | null;
  referenceCommande: string;
  montant: number;
  /** Moyen utilisé chez le prestataire (WAVE, ORANGE_MONEY, CARTE…), en majuscules. */
  moyen: string | null;
  payeLe: string;
}

/**
 * Événement de webhook. Un prestataire envoie aussi des événements sans rapport
 * avec une commande (test depuis son portail, autres produits) : ils sont
 * acquittés sans effet.
 */
export type EvenementPaiement =
  EvenementTransaction | { type: "EVENEMENT_IGNORE"; description: string };

export interface ResultatRemboursement {
  /** `A_REMBOURSER` : le prestataire n'a pas pu rembourser, l'équipe doit le faire. */
  statut: "REMBOURSE" | "A_REMBOURSER";
  referenceRemboursement: string | null;
}

export interface PrestatairePaiement {
  /** Code transmis à l'ERP (`prestataire`), en majuscules : DEMO, WAVE… */
  code: string;
  creerSession(demande: SessionPaiementDemandee): Promise<SessionPaiementOuverte>;
  /**
   * Vérifie l'authenticité (signature du corps BRUT, ou URL signée), avant
   * toute lecture du contenu, puis traduit l'événement. Lève
   * SIGNATURE_WEBHOOK_INVALIDE sinon, NOTIFICATION_ILLISIBLE si le contenu
   * authentique n'est pas compris.
   */
  lireWebhook(corpsBrut: string, entetes: Headers, url: URL): Promise<EvenementPaiement>;
  /**
   * Un webhook est une notification, pas une preuve : avant de déclarer le
   * paiement à l'ERP, le relire chez le prestataire (API de statut). Renvoie
   * l'événement avec les valeurs du prestataire ; lève PAIEMENT_NON_CONFIRME
   * s'il ne confirme pas, PRESTATAIRE_PAIEMENT_INDISPONIBLE s'il ne répond pas.
   */
  confirmer?(evenement: EvenementTransaction): Promise<EvenementTransaction>;
  /**
   * Lève une erreur si le remboursement n'est pas conclu mais peut l'être plus
   * tard (prestataire injoignable) ; `A_REMBOURSER` s'il ne le sera jamais seul.
   */
  rembourser(demande: {
    referenceTransaction: string;
    idSession: string | null;
    montant: number;
    motif: string;
  }): Promise<ResultatRemboursement>;
}
