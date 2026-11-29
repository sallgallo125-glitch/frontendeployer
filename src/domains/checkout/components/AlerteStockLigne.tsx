import type { CartItem } from "@/types/cart";
import type { InsufficientStockDetails } from "@/types/order";

import { ajustementPossible, messageLigneStock, quantiteCible } from "../utils/refus-commande";

/**
 * Ligne du panier en cause dans un refus de stock (STOCK_INSUFFISANT) : le
 * message et, si l'ERP a pu lire le stock, les actions directes. L'ajustement
 * ne fait que réduire ; l'ERP reste seul juge du stock.
 */
export function AlerteStockLigne({
  ligne,
  refus,
  motif,
  lignesProduit,
  occupe,
  onAjuster,
  onRetirer,
}: {
  ligne: CartItem;
  refus: InsufficientStockDetails;
  /** Motif détecté à l'ouverture du panier ; omis pour conserver l'usage du 409 commande. */
  motif?: "RUPTURE" | "QUANTITE_INSUFFISANTE" | "INCONNUE";
  lignesProduit: CartItem[];
  occupe: boolean;
  onAjuster: (ligne: CartItem, quantite: number) => void;
  onRetirer: (ligne: CartItem) => void;
}) {
  const illisible = motif === "INCONNUE" || refus.availableQuantity === null;
  const cible = quantiteCible(refus, ligne, lignesProduit);
  const message = motif === "RUPTURE"
    ? "Ce produit est en rupture de stock. Retirez-le pour continuer avec les autres articles."
    : motif === "INCONNUE"
      ? "Disponibilité à confirmer. Vous pouvez continuer votre commande ; le stock sera revérifié."
      : messageLigneStock(refus, lignesProduit.length);
  return (
    <div
      className={`summary-item-stock${illisible ? " summary-item-stock--illisible" : ""}`}
      role="alert"
    >
      <p>{message}</p>
      {motif === "RUPTURE" && (
        <div className="summary-item-stock-actions">
          <button
            type="button"
            className="btn-lo-mini"
            disabled={occupe}
            aria-label={`Retirer ${ligne.productName} du panier`}
            onClick={() => onRetirer(ligne)}
          >
            Retirer du panier
          </button>
        </div>
      )}
      {!illisible && motif !== "RUPTURE" && (
        <div className="summary-item-stock-actions">
          {ajustementPossible(cible, ligne) && (
            <button
              type="button"
              className="btn-lo-mini"
              disabled={occupe}
              aria-label={`Ajuster ${ligne.productName} à la quantité disponible (${cible})`}
              onClick={() => onAjuster(ligne, cible)}
            >
              Ajuster à la quantité disponible ({cible})
            </button>
          )}
          <button
            type="button"
            className="btn-lo-mini"
            disabled={occupe}
            aria-label={`Retirer ${ligne.productName} du panier`}
            onClick={() => onRetirer(ligne)}
          >
            Retirer du panier
          </button>
        </div>
      )}
    </div>
  );
}
