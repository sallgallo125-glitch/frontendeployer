/**
 * Profils du back-office LO+ (cahier des charges §3) : huit rôles, chacun avec
 * sa liste d'actions autorisées. Chaque route vérifie le droit côté serveur ;
 * l'écran ne fait que masquer ou griser.
 *
 * Démonstration : le profil actif se choisit dans la barre du haut (comme dans
 * le prototype). En production il viendra de l'authentification du personnel.
 */

import { readToken } from "../session-db";

export const STAFF_ACTIONS = {
  pos: "encaisser et valider des factures",
  client_create: "créer une carte client",
  client_edit: "modifier une fiche client",
  adjust: "ajuster des points",
  adjust_appr: "valider un ajustement de points (second regard)",
  convert: "convertir des points pour un client",
  catalogue: "gérer le catalogue d'échange",
  config: "modifier la configuration",
  campagne: "gérer les campagnes (Journée LO+)",
  block: "bloquer ou migrer une carte",
  refund: "enregistrer un retour ou une annulation",
  giftsell: "vendre une carte cadeau",
  giftactivate: "activer une carte cadeau",
  export: "exporter des données",
  audit: "consulter le journal",
  parrain: "gérer le parrainage",
  litige: "ouvrir un litige ou noter une enquête",
  litige_decide: "trancher un litige, dégeler ou réémettre une carte",
  livraison: "confirmer une livraison",
  gel: "bloquer temporairement une carte cadeau en cas de doute",
  paiements_voir: "suivre le tableau des paiements en ligne",
  paiement_verifier: "vérifier ou rapprocher un paiement en ligne",
} as const;

export type StaffAction = keyof typeof STAFF_ACTIONS;

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  acts: StaffAction[];
  /** Administrateur système : gère la plateforme sans voir les données nominatives. */
  noPerso?: boolean;
  /** Boutique de rattachement (manager). */
  pv?: string;
}

export const STAFF: StaffMember[] = [
  {
    id: "U1",
    name: "Seydou Lo",
    role: "Direction générale",
    acts: [
      "pos",
      "client_create",
      "client_edit",
      "adjust",
      "adjust_appr",
      "convert",
      "catalogue",
      "config",
      "campagne",
      "block",
      "refund",
      "giftsell",
      "giftactivate",
      "export",
      "audit",
      "parrain",
      "litige",
      "litige_decide",
      "livraison",
      "paiements_voir",
      "paiement_verifier",
    ],
  },
  {
    id: "U2",
    name: "Awa Sarr",
    role: "Responsable fidélité",
    acts: [
      "client_create",
      "client_edit",
      "adjust",
      "adjust_appr",
      "convert",
      "catalogue",
      "config",
      "campagne",
      "block",
      "refund",
      "giftsell",
      "giftactivate",
      "export",
      "audit",
      "parrain",
      "litige",
      "litige_decide",
      "paiements_voir",
      "paiement_verifier",
    ],
  },
  {
    id: "U3",
    name: "Pape Mbaye",
    role: "Caissier / vendeur boutique",
    acts: [
      "pos",
      "client_create",
      "convert",
      "giftsell",
      "giftactivate",
      "refund",
      "parrain",
      "litige",
      "gel",
      "paiements_voir",
    ],
  },
  {
    id: "U4",
    name: "Khadija Thiam",
    role: "Agent SAV",
    acts: ["pos", "client_create", "convert", "litige", "paiements_voir"],
  },
  {
    id: "U5",
    name: "Aminata Sy",
    role: "Comptable",
    acts: ["export", "audit", "paiements_voir"],
  },
  {
    id: "U6",
    name: "Modou Seck",
    role: "Administrateur système",
    acts: ["config", "audit"],
    noPerso: true,
  },
  {
    id: "U7",
    name: "Ibrahima Kane",
    role: "Service livraison",
    acts: ["livraison", "audit", "litige", "paiements_voir", "paiement_verifier"],
  },
  {
    id: "U8",
    name: "Moussa Cissé",
    role: "Manager de boutique (Prestige)",
    pv: "PR",
    acts: [
      "pos",
      "client_create",
      "convert",
      "giftsell",
      "giftactivate",
      "refund",
      "parrain",
      "litige",
      "livraison",
      "paiements_voir",
      "paiement_verifier",
    ],
  },
];

export const DEFAULT_STAFF_ID = "U1";

const acting = new Map<string, string>();

export const staffById = (id: string) => STAFF.find((member) => member.id === id) ?? null;

export const staffName = (id: string) =>
  id === "SYSTEME"
    ? "Système"
    : id === "CLIENT"
      ? "Client (site web)"
      : (staffById(id)?.name ?? id);

/** Profil actif de la session (Direction générale par défaut). */
export function staffFor(request: Request): StaffMember {
  const token = readToken(request);
  const id = (token && acting.get(token)) || DEFAULT_STAFF_ID;
  return staffById(id) ?? (STAFF[0] as StaffMember);
}

export function setActingStaff(request: Request, id: string): StaffMember | null {
  const token = readToken(request);
  const member = staffById(id);
  if (!token || !member) return null;
  acting.set(token, member.id);
  return member;
}

export const can = (member: StaffMember, action: StaffAction) => member.acts.includes(action);

/** Message de refus, identique au prototype. */
export const whyNot = (member: StaffMember, action: StaffAction) =>
  `Votre rôle (${member.role}) ne permet pas de ${STAFF_ACTIONS[action]}.`;

/** Nom abrégé pour un profil sans accès aux données nominatives. */
export function maskName(member: StaffMember, name: string) {
  if (!member.noPerso) return name;
  const initial = name.trim().slice(0, 1).toUpperCase();
  return initial ? `${initial}. ***` : "***";
}
