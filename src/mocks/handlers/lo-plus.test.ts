import { setupServer } from "msw/node";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { DEMO_MEMBER_USER_ID, resetMembers } from "../loyalty-members";
import { createSession } from "../session-db";
import { giftCardHandlers } from "./giftcard";
import { loyaltyHandlers } from "./loyalty";

// Pas de latence simulée dans les tests.
vi.mock("../latency", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../latency")>()),
  networkLatency: async () => {},
}));

const server = setupServer(...loyaltyHandlers, ...giftCardHandlers);
const BASE = "http://localhost/api";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

let token = "";
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-09-22T10:00:00Z"));
  resetMembers();
  token = createSession(DEMO_MEMBER_USER_ID);
});

async function call(path: string, init: { method?: string; body?: unknown; auth?: boolean } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method: init.method ?? "GET",
    headers: {
      "content-type": "application/json",
      ...(init.auth === false ? {} : { authorization: `Bearer ${token}` }),
    },
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- réponses JSON lues librement dans les tests
  const json = (await response.json()) as { data?: any; error?: any };
  return { status: response.status, ...json };
}

describe("espace membre LO+", () => {
  it("refuse l'accès sans session", async () => {
    const r = await call("/v1/loyalty/me", { auth: false });
    expect(r.status).toBe(401);
    expect(r.error.code).toBe("UNAUTHORIZED");
  });

  it("sert le compte de démonstration avec solde, palier et alertes", async () => {
    const { data } = await call("/v1/loyalty/me");
    expect(data.tier.code).toBe("SILVER");
    expect(data.points).toBe(457);
    expect(data.pointsValueXof).toBe(45_700);
    expect(data.pendingPoints).toBe(30);
    // 55 points restants du premier achat + 5 points du badge, sous 30 jours.
    expect(data.expiringPoints).toBe(60);
    expect(data.progress).toMatchObject({
      nextTierName: "Gold",
      remainingXof: 550_000,
      percent: 45,
    });
  });

  it("garde un historique cohérent avec le solde", async () => {
    const { data } = await call("/v1/loyalty/me/movements");
    expect(data.movements[0].balanceAfter).toBe(457);
    const total = data.movements.reduce((s: number, m: { points: number }) => s + m.points, 0);
    expect(total).toBe(457);
  });

  it("émet un QR dynamique valable 5 minutes", async () => {
    const { data } = await call("/v1/loyalty/me/qr", { method: "POST", body: {} });
    expect(data.token).toMatch(/^LOPLUS1\./);
    expect(Date.parse(data.expiresAt) - Date.parse(data.issuedAt)).toBe(5 * 60_000);
  });

  it("échange des points contre un article et débite le solde", async () => {
    const r = await call("/v1/loyalty/me/conversions", {
      method: "POST",
      body: { rewardId: "CAT-003" },
    });
    expect(r.status).toBe(200);
    expect(r.data).toMatchObject({ pointsUsed: 30, valueXof: 3_000, newBalance: 427 });
  });

  it("exige le minimum pour un bon d'achat à valeur libre", async () => {
    const r = await call("/v1/loyalty/me/conversions", {
      method: "POST",
      body: { rewardId: "CAT-001", points: 20 },
    });
    expect(r.status).toBe(400);
    expect(r.error.fields.points).toMatch(/Minimum 50 points/);
  });

  it("refuse un échange au-delà du solde", async () => {
    const r = await call("/v1/loyalty/me/conversions", {
      method: "POST",
      body: { rewardId: "CAT-009" }, // 650 points
    });
    expect(r.status).toBe(409);
  });

  it("n'accorde le bonus de partage qu'une fois par réseau et par mois", async () => {
    const premier = await call("/v1/loyalty/me/shares", {
      method: "POST",
      body: { network: "Facebook" },
    });
    expect(premier.status).toBe(200);
    const second = await call("/v1/loyalty/me/shares", {
      method: "POST",
      body: { network: "Facebook" },
    });
    expect(second.status).toBe(409);
    const { data } = await call("/v1/loyalty/me");
    expect(data.points).toBe(462);
  });
});

describe("cartes cadeaux du client", () => {
  it("liste les cartes achetées et reçues", async () => {
    const { data } = await call("/v1/gift-cards/mine");
    const roles = Object.fromEntries(
      data.map((c: { code: string; role: string }) => [c.code, c.role]),
    );
    expect(roles["LO-GC-5208"]).toBe("BOUGHT");
    expect(roles["LO-GC-3316"]).toBe("RECEIVED");
  });

  it("suspend puis réactive une carte après contrôle d'identité", async () => {
    const suspendue = await call("/v1/gift-cards/mine/gc-005/suspension", {
      method: "POST",
      body: {},
    });
    expect(suspendue.data.status).toBe("SUSPENDED");

    const reactivee = await call("/v1/gift-cards/mine/gc-005/reactivation", {
      method: "POST",
      body: { fullName: "awa  diop", phoneLast4: "4567" },
    });
    expect(reactivee.status).toBe(200);
    expect(reactivee.data.status).toBe("ACTIVE");
  });

  it("gèle la carte après trois contrôles d'identité échoués", async () => {
    await call("/v1/gift-cards/mine/gc-006/suspension", { method: "POST", body: {} });
    const essai = () =>
      call("/v1/gift-cards/mine/gc-006/reactivation", {
        method: "POST",
        body: { fullName: "Inconnu Total", phoneLast4: "0000" },
      });
    expect((await essai()).status).toBe(400);
    expect((await essai()).status).toBe(400);
    const troisieme = await essai();
    expect(troisieme.status).toBe(403);

    const { data } = await call("/v1/gift-cards/mine");
    expect(data.find((c: { id: string }) => c.id === "gc-006").status).toBe("FROZEN");
  });

  it("ne montre pas la carte d'un autre client", async () => {
    const r = await call("/v1/gift-cards/mine/gc-002/suspension", { method: "POST", body: {} });
    expect(r.status).toBe(404);
  });

  it("exige l'identité de l'acheteur et applique les frais de livraison", async () => {
    const base = {
      amountXof: 25_000,
      format: "PHYSICAL",
      deliveryChannel: "HOME",
      beneficiaryName: "Mariama Diop",
      sendDate: "2026-10-01",
      message: "",
    };
    const sansIdentite = await call("/v1/gift-cards", { method: "POST", body: base });
    expect(sansIdentite.status).toBe(400);
    expect(Object.keys(sansIdentite.error.fields)).toEqual(
      expect.arrayContaining(["buyerName", "buyerPhone"]),
    );

    const ok = await call("/v1/gift-cards", {
      method: "POST",
      body: { ...base, buyerName: "Awa Diop", buyerPhone: "77 123 45 67" },
    });
    expect(ok.data).toMatchObject({ deliveryFeeXof: 2_500, totalXof: 27_500, status: "PENDING" });
  });

  it("refuse un montant qui n'est pas un multiple de 1 000 FCFA", async () => {
    const r = await call("/v1/gift-cards", {
      method: "POST",
      body: {
        amountXof: 25_500,
        format: "DIGITAL",
        deliveryChannel: "EMAIL",
        beneficiaryName: "Mariama Diop",
        buyerName: "Awa Diop",
        buyerPhone: "77 123 45 67",
        sendDate: "2026-10-01",
        message: "",
      },
    });
    expect(r.error.fields.amountXof).toMatch(/multiple de 1\s000/);
  });
});
