/**
 * Carnet d'adresses : contrat ERP (français) ↔ contrat du front (src/types/account.ts).
 */
import type { AccountAddress, AddressRequest } from "@/types/account";

import type { components } from "../../shared/erp-types/ecommerce";

type Schemas = components["schemas"];
export type AdresseClientErp = Schemas["AdresseClientDto"];
type AjoutAdresseErp = Schemas["AjouterAdresseClientDto"];

/** Noms de champs ERP → front, pour les erreurs par champ. */
export const CHAMPS_ADRESSE_ERP_VERS_FRONT: Record<string, string> = {
  libelle: "label",
  destinataire: "recipient",
  telephone: "phone",
  region: "region",
  zoneLivraisonCode: "deliveryZoneCode",
  ville: "city",
  commune: "district",
  adresse: "street",
  indications: "instructions",
  parDefaut: "isDefault",
};

export function convertirAdresse(adresse: AdresseClientErp): AccountAddress {
  return {
    id: adresse.id,
    label: adresse.libelle,
    recipient: adresse.destinataire,
    phone: adresse.telephone,
    region: adresse.region,
    deliveryZone: adresse.zoneLivraison
      ? { code: adresse.zoneLivraison.code, name: adresse.zoneLivraison.libelle }
      : null,
    city: adresse.ville,
    district: adresse.commune,
    street: adresse.adresse,
    instructions: adresse.indications,
    isDefault: adresse.parDefaut,
  };
}

/** Corps ERP : seuls les champs fournis sont envoyés (PATCH partiel). */
type CorpsAdresseErp = Omit<Partial<AjoutAdresseErp>, "libelle" | "indications"> & {
  libelle?: string | null;
  indications?: string | null;
};

export function versAdresseErp(demande: AddressRequest): CorpsAdresseErp {
  const corps: CorpsAdresseErp = {};
  if (demande.label !== undefined) corps.libelle = demande.label;
  if (demande.recipient !== undefined) corps.destinataire = demande.recipient;
  if (demande.phone !== undefined) corps.telephone = demande.phone;
  if (demande.region !== undefined) corps.region = demande.region;
  if (demande.deliveryZoneCode !== undefined) corps.zoneLivraisonCode = demande.deliveryZoneCode;
  if (demande.city !== undefined) corps.ville = demande.city;
  if (demande.district !== undefined) corps.commune = demande.district;
  if (demande.street !== undefined) corps.adresse = demande.street;
  if (demande.instructions !== undefined) corps.indications = demande.instructions;
  if (demande.isDefault !== undefined) corps.parDefaut = demande.isDefault;
  return corps;
}
