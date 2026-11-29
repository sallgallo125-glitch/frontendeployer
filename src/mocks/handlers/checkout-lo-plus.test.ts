import { setupServer } from "msw/node";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { resetCheckoutPayments } from "../checkout-payments";
import { addItemToCart } from "../db";
import { giftCardById, resetGiftCards } from "../giftcard-store";
import { resetBackOffice } from "../lo-plus-admin/store";
import { loPlusConfig } from "../lo-plus-config";
import { resetConfig } from "../lo-plus-config";
import { DEMO_MEMBER_USER_ID, resetMembers } from "../loyalty-members";
import { createSession } from "../session-db";
import { checkoutHandlers } from "./checkout";
import { giftCardHandlers } from "./giftcard";
import { loyaltyHandlers } from "./loyalty";

vi.mock("../latency", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../latency")>()),
  networkLatency: async () => {},
}));

const server = setupServer(...checkoutHandlers, ...loyaltyHandlers, ...giftCardHandlers);
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

let token: string | null = null;
let cartId = "";
let cartCounter = 0;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-09-22T10:00:00Z"));
  resetMembers();
  resetGiftCards();
  resetBackOffice();
  resetConfig();
  resetCheckoutPayments();
  token = createSession(DEMO_MEMBER_USER_ID); // Awa Diop : 457 pts, palier Silver
  cartId = `cart-test-${++cartCounter}`;
  addItemToCart(cartId, { productId: "prod-iphone-15-pro", quantity: 1 }); // 980 000 F
});

