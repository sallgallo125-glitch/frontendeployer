import { describe, expect, it } from "vitest";

import type { CartItem } from "@/types/cart";
import type { InsufficientStockDetails } from "@/types/order";

import {
  ajustementPossible,
  doitRelireRecapitulatif,
  lignesEnCause,
  lireRefusStock,
  messageLigneStock,
  messageRefusCommande,
  quantiteCible,
} from "./refus-commande";

const ligne = (
  id: string,
  quantity: number,
  options: { productId?: string; variantId?: string } = {},
): CartItem => ({
  id,
  productId: options.productId ?? "p-1",
  ...(options.variantId ? { variantId: options.variantId } : {}),
  productName: "Produit",
  productSlug: "produit",
  imageUrl: "",
  quantity,
  unitPriceXof: 1000,
  lineTotalXof: 1000 * quantity,
});

const refus = (
  disponible: number | null,
  demandee = 5,
  ids: Partial<InsufficientStockDetails> = {},
): InsufficientStockDetails => ({
  articleId: "p-1",
  productId: "p-1",
  variantId: null,
  requestedQuantity: demandee,
  availableQuantity: disponible,
  ...ids,
});

describe("refus de commande", () => {
  it("relit le récapitulatif après un total modifié, une anomalie ou une rupture", () => {
    expect(doitRelireRecapitulatif("TOTAL_MODIFIE")).toBe(true);
    expect(doitRelireRecapitulatif("COMMANDE_INVALIDE")).toBe(true);
    expect(doitRelireRecapitulatif("STOCK_INSUFFISANT")).toBe(true);
    expect(doitRelireRecapitulatif("ERP_INDISPONIBLE")).toBe(false);
    expect(doitRelireRecapitulatif(undefined)).toBe(false);
  });

  it("rupture de dernière seconde : quantité restante", () => {
    expect(
      messageRefusCommande(
        "STOCK_INSUFFISANT",
        { requestedQuantity: 3, availableQuantity: 1 },
        "brut",
      ),
    ).toBe(
      "Un article de votre panier vient d'être épuisé (il en reste 1). Ajustez votre panier, puis confirmez à nouveau.",
    );
  });

  it("rupture totale : plus aucun exemplaire", () => {
    expect(
      messageRefusCommande(
        "STOCK_INSUFFISANT",
        { requestedQuantity: 2, availableQuantity: 0 },
        "brut",
      ),
    ).toBe(
      "Un article de votre panier vient d'être épuisé (il n'en reste plus). Retirez-le de votre panier, puis confirmez à nouveau.",
    );
  });

  it("stock illisible : pas une rupture, réessayer", () => {
    expect(
      messageRefusCommande(
        "STOCK_INSUFFISANT",
        { requestedQuantity: 2, availableQuantity: null },
        "brut",
      ),
    ).toBe(
      "Le stock n'a pas pu être vérifié pour l'instant. Votre commande n'est pas enregistrée : réessayez dans un instant.",
    );
  });

  it("total modifié : message dédié", () => {
    expect(messageRefusCommande("TOTAL_MODIFIE", undefined, "brut")).toBe(
      "Le total a changé depuis l'affichage. Vérifiez le nouveau récapitulatif, puis confirmez à nouveau.",
    );
  });

  it("autre refus : message reçu", () => {
    expect(messageRefusCommande("COMMANDE_INVALIDE", undefined, "brut")).toBe("brut");
    expect(messageRefusCommande(undefined, undefined, "brut")).toBe("brut");
  });
});

describe("lecture du refus de stock", () => {
  it("relit productId, variantId et les quantités", () => {
    expect(
      lireRefusStock({
        articleId: "a-1",
        productId: "p-1",
        variantId: "v-1",
        requestedQuantity: 3,
        availableQuantity: 1,
      }),
    ).toEqual({
      articleId: "a-1",
      productId: "p-1",
      variantId: "v-1",
      requestedQuantity: 3,
      availableQuantity: 1,
    });
  });

  it("ERP sans produitId : pas de productId ; stock absent : illisible", () => {
    const lu = lireRefusStock({ articleId: "a-1", requestedQuantity: 3 });
    expect(lu).toEqual({ articleId: "a-1", requestedQuantity: 3, availableQuantity: null });
    expect(lu).not.toHaveProperty("productId");
  });

  it("autre refus ou details absents : rien à lire", () => {
    expect(lireRefusStock(undefined)).toBeNull();
    expect(lireRefusStock({ currentTotalXof: 5 })).toBeNull();
  });
});

