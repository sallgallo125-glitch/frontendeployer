import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { CartItem } from "@/types/cart";
import type { InsufficientStockDetails } from "@/types/order";

import { AlerteStockLigne } from "./AlerteStockLigne";

// Rendu statique (react-dom/server) : pas de jsdom dans le dépôt. Les clics et la
// revalidation du tunnel ne sont donc pas couverts ici.

const ligne = (id: string, quantity: number, variantId?: string): CartItem => ({
  id,
  productId: "p-1",
  ...(variantId ? { variantId } : {}),
  productName: "Casque",
  productSlug: "casque",
  imageUrl: "",
  quantity,
  unitPriceXof: 1000,
  lineTotalXof: 1000 * quantity,
});

const refus = (disponible: number | null, demandee: number): InsufficientStockDetails => ({
  articleId: "p-1",
  productId: "p-1",
  variantId: null,
  requestedQuantity: demandee,
  availableQuantity: disponible,
});

const rendre = (
  l: CartItem,
  r: InsufficientStockDetails,
  lignesProduit: CartItem[],
  occupe = false,
) =>
  renderToStaticMarkup(
    <AlerteStockLigne
      ligne={l}
      refus={r}
      lignesProduit={lignesProduit}
      occupe={occupe}
      onAjuster={() => {}}
      onRetirer={() => {}}
    />,
  );

describe("AlerteStockLigne", () => {
  it("stock partiel : message, rôle alert, ajustement ET retrait", () => {
    const l = ligne("l-1", 3);
    const html = rendre(l, refus(1, 3), [l]);
    expect(html).toContain('role="alert"');
    expect(html).toContain("Quantité demandée non disponible : seulement 1 en stock.");
    expect(html).toContain("Ajuster à la quantité disponible (1)");
    expect(html).toContain("Retirer du panier");
  });

  it("deux variantes : cible = stock moins l'autre ligne, message de stock partagé", () => {
    const a = ligne("l-1", 2, "v-noir");
    const b = ligne("l-2", 3, "v-blanc");
    const html = rendre(a, refus(4, 5), [a, b]);
    expect(html).toContain("Ajuster à la quantité disponible (1)");
    expect(html).toContain("partagé entre les variantes");
  });

  it("épuisé ou cible à 0 : seulement le retrait, jamais d'ajustement", () => {
    const l = ligne("l-1", 2);
    const html = rendre(l, refus(0, 2), [l]);
    expect(html).toContain("n&#x27;est plus en stock");
    expect(html).not.toContain("Ajuster");
    expect(html).toContain("Retirer du panier");
  });

  it("stock illisible : message de réessai, aucun bouton", () => {
    const l = ligne("l-1", 2);
    const html = rendre(l, refus(null, 2), [l]);
    expect(html).toContain("Stock non vérifiable pour le moment");
    expect(html).toContain("summary-item-stock--illisible");
    expect(html).not.toContain("<button");
  });

  it("jamais d'augmentation : stock supérieur à la quantité, pas d'ajustement", () => {
    const l = ligne("l-1", 2);
    expect(rendre(l, refus(10, 2), [l])).not.toContain("Ajuster");
  });

  it("action en cours : boutons désactivés", () => {
    const l = ligne("l-1", 3);
    const html = rendre(l, refus(1, 3), [l], true);
    expect(html.match(/disabled=""/g)).toHaveLength(2);
  });

  it("rupture du panier : explique l'exclusion et ne propose que le retrait", () => {
    const l = ligne("l-1", 2);
    const html = renderToStaticMarkup(
      <AlerteStockLigne
        ligne={l}
        refus={refus(0, 2)}
        motif="RUPTURE"
        lignesProduit={[l]}
        occupe={false}
        onAjuster={() => {}}
        onRetirer={() => {}}
      />,
    );
    expect(html).toContain("est en rupture de stock");
    expect(html).toContain("Retirer du panier");
    expect(html).not.toContain("Ajuster");
  });

  it("disponibilité inconnue : reste commandable sans action de stock", () => {
    const l = ligne("l-1", 2);
    const html = renderToStaticMarkup(
      <AlerteStockLigne
        ligne={l}
        refus={refus(null, 2)}
        motif="INCONNUE"
        lignesProduit={[l]}
        occupe={false}
        onAjuster={() => {}}
        onRetirer={() => {}}
      />,
    );
    expect(html).toContain("Disponibilité à confirmer");
    expect(html).not.toContain("<button");
  });
});
