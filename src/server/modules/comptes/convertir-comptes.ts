/**
 * Conversion des comptes entre le contrat ERP (français) et le contrat du
 * front (anglais, src/types/account.ts). Renommage pur : aucune valeur
 * n'est recalculée ni inventée.
 */
import type {
  AccountProfile,
  ChangePasswordRequest,
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
} from "@/types/account";

import type { components } from "../../shared/erp-types/ecommerce";

type Schemas = components["schemas"];
export type ProfilClientErp = Schemas["ProfilClientDto"];

/** Noms de champs ERP → front, pour les erreurs par champ (`details.champs`, `details.champ`). */
export const CHAMPS_ERP_VERS_FRONT: Record<string, string> = {
  identifiant: "identifier",
  motDePasse: "password",
  motDePasseActuel: "currentPassword",
  nouveauMotDePasse: "newPassword",
  prenom: "firstName",
  nom: "lastName",
  telephone: "phone",
  email: "email",
  ville: "city",
  consentements: "consents",
};

export function convertirProfil(profil: ProfilClientErp): AccountProfile {
  return {
    id: profil.id,
    firstName: profil.prenom,
    lastName: profil.nom,
    phone: profil.telephone,
    email: profil.email,
    city: profil.ville,
    consents: { ...profil.consentements },
    phoneVerified: profil.telephoneVerifie,
    createdAt: profil.dateCreation,
  };
}

export function versConnexionErp(demande: LoginRequest): Schemas["ConnexionClientDto"] {
  return { identifiant: demande.identifier, motDePasse: demande.password };
}

export function versInscriptionErp(demande: RegisterRequest): Schemas["InscriptionClientDto"] {
  return {
    prenom: demande.firstName,
    nom: demande.lastName,
    telephone: demande.phone,
    motDePasse: demande.password,
    ville: demande.city,
    ...(demande.email ? { email: demande.email } : {}),
    ...(demande.consents ? { consentements: demande.consents } : {}),
  };
}

export function versModificationProfilErp(
  demande: UpdateProfileRequest,
): Schemas["ModifierProfilClientDto"] {
  return {
    ...(demande.firstName !== undefined ? { prenom: demande.firstName } : {}),
    ...(demande.lastName !== undefined ? { nom: demande.lastName } : {}),
    ...(demande.email !== undefined ? { email: demande.email } : {}),
    ...(demande.city !== undefined ? { ville: demande.city } : {}),
    ...(demande.consents !== undefined ? { consentements: demande.consents } : {}),
  };
}

export function versChangementMotDePasseErp(
  demande: ChangePasswordRequest,
): Schemas["ChangerMotDePasseClientDto"] {
  return { motDePasseActuel: demande.currentPassword, nouveauMotDePasse: demande.newPassword };
}
