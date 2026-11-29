/**
 * Panier stocké + validation de l'ERP → contrat du front (src/types/cart.ts).
 * Renommage pur : prix, montants et sous-total sont ceux de l'ERP.
 */
import type { Cart, CartAnomaly, CartItem } from "@/types/cart";

import type { components } from "../../shared/erp-types/ecommerce";
import type { LignePanierStockee } from "./source-paniers";

type Schemas = components["schemas"];
export type ValidationPanierErp = Schemas["ValidationPanierDto"];
export type AnomaliePanierErp = Schemas["AnomaliePanierDto"];

export function convertirAnomalie(anomalie: AnomaliePanierErp): CartAnomaly {
  return {
    code: anomalie.code,
    message: anomalie.message,
    productId: anomalie.produitId,
    variantId: anomalie.varianteId,
    details: anomalie.details,
  };
}

const memeLigne = (
  a: { produitId: string; varianteId: string | null },
  b: { produitId: string; varianteId: string | null },
) => a.produitId === b.produitId && (a.varianteId ?? null) === (b.varianteId ?? null);

export function trouverLigneValidee(
  validation: ValidationPanierErp,
  ligne: { produitId: string; varianteId: string | null },
) {
  return validation.lignes.find((validee) => memeLigne(validee, ligne));
}

function convertirLigne(ligne: LignePanierStockee, validation: ValidationPanierErp): CartItem {
  const validee = trouverLigneValidee(validation, ligne);
  return {
    id: ligne.id,
    productId: ligne.produitId,
    ...(ligne.varianteId ? { variantId: ligne.varianteId } : {}),
    productName: validee?.designation ?? "Produit indisponible",
    variantLabel: validee?.libelleVariante ?? null,
    productSlug: ligne.affichage?.slug ?? "",
    imageUrl: ligne.affichage?.imageUrl ?? "",
    quantity: ligne.quantite,
    unitPriceXof: validee?.prixUnitaire ?? null,
    lineTotalXof: validee?.montant ?? null,
    anomalies: (validee?.anomalies ?? []).map(convertirAnomalie),
  };
}

export function convertirPanier(
  idPanier: string,
  lignes: LignePanierStockee[],
  validation: ValidationPanierErp | null,
): Cart {
  // Panier vide : rien à demander à l'ERP.
  if (!validation || lignes.length === 0) {
    return { id: idPanier, items: [], subtotalXof: 0, itemCount: 0, valid: true, anomalies: [] };
  }
  return {
    id: idPanier,
    items: lignes.map((ligne) => convertirLigne(ligne, validation)),
    subtotalXof: validation.sousTotal,
    itemCount: lignes.reduce((total, ligne) => total + ligne.quantite, 0),
    valid: validation.valide,
    anomalies: validation.anomalies
      .filter((anomalie) => anomalie.produitId === null)
      .map(convertirAnomalie),
    validUntil: validation.valideJusqua,
    deliveryFeeXof: validation.fraisLivraison,
    deliveryFeeToConfirm: validation.fraisLivraisonAConfirmer,
    totalXof: validation.total,
  };
}