async function post(path: string, body: Record<string, unknown>) {
  const response = await fetch(`http://localhost/api/v1${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- réponses JSON lues librement dans les tests
  const json = (await response.json()) as { data?: any; error?: any };
  return { status: response.status, ...json };
}

const base = () => ({
  cartId,
  deliveryMethodCode: "STANDARD",
  zoneId: "dakar-centre",
  address: {
    firstName: "Awa",
    lastName: "Diop",
    phone: "771234567",
    line1: "Rue 10",
    city: "Dakar",
  },
  promoCode: "",
});
const validate = (extra: Record<string, unknown> = {}) =>
  post("/checkout/validate", { ...base(), ...extra });
const order = (extra: Record<string, unknown> = {}) =>
  post("/orders", { ...base(), paymentMethod: "CASH_ON_DELIVERY", ...extra });

describe("paiement en points LO+ (cahier §5.4)", () => {
  it("donne les bornes calculées par le serveur", async () => {
    const { data } = await validate();
    expect(data.totalXof).toBe(980000);
    expect(data.loyalty).toMatchObject({
      eligible: true,
      balance: 457,
      minPoints: 10,
      maxPoints: 457,
      pointsApplied: 0,
    });
    expect(data.amountToPayXof).toBe(980000);
  });

  it("déduit les points et ne donne pas de points sur la part payée en points", async () => {
    const { data } = await validate({ pointsToUse: 100 });
    expect(data.loyalty.pointsDiscountXof).toBe(10000);
    expect(data.amountToPayXof).toBe(970000);
    // 970 000 F éligibles → 97 points de base × 1,2 (Silver)
    expect(data.loyalty.pointsToEarn).toBe(116);
  });

  it("refuse moins que le minimum ou plus que le solde", async () => {
    expect((await validate({ pointsToUse: 5 })).error.message).toMatch(/Minimum 10 points/);
    expect((await validate({ pointsToUse: 500 })).status).toBe(400);
  });

  it("réserve le paiement en points aux clients connectés", async () => {
    token = null;
    const { data } = await validate();
    expect(data.loyalty.eligible).toBe(false);
    expect((await validate({ pointsToUse: 50 })).status).toBe(400);
  });

  it("débite les points à la commande et met les points gagnés en attente", async () => {
    const r = await order({ pointsToUse: 100 });
    expect(r.data).toMatchObject({ pointsUsed: 100, amountToPayXof: 970000, pointsToEarn: 116 });
    const me = await fetch("http://localhost/api/v1/loyalty/me", {
      headers: { authorization: `Bearer ${token}` },
    }).then((res) => res.json() as Promise<{ data: { points: number; pendingPoints: number } }>);
    expect(me.data.points).toBe(357);
    expect(me.data.pendingPoints).toBe(30 + 116);
  });
});

describe("paiement par carte cadeau (cahier §5.10.2)", () => {
  // LO-GC-3316 : offerte à Awa par Ibrahima Sarr, solde 37 500 F.
  const code = "lo-gc-3316";
  const identity = { fullName: "awa diop", phoneLast4: "4567" };

  async function otpCode() {
    const sent = await post("/checkout/gift-card-otp", { code });
    expect(sent.data.destination).toBe("+221 77 ** ** 67");
    return /code de confirmation (\d{6})/.exec(sent.data.demoMessage)?.[1] ?? "";
  }

  it("exige le contrôle du porteur et un code SMS pour une carte offerte", async () => {
    const first = await validate({ giftCard: { code } });
    expect(first.data.giftCard).toMatchObject({
      status: "IDENTITY_REQUIRED",
      otpRequired: true,
      payableXof: 37500,
      appliedXof: 0,
    });
    expect(first.data.giftCard.reasons[0]).toMatch(/autre personne/);
    expect(first.data.amountToPayXof).toBe(980000);

    const noOtp = await validate({ giftCard: { code, ...identity } });
    expect(noOtp.data.giftCard.status).toBe("OTP_REQUIRED");

    const otp = await otpCode();
    const ok = await validate({ giftCard: { code, ...identity, otp } });
    expect(ok.data.giftCard.status).toBe("AUTHORIZED");
    expect(ok.data.giftCardAppliedXof).toBe(37500);
    expect(ok.data.amountToPayXof).toBe(980000 - 37500);

    // Revalidation (points ajoutés) : l'autorisation suffit, sans nouveau contrôle.
    const again = await validate({
      pointsToUse: 50,
      giftCard: { code, authorizationId: ok.data.giftCard.authorizationId },
    });
    expect(again.data.giftCard.status).toBe("AUTHORIZED");
    expect(again.data.amountToPayXof).toBe(980000 - 5000 - 37500);
  });

  it("débite la carte à la commande et enregistre l'utilisation", async () => {
    const otp = await otpCode();
    const ok = await validate({ giftCard: { code, ...identity, otp } });
    const r = await order({ giftCardAuthorizationId: ok.data.giftCard.authorizationId });
    expect(r.data).toMatchObject({ giftCardCode: "LO-GC-3316", giftCardAppliedXof: 37500 });
    const card = giftCardById("gc-006");
    expect(card?.remainingBalanceXof).toBe(0);
    expect(card?.status).toBe("USED");
    expect(card?.usages?.at(-1)).toMatchObject({ amountXof: 37500, channel: "Site web" });

    // L'autorisation ne sert qu'une fois.
    const replay = await order({ giftCardAuthorizationId: ok.data.giftCard.authorizationId });
    expect(replay.status).toBe(409);
  });

  it("gèle la carte après trois contrôles échoués", async () => {
    for (const left of [2, 1]) {
      const r = await validate({ giftCard: { code, fullName: "Moussa Ba", phoneLast4: "0000" } });
      expect(r.data.giftCard.attemptsLeft).toBe(left);
    }
    const last = await validate({ giftCard: { code, fullName: "Moussa Ba", phoneLast4: "0000" } });
    expect(last.data.giftCard.status).toBe("REJECTED");
    expect(giftCardById("gc-006")?.status).toBe("FROZEN");
  });

  it("compte un code SMS erroné comme un échec", async () => {
    await otpCode();
    const r = await validate({ giftCard: { code, ...identity, otp: "000000" } });
    expect(r.data.giftCard.status).toBe("OTP_REQUIRED");
    expect(r.data.giftCard.attemptsLeft).toBe(2);
  });

  it("refuse une carte suspendue, gelée ou inconnue", async () => {
    expect((await validate({ giftCard: { code: "LO-GC-7734" } })).data.giftCard.message).toMatch(
      /gelée/,
    );
    expect((await validate({ giftCard: { code: "LO-GC-0000" } })).data.giftCard.status).toBe(
      "REJECTED",
    );
  });

  it("refuse une autorisation inconnue à la commande", async () => {
    const r = await order({ giftCardAuthorizationId: "aut-inconnue" });
    expect(r.status).toBe(409);
  });
});

const lire = (path: string) =>
  fetch(`http://localhost/api/v1${path}`).then(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- réponses JSON lues librement dans les tests
    (res) => res.json() as Promise<{ data: any }>,
  );

describe("règles publiques affichées sur les pages LO+", () => {
  it("publie les événements multiplicateurs et les bornes du paiement en points", async () => {
    const r = await lire("/loyalty/program");
    expect(r.data.pointsPayment).toEqual({
      minPoints: 10,
      maxPercent: 100,
      pointValueXof: 100,
      combineRule: "max",
    });
    const anniversaire = r.data.events.find((e: { code: string }) => e.code === "ANNIV_JOUR");
    expect(anniversaire.multiplier).toBe(5);
    expect(r.data.tiers.at(-1)).toMatchObject({ code: "PLATINUM", multiplier: 2 });
  });

  it("publie les bornes et le contrôle du porteur des cartes cadeaux", async () => {
    const r = await lire("/gift-cards/config");
    expect(r.data).toMatchObject({
      minXof: 5000,
      maxXof: 1000000,
      stepXof: 1000,
      validityMonths: 12,
      homeDeliveryFeeXof: 2500,
    });
    expect(r.data.security).toMatchObject({
      enabled: true,
      otpThresholdXof: 100000,
      maxAttempts: 3,
    });
  });

  it("suit la configuration du back-office quand elle change", async () => {
    loPlusConfig.valeurPoint = 150;
    loPlusConfig.cadeauOtpSeuil = 50000;
    const programme = await lire("/loyalty/program");
    const config = await lire("/gift-cards/config");
    expect(programme.data.pointsPayment.pointValueXof).toBe(150);
    expect(config.data.security.otpThresholdXof).toBe(50000);
  });
});
