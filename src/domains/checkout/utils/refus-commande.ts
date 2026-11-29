/**
 * Refus de commande de l'ERP que le tunnel explique au client (contrat §7.3).
 * On décide sur le `code`, jamais sur le message.
 */
import type { CartItem } from "@/types/cart";
import type { InsufficientStockDetails } from "@/types/order";

/** Refus après lesquels le récapitulatif affiché n'est plus à jour. */
const CODES_A_RELIRE = new Set(["TOTAL_MODIFIE", "COMMANDE_INVALIDE", "STOCK_INSUFFISANT"]);

export function doitRelireRecapitulatif(code: string | undefined): boolean {
  return code !== undefined && CODES_A_RELIRE.has(code);
}

/** Message à afficher ; `messageRecu` pour les refus sans texte dédié. */
export function messageRefusCommande(
  code: string | undefined,
  details: Record<string, unknown> | undefined,
  messageRecu: string,
): string {
  if (code === "TOTAL_MODIFIE") {
    return "Le total a changé depuis l'affichage. Vérifiez le nouveau récapitulatif, puis confirmez à nouveau.";
  }
  if (code === "STOCK_INSUFFISANT") {
    const disponible = details?.["availableQuantity"];
    if (typeof disponible !== "number") {
      // Stock illisible côté ERP : ce n'est pas une rupture.
      return "Le stock n'a pas pu être vérifié pour l'instant. Votre commande n'est pas enregistrée : réessayez dans un instant.";
    }
    if (disponible <= 0) {
      return "Un article de votre panier vient d'être épuisé (il n'en reste plus). Retirez-le de votre panier, puis confirmez à nouveau.";
    }
    return `Un article de votre panier vient d'être épuisé (il en reste ${disponible}). Ajustez votre panier, puis confirmez à nouveau.`;
  }
  return messageRecu;
}

/**
 * Lit les `details` d'un refus STOCK_INSUFFISANT (format du front). Un stock
 * absent ou non numérique vaut `null` : « illisible », pas une rupture.
 */
export function lireRefusStock(
  details: Record<string, unknown> | undefined,
): InsufficientStockDetails | null {
  if (!details || typeof details["requestedQuantity"] !== "number") return null;
  const disponible = details["availableQuantity"];
  const productId = details["productId"];
  const variantId = details["variantId"];
  const articleId = details["articleId"];
  return {
    articleId: typeof articleId === "string" ? articleId : "",
    ...(typeof productId === "string"
      ? { productId, variantId: typeof variantId === "string" ? variantId : null }
      : {}),
    requestedQuantity: details["requestedQuantity"],
    availableQuantity: typeof disponible === "number" ? disponible : null,
  };
}

/**
 * Lignes du panier en cause : toutes celles du produit (le stock est partagé
 * entre ses variantes). Sans `productId`, l'`articleId` de l'ERP, égal à
 * l'identifiant produit en source ERP.
 */
export function lignesEnCause(refus: InsufficientStockDetails, lignes: CartItem[]): CartItem[] {
  const produit = refus.productId ?? refus.articleId;
  if (!produit) return [];
  return lignes.filter((ligne) => ligne.productId === produit);
}

/**
 * Quantité à laquelle ramener `ligne` pour que le produit tienne dans le stock :
 * stock du produit moins les quantités des AUTRES lignes du même produit, sans
 * jamais dépasser la quantité actuelle, plancher à 0. `null` si le stock est
 * illisible (rien à ajuster : il faut réessayer).
 */
export function quantiteCible(
  refus: InsufficientStockDetails,
  ligne: CartItem,
  lignesProduit: CartItem[],
): number | null {
  if (refus.availableQuantity === null) return null;
  const autres = lignesProduit
    .filter((autre) => autre.id !== ligne.id)
    .reduce((total, autre) => total + autre.quantity, 0);
  return Math.max(0, Math.min(ligne.quantity, refus.availableQuantity - autres));
}

/**
 * L'ajustement n'est proposé que s'il laisse au moins un exemplaire et en
 * retire vraiment : sinon seul le retrait de la ligne reste possible.
 */
export function ajustementPossible(cible: number | null, ligne: CartItem): cible is number {
  return cible !== null && cible > 0 && cible < ligne.quantity;
}

/** Message affiché sur une ligne en cause. */
export function messageLigneStock(refus: InsufficientStockDetails, nombreDeLignes: number): string {
  const disponible = refus.availableQuantity;
  if (disponible === null) {
    return "Stock non vérifiable pour le moment : réessayez dans un instant.";
  }
  const partage =
    nombreDeLignes > 1 ? " Ce stock est partagé entre les variantes de ce produit." : "";
  if (disponible <= 0) {
    return `Quantité demandée non disponible : ce produit n'est plus en stock.${partage}`;
  }
  return `Quantité demandée non disponible : seulement ${disponible} en stock.${partage}`;
}