describe("lignes en cause", () => {
  const panier = [
    ligne("l-1", 2, { variantId: "v-noir" }),
    ligne("l-2", 3, { variantId: "v-blanc" }),
    ligne("l-3", 1, { productId: "p-2" }),
  ];

  it("retrouve la ligne par productId", () => {
    expect(
      lignesEnCause(refus(1), [ligne("l-1", 3), ligne("l-3", 1, { productId: "p-2" })]),
    ).toEqual([ligne("l-1", 3)]);
  });

  it("deux variantes du même produit : les deux lignes, pas celle d'un autre produit", () => {
    expect(lignesEnCause(refus(4), panier).map((l) => l.id)).toEqual(["l-1", "l-2"]);
  });

  it("sans productId : repli sur articleId", () => {
    const sansProduit: InsufficientStockDetails = {
      articleId: "p-2",
      requestedQuantity: 1,
      availableQuantity: 0,
    };
    expect(lignesEnCause(sansProduit, panier).map((l) => l.id)).toEqual(["l-3"]);
  });

  it("produit absent du panier : aucune ligne", () => {
    expect(lignesEnCause(refus(1, 2, { productId: "inconnu" }), panier)).toEqual([]);
  });
});

describe("quantité cible de l'ajustement", () => {
  it("une ligne : le stock disponible", () => {
    const l = ligne("l-1", 3);
    expect(quantiteCible(refus(1), l, [l])).toBe(1);
  });

  it("variantes : stock du produit moins les AUTRES lignes", () => {
    const a = ligne("l-1", 2, { variantId: "v-noir" });
    const b = ligne("l-2", 3, { variantId: "v-blanc" });
    expect(quantiteCible(refus(4), a, [a, b])).toBe(1); // 4 - 3
    expect(quantiteCible(refus(4), b, [a, b])).toBe(2); // 4 - 2
  });

  it("plancher à 0 quand les autres lignes prennent déjà tout le stock", () => {
    const a = ligne("l-1", 2, { variantId: "v-noir" });
    const b = ligne("l-2", 3, { variantId: "v-blanc" });
    expect(quantiteCible(refus(2), a, [a, b])).toBe(0); // 2 - 3 < 0
    expect(quantiteCible(refus(0), a, [a])).toBe(0);
  });

  it("jamais supérieure à la quantité actuelle", () => {
    const l = ligne("l-1", 2);
    expect(quantiteCible(refus(10), l, [l])).toBe(2);
  });

  it("stock illisible : pas de cible", () => {
    const l = ligne("l-1", 2);
    expect(quantiteCible(refus(null), l, [l])).toBeNull();
  });

  it("l'ajustement n'est proposé que s'il réduit en gardant au moins 1", () => {
    const l = ligne("l-1", 3);
    expect(ajustementPossible(1, l)).toBe(true);
    expect(ajustementPossible(0, l)).toBe(false); // seulement le retrait
    expect(ajustementPossible(3, l)).toBe(false); // rien à réduire
    expect(ajustementPossible(null, l)).toBe(false);
  });
});

describe("message sur la ligne", () => {
  it("stock restant, et stock partagé entre variantes", () => {
    expect(messageLigneStock(refus(2), 1)).toBe(
      "Quantité demandée non disponible : seulement 2 en stock.",
    );
    expect(messageLigneStock(refus(2), 2)).toBe(
      "Quantité demandée non disponible : seulement 2 en stock. Ce stock est partagé entre les variantes de ce produit.",
    );
  });

  it("épuisé, et stock illisible", () => {
    expect(messageLigneStock(refus(0), 1)).toBe(
      "Quantité demandée non disponible : ce produit n'est plus en stock.",
    );
    expect(messageLigneStock(refus(null), 1)).toBe(
      "Stock non vérifiable pour le moment : réessayez dans un instant.",
    );
  });
});
