import { http, HttpResponse, delay } from 'msw';
import {
  getOrCreateCart,
  addItemToCart,
  updateCartItemQuantity,
  removeCartItem,
} from '../db';
import type { AddToCartInput } from '@/types/cart';

/**
 * Mêmes chemins que le BFF (src/routes/api.v1.cart*.ts). Le BFF identifie le
 * panier par un cookie httpOnly ; le mock, par l'en-tête X-Mock-Session que
 * l'api-client envoie (identifiant de cartSession, aussi utilisé par le checkout mock).
 */
const panierDe = (request: Request) => request.headers.get('X-Mock-Session') ?? 'mock-cart';

export const cartHandlers = [
  // GET /api/v1/cart
  http.get('/api/v1/cart', async ({ request }) => {
    await delay(300);
    const cartId = panierDe(request);
    const cart = getOrCreateCart(cartId);
    return HttpResponse.json({ data: cart });
  }),

  // POST /api/v1/cart/items
  http.post('/api/v1/cart/items', async ({ request }) => {
    await delay(300);
    const cartId = panierDe(request);
    const body = (await request.json()) as AddToCartInput;

    if (
      typeof body.productId !== 'string' ||
      !Number.isInteger(body.quantity) ||
      body.quantity < 1 ||
      body.quantity > 99
    ) {
      return HttpResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Le produit et une quantité valide sont requis.',
          },
        },
        { status: 400 }
      );
    }

    try {
      const cart = addItemToCart(cartId, body);
      return HttpResponse.json({ data: cart });
    } catch (error) {
      const code = error instanceof Error ? error.message : 'PRODUCT_NOT_FOUND';
      const messages: Record<string, string> = {
        PRODUCT_NOT_FOUND: 'Produit introuvable.',
        OUT_OF_STOCK: 'Ce produit n’est plus disponible.',
        VARIANT_NOT_FOUND: 'Cette variante est indisponible.',
        ADDON_NOT_FOUND: 'Cet accessoire est indisponible.',
        SERVICE_PLAN_NOT_FOUND: 'Cette formule de service est indisponible.',
      };
      return HttpResponse.json(
        {
          error: {
            code: code === 'OUT_OF_STOCK' ? 'CONFLICT' : 'NOT_FOUND',
            message: messages[code] || 'Produit introuvable.',
          },
        },
        { status: code === 'OUT_OF_STOCK' ? 409 : 404 }
      );
    }
  }),

  // PATCH /api/v1/cart/items/:itemId
  http.patch('/api/v1/cart/items/:itemId', async ({ params, request }) => {
    await delay(250);
    const cartId = panierDe(request);
    const { itemId } = params as { itemId: string };
    const body = (await request.json()) as { quantity: number };

    if (!Number.isInteger(body.quantity) || body.quantity < 1 || body.quantity > 99) {
      return HttpResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'La quantité doit être comprise entre 1 et 99.',
          },
        },
        { status: 400 }
      );
    }

    const cart = updateCartItemQuantity(cartId, itemId, body.quantity);
    return HttpResponse.json({ data: cart });
  }),

  // DELETE /api/v1/cart/items/:itemId
  http.delete('/api/v1/cart/items/:itemId', async ({ params, request }) => {
    await delay(250);
    const cartId = panierDe(request);
    const { itemId } = params as { itemId: string };

    const cart = removeCartItem(cartId, itemId);
    return HttpResponse.json({ data: cart });
  }),
];
