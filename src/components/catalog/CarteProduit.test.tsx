import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CarteProduit, type ProduitCarte } from "./CarteProduit";
import { ProductCard } from "./ProductCard";
import type { AvailabilityDetail, ProductListItem } from "@/types/catalog";

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>();
  const React = await import("react");
  return {
    ...actual,
    Link: ({ children, className }: { children?: import("react").ReactNode; className?: string }) =>
      React.createElement("a", { className }, children),
    useNavigate: () => vi.fn(),
  };
});

vi.mock("@/domains/cart/mutations/useAddToCart", () => ({
  useAddToCart: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock("@/domains/customer/mutations/useToggleFavorite", () => ({
  useToggleFavorite: () => ({ mutate: vi.fn() }),
}));

vi.mock("@/domains/customer/queries/useFavorites", () => ({
  useFavorites: () => ({ data: { data: [] } }),
}));

vi.mock("@/components/catalog/EquivalentDevise", () => ({
  EquivalentDevise: () => null,
}));

const creerProduit = (modifications: Partial<ProductListItem> = {}): ProductListItem => ({
  id: "prd-1",
  slug: "ordinateur-test",
  name: "Ordinateur de test",
  brand: { id: "marque-1", name: "LO", slug: "lo" },
  category: { id: "categorie-1", name: "Informatique", slug: "informatique" },
  salePriceXof: 100_000,
  primaryImageUrl: "https://example.test/principal.jpg",
  tags: [],
  ratingAverage: 0,
  ratingCount: 0,
  stockStatus: "IN_STOCK",
  ...modifications,
});

const creerCarte = (modifications: Partial<ProduitCarte> = {}): ProduitCarte => ({
  id: "prd-1",
  slug: "ordinateur-test",
  name: "Ordinateur de test",
  brand: { name: "LO" },
  primaryImageUrl: "https://example.test/principal.jpg",
  salePriceXof: 100_000,
  ratingCount: 0,
  stockStatus: "IN_STOCK",
  ...modifications,
});

describe("cartes produit du catalogue", () => {
  it.each([
    ["IN_STOCK", 12, "En stock"],
    ["LOW_STOCK", 1, "Plus que 1 en stock !"],
    ["LOW_STOCK", 5, "Plus que 5 en stock !"],
    ["LOW_STOCK", 6, "En stock"],
    ["LOW_STOCK", 0, "Rupture de stock"],
    ["LOW_STOCK", null, "Stock limité"],
    ["BACKORDER", null, "Sur commande"],
    ["UNKNOWN", null, "Disponibilité à confirmer"],
  ] as const)("rend l'état %s sans inventer de quantité", (state, quantity, label) => {
    const availability: AvailabilityDetail = {
      state,
      availableQuantity: quantity,
      leadTimeDays: null,
    };
    const markup = renderToStaticMarkup(
      <ProductCard
        product={creerProduit({
          availability,
          stockStatus: "LOW_STOCK",
        })}
      />,
    );

    expect(markup).toContain(label);
    if (quantity === null || quantity === 0 || quantity > 5) {
      expect(markup).not.toContain("Plus que");
    }
    if (state === "BACKORDER" || state === "UNKNOWN") {
      expect(markup).not.toMatch(/<button[^>]*disabled=""/);
    }
  });

  it("affiche le stock limité exact et la seconde image dans ProductCard", () => {
    const markup = renderToStaticMarkup(
      <ProductCard
        product={creerProduit({
          secondaryImageUrl: "https://example.test/seconde.jpg",
          stockStatus: "LOW_STOCK",
          availability: {
            state: "LOW_STOCK",
            availableQuantity: 3,
            leadTimeDays: null,
          },
        })}
      />,
    );

    expect(markup).toContain("Plus que 3 en stock !");
    expect(markup).toContain('src="https://example.test/seconde.jpg"');
    expect(markup).toContain('class="catalogue-image-secondaire"');
  });

  it("désactive l'ajout rapide en rupture sur les deux types de carte", () => {
    const productMarkup = renderToStaticMarkup(
      <ProductCard
        product={creerProduit({
          stockStatus: "OUT_OF_STOCK",
          availability: {
            state: "OUT_OF_STOCK",
            availableQuantity: null,
            leadTimeDays: null,
          },
        })}
      />,
    );
    const carteMarkup = renderToStaticMarkup(
      <CarteProduit
        produit={creerCarte({
          stockStatus: "OUT_OF_STOCK",
          availability: {
            state: "OUT_OF_STOCK",
            availableQuantity: null,
            leadTimeDays: null,
          },
        })}
        favori={false}
        enAjout={false}
        onFavori={() => undefined}
        onAjouter={() => undefined}
      />,
    );

    expect(productMarkup).toContain("Rupture de stock");
    expect(productMarkup).toMatch(
      /<button[^>]*disabled=""[^>]*aria-label="Ajouter au panier : Ordinateur de test"/,
    );
    expect(carteMarkup).toContain("Rupture de stock");
    expect(carteMarkup).toMatch(
      /<button[^>]*disabled=""[^>]*aria-label="Ajouter au panier : Ordinateur de test"/,
    );
  });

  it("affiche le logo LMIH si la photo principale est absente", () => {
    const productMarkup = renderToStaticMarkup(
      <ProductCard product={creerProduit({ primaryImageUrl: "" })} />,
    );
    const carteMarkup = renderToStaticMarkup(
      <CarteProduit
        produit={creerCarte({ primaryImageUrl: "" })}
        favori={false}
        enAjout={false}
        onFavori={() => undefined}
        onAjouter={() => undefined}
      />,
    );

    expect(productMarkup).toContain("LO MULTIMEDIA");
    expect(carteMarkup).toContain("LO MULTIMEDIA");
  });

  it("conserve l'action « Choisir » pour les produits à variantes en rupture", () => {
    const markup = renderToStaticMarkup(
      <CarteProduit
        produit={creerCarte({ hasVariants: true, stockStatus: "OUT_OF_STOCK" })}
        favori={false}
        enAjout={false}
        onFavori={() => undefined}
        onAjouter={() => undefined}
      />,
    );

    expect(markup).toContain("Choisir");
    expect(markup).not.toContain('aria-label="Ajouter au panier : Ordinateur de test"');
  });
});
