/**
 * Schémas d'entrée des routes comptes. Validation d'ergonomie seulement :
 * longueur du mot de passe, format du téléphone, etc. restent jugés par l'ERP
 * et ses refus sont relayés (champs renommés vers le front).
 */
import { z } from "zod";

const texte = (libelle: string, messageRequis = `${libelle} requis`) =>
  z.string({
    required_error: messageRequis,
    invalid_type_error: `${libelle} : texte attendu`,
  });
const requis = (libelle: string, message = `${libelle} requis`) =>
  texte(libelle, message).trim().min(1, message);
const email = texte("E-mail").trim().email("Format d'e-mail invalide");

const consentements = z.object({ sms: z.boolean(), email: z.boolean(), whatsapp: z.boolean() });

export const schemaConnexion = z.object({
  identifier: requis("Téléphone ou e-mail"),
  password: requis("Mot de passe"),
});

export const schemaInscription = z.object({
  firstName: requis("Prénom"),
  lastName: requis("Nom"),
  phone: requis("Téléphone"),
  email: email.optional(),
  password: requis("Mot de passe"),
  city: requis("Ville", "Ville requise"),
  consents: consentements.optional(),
});

export const schemaModificationProfil = z.object({
  firstName: requis("Prénom").optional(),
  lastName: requis("Nom").optional(),
  email: email.nullable().optional(),
  city: requis("Ville", "Ville requise").optional(),
  consents: consentements.optional(),
});

export const schemaChangementMotDePasse = z.object({
  currentPassword: requis("Mot de passe actuel"),
  newPassword: requis("Nouveau mot de passe"),
});

const REGIONS = [
  "DAKAR",
  "DIOURBEL",
  "FATICK",
  "KAFFRINE",
  "KAOLACK",
  "KEDOUGOU",
  "KOLDA",
  "LOUGA",
  "MATAM",
  "SAINT_LOUIS",
  "SEDHIOU",
  "TAMBACOUNDA",
  "THIES",
  "ZIGUINCHOR",
] as const;

/** Champ texte facultatif : une saisie vide n'est pas envoyée à l'ERP. */
const facultatif = (libelle: string) =>
  texte(libelle)
    .trim()
    .transform((valeur) => valeur || undefined)
    .optional();

const champsAdresse = {
  label: facultatif("Libellé"),
  recipient: facultatif("Destinataire"),
  phone: facultatif("Téléphone"),
  region: z.enum(REGIONS, { errorMap: () => ({ message: "Région inconnue" }) }).optional(),
  // null : retirer la zone (modification) ; vide : aucune zone.
  deliveryZoneCode: z
    .string()
    .trim()
    .transform((valeur) => valeur || null)
    .nullable()
    .optional(),
  instructions: facultatif("Indications"),
  isDefault: z.boolean().optional(),
};

export const schemaAjoutAdresse = z.object({
  ...champsAdresse,
  city: requis("Ville", "Ville requise"),
  district: requis("Commune ou quartier"),
  street: requis("Adresse", "Adresse requise"),
});

export const schemaModificationAdresse = z.object({
  ...champsAdresse,
  // En modification, les chaînes vides sont normalisées en null pour effacer ces champs.
  label: texte("Libellé").trim().transform((valeur) => valeur || null).nullable().optional(),
  instructions: texte("Indications").trim().transform((valeur) => valeur || null).nullable().optional(),
  city: requis("Ville", "Ville requise").optional(),
  district: requis("Commune ou quartier").optional(),
  street: requis("Adresse", "Adresse requise").optional(),
});
