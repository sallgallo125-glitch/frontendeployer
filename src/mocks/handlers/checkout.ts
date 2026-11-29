import { http, HttpResponse } from 'msw';
import { getOrCreateCart } from '../db';
import type {
  CheckoutGiftCardQuote,
  CheckoutValidateInput,
  CreateOrderInput,
  Order,
} from '@/types/checkout';
import { calculateCheckoutTotals } from '@/domains/checkout/utils/checkoutTotals';
import { fail, networkLatency, ok } from '../latency';
import { memberFor } from '../loyalty-members';
import { currentUser } from '../session-db';
import {
  checkAuthorization,
  creditOrderPoints,
  debitGiftCard,
  debitOrderPoints,
  quoteGiftCard,
  quotePoints,
  sendGiftCardOtp,
} from '../checkout-payments';

const ordersStore: Record<string, Order> = {};

/** Compte LO+ de la session, ou `null` pour un client non connecté. */
function sessionMember(request: Request) {
  const user = currentUser(request);
  return user ? memberFor(user) : null;
}

/** Montant de la commande avant points et carte cadeau (livraison comprise). */
function orderTotals(body: CheckoutValidateInput | CreateOrderInput) {
  const cart = getOrCreateCart(body.cartId);
  const totals = calculateCheckoutTotals(
    cart.subtotalXof,
    body.deliveryMethodCode,
    body.zoneId,
    body.promoCode
  );
  return { cart, totals };
}

export const checkoutHandlers = [
  /**
   * POST /api/v1/checkout/validate — seule source des montants affichés.
   * Extension LO+ (docs/contrats/lo-plus.md §6) : `pointsToUse` et `giftCard`.
   */
  http.post('*/api/v1/checkout/validate', async ({ request }) => {
    await networkLatency(250, 450);
    const body = (await request.json()) as CheckoutValidateInput;
    const { totals } = orderTotals(body);
    const merchandiseXof = totals.subtotalXof - totals.promoDiscountXof;

    const points = quotePoints(
      sessionMember(request),
      totals.totalXof,
      merchandiseXof,
      body.pointsToUse
    );
    if (!points.ok) {
      return fail('VALIDATION_ERROR', points.message, { pointsToUse: points.message });
    }

    const dueAfterPoints = totals.totalXof - points.quote.pointsDiscountXof;
    let giftCard: CheckoutGiftCardQuote | null = null;
    if (body.giftCard?.code) {
      giftCard = quoteGiftCard(body.giftCard, dueAfterPoints, body.cartId).quote;
    }
    const giftCardAppliedXof = giftCard?.status === 'AUTHORIZED' ? giftCard.appliedXof : 0;

    return ok({
      ...totals,
      loyalty: points.quote,
      giftCard,
      giftCardAppliedXof,
      amountToPayXof: dueAfterPoints - giftCardAppliedXof,
    });
  }),

  /** POST /api/v1/checkout/gift-card-otp — code de confirmation (SMS simulé). */
  http.post('*/api/v1/checkout/gift-card-otp', async ({ request }) => {
    await networkLatency(400, 800);
    const body = (await request.json().catch(() => null)) as { code?: unknown } | null;
    const code = typeof body?.code === 'string' ? body.code : '';
    const sent = sendGiftCardOtp(code);
    if (!sent.ok) return fail(sent.status, sent.message);
    return ok(sent.result);
  }),

  // POST /api/v1/orders
  http.post('*/api/v1/orders', async ({ request }) => {
    await networkLatency(400, 700);
    const body = (await request.json()) as CreateOrderInput;

    if (body.paymentMethod !== 'CASH_ON_DELIVERY') {
      return fail('VALIDATION_ERROR', 'Ce mode de paiement sera disponible au lancement.');
    }

    const { cart, totals } = orderTotals(body);
    if (!cart.items || cart.items.length === 0) {
      return fail('VALIDATION_ERROR', 'Votre panier est vide.');
    }

    // Les montants sont recalculés : rien de ce que le navigateur a affiché n'est repris tel quel.
    const member = sessionMember(request);
    const merchandiseXof = totals.subtotalXof - totals.promoDiscountXof;
    const points = quotePoints(member, totals.totalXof, merchandiseXof, body.pointsToUse);
    if (!points.ok) {
      return fail('CONFLICT', `${points.message} Revalidez votre paiement.`);
    }
    const dueAfterPoints = totals.totalXof - points.quote.pointsDiscountXof;

    const gift = body.giftCardAuthorizationId
      ? checkAuthorization(body.giftCardAuthorizationId, dueAfterPoints, body.cartId)
      : null;
    if (gift && !gift.ok) {
      return fail('CONFLICT', gift.message);
    }

    const orderId = `order-${Date.now()}`;
    const orderNumber = `LO-2026-${Math.floor(100000 + Math.random() * 900000)}`;

    if (member && !debitOrderPoints(member, points.quote.pointsApplied, orderNumber)) {
      return fail('CONFLICT', 'Votre solde de points a changé : revalidez votre paiement.');
    }
    const giftCardAppliedXof = gift?.ok ? gift.applied : 0;
    if (gift?.ok) {
      debitGiftCard(gift.card, gift.auth.id, giftCardAppliedXof, orderNumber);
    }
    const pointsToEarn = member
      ? creditOrderPoints(
          member,
          Math.max(0, merchandiseXof - points.quote.pointsDiscountXof),
          orderNumber
        )
      : 0;

    const order: Order = {
      id: orderId,
      orderNumber,
      status: 'PENDING',
      totalXof: totals.totalXof,
      deliveryFeeXof: totals.deliveryFeeXof,
      paymentMethod: body.paymentMethod,
      createdAt: new Date().toISOString(),
      pointsUsed: points.quote.pointsApplied,
      pointsDiscountXof: points.quote.pointsDiscountXof,
      giftCardCode: gift?.ok ? gift.card.code : null,
      giftCardAppliedXof,
      amountToPayXof: dueAfterPoints - giftCardAppliedXof,
      pointsToEarn,
    };

    ordersStore[orderId] = order;

    return ok(order);
  }),

];
