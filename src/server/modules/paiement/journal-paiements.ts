/**
 * Journal des paiements : traces financières, en ajout seul (REGLES §8 : aucune
 * suppression d'une trace financière). Il sert aussi de clé d'idempotence des
 * webhooks : une transaction déjà traitée n'est jamais traitée deux fois.
 *
 * ⚠️ Adaptateur mémoire : perdu au redémarrage. Un stockage durable est
 * OBLIGATOIRE avant la production.
 */

export type TypeEntreeJournal =
  | "SESSION_OUVERTE"
  | "WEBHOOK_SIGNATURE_INVALIDE"
  | "WEBHOOK_ILLISIBLE"
  | "WEBHOOK_RECU"
  | "WEBHOOK_IGNORE"
  | "CONFIRMATION_IMPOSSIBLE"
  | "PAIEMENT_ECHOUE"
  | "DECLARATION_ACCEPTEE"
  | "DECLARATION_REFUSEE"
  | "REMBOURSEMENT"
  | "REMBOURSEMENT_ECHOUE";

export interface EntreeJournal {
  date: string;
  type: TypeEntreeJournal;
  prestataire: string;
  referenceCommande: string | null;
  referenceTransaction: string | null;
  montant: number | null;
  /** Code ERP, référence de remboursement… jamais de donnée sensible. */
  detail: string | null;
  requestId: string;
}

/** Issue définitive du traitement d'une transaction (réponse rejouée telle quelle). */
export interface TraitementTransaction {
  resultat: "DECLARE" | "REMBOURSE" | "A_REMBOURSER" | "ECHEC_PRESTATAIRE" | "IGNORE";
  codeErp: string | null;
}

export interface JournalPaiements {
  ajouter(entree: Omit<EntreeJournal, "date">): Promise<void>;
  trouverTraitement(
    prestataire: string,
    referenceTransaction: string,
  ): Promise<TraitementTransaction | null>;
  enregistrerTraitement(
    prestataire: string,
    referenceTransaction: string,
    traitement: TraitementTransaction,
  ): Promise<void>;
  lister(): Promise<readonly EntreeJournal[]>;
}

export interface DonneesJournal {
  entrees: EntreeJournal[];
  traitements: Map<string, TraitementTransaction>;
}

export function creerJournalMemoire(
  options: { donnees?: DonneesJournal; maintenant?: () => Date } = {},
): JournalPaiements {
  const donnees: DonneesJournal = options.donnees ?? { entrees: [], traitements: new Map() };
  const maintenant = options.maintenant ?? (() => new Date());
  const cle = (prestataire: string, reference: string) => `${prestataire}:${reference}`;

  return {
    async ajouter(entree) {
      donnees.entrees.push({ date: maintenant().toISOString(), ...entree });
    },
    async trouverTraitement(prestataire, referenceTransaction) {
      return donnees.traitements.get(cle(prestataire, referenceTransaction)) ?? null;
    },
    async enregistrerTraitement(prestataire, referenceTransaction, traitement) {
      donnees.traitements.set(cle(prestataire, referenceTransaction), traitement);
    },
    async lister() {
      return donnees.entrees;
    },
  };
}
