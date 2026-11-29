// Types du portail client SAV. Repris du prototype HTML (ancien public/sav/portail.html) ;
// à aligner sur le contrat ERP quand le module SAV (lot 3) existera.

export type VueSav =
  | "accueil"
  | "appareils"
  | "declarer"
  | "dossiers"
  | "notifs"
  | "factures"
  | "lmcare"
  | "aide"
  | "marque";

export type EtapeSav =
  | "brouillon"
  | "collecte"
  | "recu"
  | "diagnostic"
  | "devis"
  | "pieces"
  | "reparation"
  | "controle"
  | "pret"
  | "livraison"
  | "cloture";

export type StatutGarantie = "ok" | "hors" | "verif" | "refus" | "pending";

export type CategorieAppareil = "phone" | "pc" | "tv" | "tab" | "print" | "autre";

export interface LigneDevis {
  libelle: string;
  quantite: number;
  prixUnitaire: number;
}

export type StatutConstructeur = "declare" | "accord" | "piece_exp" | "piece_recue" | "refuse" | "cloture";

export interface DossierConstructeur {
  marque: string;
  numero: string;
  statut: StatutConstructeur;
  /** Horodatage (ms) de la dernière information. */
  maj: number;
  info: string;
}

/** Données du rapport d'intervention (diagnostic, réparation, contrôle, restitution). */
export interface RapportSav {
  reception: { le: number; par: string; etat: string; photos: number };
  testsDiagnostic: Record<string, "ok" | "ko">;
  diagnosticPar: string;
  diagnosticLe: number | null;
  diagnosticMinutes: number;
  actions?: string[];
  reparationPar?: string;
  reparationDebut?: number;
  reparationMinutes?: number;
  testsControle?: Record<string, "ok" | "ko">;
  controleLe?: number;
  restitution?: { le: number; mode: string; par: string; preuve: string };
}

export interface DossierSav {
  id: string;
  marque: string;
  modele: string;
  categorie: CategorieAppareil;
  serie: string;
  justificatif: TypeJustificatif;
  numeroJustificatif: string;
  garantie: StatutGarantie;
  etape: EtapeSav;
  panne: string;
  symptomes: string[];
  /** Dépôt de la demande (ms). */
  depot: number;
  recu: number | null;
  technicien: string | null;
  collecte: "enlevement" | "boutique" | "partenaire";
  retour: "livraison" | "retrait";
  adresse: string;
  diagnostic: string;
  accessoires: string[];
  devis: { lignes: LigneDevis[]; statut: "envoye" | "accepte" | "refuse" } | null;
  constructeur?: DossierConstructeur;
  note?: number;
  rapport?: RapportSav;
}

export interface NotificationSav {
  le: number;
  message: string;
  dossierId: string;
  lue: boolean;
}

export interface FactureSav {
  numero: string;
  type: "diagnostic" | "reparation";
  dossierId: string;
  appareil: string;
  serie: string;
  date: number;
  lignes: LigneDevis[];
  garantie: boolean;
  statut: "payee" | "a_payer" | "garantie";
  mode: string | null;
  payeeLe: number | null;
}

export interface LivraisonSav {
  dossierId: string;
  type: "enlevement" | "restitution";
  livreur: string | null;
  /** Jour de passage, à minuit (horodatage en ms). */
  jour: number;
  creneau: string;
  statut: "a_planifier" | "assignee" | "en_route" | "livree" | "echec";
  code: string;
}

export interface EspaceConstructeur {
  categories: CategorieAppareil[];
  moisGarantie: number;
  delai: string;
  circuit: string;
  /** Où trouver le numéro de série sur l'appareil. */
  ouTrouverSerie: string;
}

/** Vente enregistrée par LO Multimédia (registre servant au contrôle de garantie). */
export interface VenteSav {
  serie: string;
  categorie: CategorieAppareil;
  marque: string;
  modele: string;
  facture: string | null;
  bonLivraison: string | null;
  /** Date d'achat, AAAA-MM-JJ. */
  date: string;
  moisGarantie: number;
  client: string;
}

/** Appareil enregistré par le client dans son espace. */
export type AppareilSav = Omit<VenteSav, "client">;

export type TypeJustificatif = "FAC" | "BL" | "NONE";

export type EtatControle = "ok" | "bad" | "warn" | "wait" | "na";

export interface PointControle {
  etat: EtatControle;
  titre: string;
  detail: string;
}

export interface VerdictGarantie {
  ton: "ok" | "warn" | "crit" | "mute";
  garantie: StatutGarantie;
  titre: string;
  sousTitre: string;
}

export interface SaisieAppareil {
  categorie: CategorieAppareil;
  marque: string;
  modele: string;
  serie: string;
  justificatif: TypeJustificatif;
  numeroJustificatif: string;
  dateAchat: string;
  /** Nom et taille du fichier joint, ou null ; absent quand aucun fichier n'est demandé (appareil déjà enregistré). */
  fichier?: string | null | undefined;
  /** Conditions déclarées pouvant exclure la garantie (choc, liquide…). */
  conditions?: string[] | undefined;
}

export interface ClientSav {
  nom: string;
  prenom: string;
  telephone: string;
  initiales: string;
}
