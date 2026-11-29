/**
 * Options de livraison ERP → contrat du front (src/types/delivery.ts).
 * Renommage pur : frais et délais sont ceux de l'ERP.
 */
import type { DeliveryOptions } from "@/types/delivery";

import type { components } from "../../shared/erp-types/ecommerce";

export type OptionsLivraisonErp = components["schemas"]["OptionsLivraisonDto"];

export function convertirOptionsLivraison(options: OptionsLivraisonErp): DeliveryOptions {
  return {
    modes: options.modes.map((mode) => ({
      code: mode.code,
      name: mode.libelle,
      description: mode.description,
      feeXof: mode.frais,
      feeToConfirm: mode.fraisAConfirmer,
      acceptedPaymentModes: [...mode.modesPaiementAcceptes],
    })),
    regions: options.regions.map((region) => ({
      code: region.code,
      name: region.libelle,
      isDefault: region.parDefaut,
      feeXof: region.frais,
      minDays: region.delaiJoursMin,
      maxDays: region.delaiJoursMax,
      hasZones: region.aDesZones,
    })),
    zones: options.zones.map((zone) => ({
      code: zone.code,
      name: zone.libelle,
      region: zone.region,
      feeXof: zone.frais,
      minDays: zone.delaiJoursMin,
      maxDays: zone.delaiJoursMax,
    })),
    stores: options.boutiques.map((boutique) => ({
      id: boutique.id,
      code: boutique.code,
      name: boutique.nom,
      address: boutique.adresse,
      city: boutique.ville,
      phone: boutique.telephone,
      openingHours: boutique.horaires,
      preparationHours: boutique.delaiPreparationHeures,
    })),
  };
}
