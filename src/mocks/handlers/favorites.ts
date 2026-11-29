import { http, HttpResponse, delay } from "msw";
import productsFixture from "../fixtures/products.json";
import type { FavoriteProduct } from "@/types/favorites";

const FAVORITES_STORAGE_KEY = "lo_mock_favorites";

function getSession(request: Request) {
  return request.headers.get("x-mock-session");
}

function getStorageKey(session: string) {
  return `${FAVORITES_STORAGE_KEY}:${session}`;
}

function getFavoriteIds(session: string): Set<string> {
  if (typeof window === "undefined" || !session) {
    return new Set<string>();
  }

  try {
    const raw = window.sessionStorage.getItem(getStorageKey(session));
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set<string>();
  }
}

function saveFavoriteIds(session: string, ids: Set<string>) {
  if (typeof window === "undefined" || !session) {
    return;
  }

  window.sessionStorage.setItem(getStorageKey(session), JSON.stringify([...ids]));
}

function getFavorites(request: Request): FavoriteProduct[] | null {
  const session = getSession(request);
  if (!session) return null;

  const ids = getFavoriteIds(session);
  return productsFixture
    .filter((product) => ids.has(product.id))
    .map((product) => ({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      salePriceXof: product.salePriceXof,
      imageUrl: product.primaryImageUrl,
    }));
}

export const favoritesHandlers = [
  http.get("/api/v1/favorites", async ({ request }) => {
    await delay(200);
    const favorites = getFavorites(request);
    return favorites === null
      ? HttpResponse.json({ error: { code: "UNAUTHORIZED", message: "Connexion requise." } }, { status: 401 })
      : HttpResponse.json({ data: favorites });
  }),
  http.post("/api/v1/favorites", async ({ request }) => {
    await delay(200);
    const session = getSession(request);
    const favorites = getFavorites(request);
    if (favorites === null || !session) {
      return HttpResponse.json({ error: { code: "UNAUTHORIZED", message: "Connexion requise." } }, { status: 401 });
    }
    const body = (await request.json()) as { productId: string };
    const product = productsFixture.find((item) => item.id === body.productId);
    if (!product) return HttpResponse.json({ error: { code: "NOT_FOUND", message: "Produit introuvable." } }, { status: 404 });

    const ids = getFavoriteIds(session);
    ids.add(product.id);
    saveFavoriteIds(session, ids);
    return HttpResponse.json({ data: getFavorites(request) ?? [] });
  }),
  http.delete("/api/v1/favorites/:productId", async ({ request, params }) => {
    await delay(200);
    const session = getSession(request);
    const favorites = getFavorites(request);
    if (favorites === null || !session) {
      return HttpResponse.json({ error: { code: "UNAUTHORIZED", message: "Connexion requise." } }, { status: 401 });
    }

    const ids = getFavoriteIds(session);
    ids.delete(String(params["productId"]));
    saveFavoriteIds(session, ids);
    return HttpResponse.json({ data: getFavorites(request) ?? [] });
  }),
];