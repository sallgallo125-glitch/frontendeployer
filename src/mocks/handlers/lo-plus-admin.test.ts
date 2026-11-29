import { setupServer } from "msw/node";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { loyaltyRules } from "../fixtures/loyalty";
import { giftCardById, resetGiftCards } from "../giftcard-store";
import { resetBackOffice } from "../lo-plus-admin/store";
import { loPlusConfig, resetConfig } from "../lo-plus-config";
import { DEMO_MEMBER_USER_ID, resetMembers } from "../loyalty-members";
import { createSession } from "../session-db";
import { giftCardHandlers } from "./giftcard";
import { loPlusAdminHandlers } from "./lo-plus-admin";
import { loyaltyHandlers } from "./loyalty";

vi.mock("../latency", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../latency")>()),
  networkLatency: async () => {},
}));

const server = setupServer(...loPlusAdminHandlers, ...giftCardHandlers, ...loyaltyHandlers);
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

let token = "";
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-09-22T10:00:00Z"));
  resetMembers();
  resetGiftCards();
  resetBackOffice();
  resetConfig();
  // Le compte de démonstration porte le rôle ADMIN (session-db).
  token = createSession(DEMO_MEMBER_USER_ID);
});

async function call(path: string, init: { method?: string; body?: unknown } = {}) {
  const response = await fetch(`http://localhost/api/v1/admin/lo-plus${path}`, {
    method: init.method ?? "GET",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- réponses JSON lues librement dans les tests
  const json = (await response.json()) as { data?: any; error?: any };
  return { status: response.status, ...json };
}

const actAs = (staffId: string) => call("/me", { method: "PUT", body: { staffId } });

describe("profils et droits (cahier §3)", () => {
  it("agit par défaut en Direction générale", async () => {
    const { data } = await call("/me");
    expect(data.current.role).toBe("Direction générale");
    expect(data.rights).toContain("litige_decide");
  });

  it("refuse une action hors des droits du profil, côté serveur", async () => {
    await actAs("U5"); // Comptable
    const r = await call("/clients/cus-002/adjustments", {
      method: "POST",
      body: { points: 10, motif: "Geste commercial après retard" },
    });
    expect(r.status).toBe(403);
    expect(r.error.message).toMatch(/Comptable/);
  });

  it("masque les données nominatives à l'administrateur système", async () => {
    await actAs("U6");
    const { data } = await call("/clients");
    expect(data.masked).toBe(true);
    expect(data.rows.every((row: { points: number | null }) => row.points === null)).toBe(true);
    expect(data.rows[0].name).toMatch(/^[A-Z]\. \*\*\*$/);
  });
});

describe("ajustements de points : quatre yeux (cahier §5.6)", () => {
  it("applique tout de suite un ajustement sous le seuil", async () => {
    const r = await call("/clients/cus-002/adjustments", {
      method: "POST",
      body: { points: 100, motif: "Geste commercial après retard" },
    });
    expect(r.data.applied).toBe(true);
    expect(r.data.client.points).toBe(880);
  });

  it("met en attente au-delà du seuil et refuse la validation par le demandeur", async () => {
    await actAs("U2");
    const demande = await call("/clients/cus-002/adjustments", {
      method: "POST",
      body: { points: 900, motif: "Rattrapage d'un achat oublié en caisse" },
    });
    expect(demande.data.applied).toBe(false);
    const aj = demande.data.client.adjustments.find(
      (a: { status: string; points: number }) => a.status === "attente" && a.points === 900,
    );

    const moi = await call(`/adjustments/${aj.id}/decision`, {
      method: "POST",
      body: { approve: true },
    });
    expect(moi.status).toBe(403);
    expect(moi.error.message).toMatch(/Quatre yeux/);

    await actAs("U1");
    const autre = await call(`/adjustments/${aj.id}/decision`, {
      method: "POST",
      body: { approve: true },
    });
    expect(autre.status).toBe(200);
    const { data } = await call("/clients/cus-002");
    expect(data.points).toBe(780 + 900);
  });

  it("transforme un retrait supérieur au solde en dette", async () => {
    await call("/clients/cus-002/adjustments", {
      method: "POST",
      body: { points: -800, motif: "Annulation d'un achat remboursé" },
    });
    await actAs("U2");
    const pending = (await call("/clients/cus-002")).data.adjustments.find(
      (a: { status: string }) => a.status === "attente",
    );
    await call(`/adjustments/${pending.id}/decision`, { method: "POST", body: { approve: true } });
    const { data } = await call("/clients/cus-002");
    expect(data.debtPoints).toBe(20);
  });
});

describe("cartes de fidélité : blocages (cahier §5.7)", () => {
  it("lève un blocage pour doute seulement avec le droit de trancher", async () => {
    await actAs("U3"); // caissier : pas de droit « block »
    expect(
      (await call("/clients/cus-004/unblock", { method: "POST", body: { motif: "Vérifié" } }))
        .status,
    ).toBe(403);
    await actAs("U1");
    const ok = await call("/clients/cus-004/unblock", {
      method: "POST",
      body: { motif: "Client joint par téléphone, achats confirmés" },
    });
    expect(ok.data.block).toBeNull();
  });

  it("permet au caissier un blocage temporaire, pas un blocage définitif", async () => {
    await actAs("U3");
    const vol = await call("/clients/cus-002/block", {
      method: "POST",
      body: { type: "vol", motif: "Carte volée au marché" },
    });
    expect(vol.status).toBe(403);
    const doute = await call("/clients/cus-002/block", {
      method: "POST",
      body: { type: "doute", motif: "Usage suspect en caisse" },
    });
    expect(doute.data.block.type).toBe("doute");
  });

  it("vérifie l'identité avant de lever un blocage à la demande du client", async () => {
    await call("/clients/cus-002/block", {
      method: "POST",
      body: { type: "demande_client", motif: "Le client part en voyage" },
    });
    const faux = await call("/clients/cus-002/unblock", {
      method: "POST",
      body: { fullName: "Mamadou Fall", phoneLast4: "0000", birthDate: "1985-11-02" },
    });
    expect(faux.status).toBe(400);
    const vrai = await call("/clients/cus-002/unblock", {
      method: "POST",
      body: { fullName: "mamadou fall", phoneLast4: "7109", birthDate: "1985-11-02" },
    });
    expect(vrai.data.block).toBeNull();
  });

  it("ne réactive jamais une carte volée mais la remplace en gardant le solde", async () => {
    await call("/clients/cus-002/block", {
      method: "POST",
      body: { type: "vol", motif: "Portefeuille volé" },
    });
    expect((await call("/clients/cus-002/unblock", { method: "POST", body: {} })).status).toBe(409);
    const before = (await call("/clients/cus-002")).data;
    const after = (
      await call("/clients/cus-002/migrate", {
        method: "POST",
        body: { motif: "Remplacement après vol" },
      })
    ).data;
    expect(after.cardNumber).not.toBe(before.cardNumber);
    expect(after.points).toBe(before.points);
    expect(after.oldCards[0].number).toBe(before.cardNumber);
  });
});

describe("cartes cadeaux : sécurité (cahier §5.10)", () => {
  it("réémet le solde d'une carte volée après contrôle de l'acheteur", async () => {
    const r = await call("/gift-cards/gc-008/reissue", {
      method: "POST",
      body: { fullName: "Moussa Diallo", phoneLast4: "4403" },
    });
    expect(r.status).toBe(200);
    expect(r.data.balanceXof).toBe(0);
    const replacement = giftCardById(r.data.transfer.toId);
    expect(replacement?.remainingBalanceXof).toBe(320000);
    expect(replacement?.validUntil).toBe("2027-04-10");
  });

  it("gèle la carte après trop de contrôles échoués au comptoir", async () => {
    for (let i = 0; i < 2; i++)
      expect(
        (
          await call("/gift-cards/gc-007/reactivate", {
            method: "POST",
            body: { fullName: "X", phoneLast4: "0000" },
          })
        ).status,
      ).toBe(400);
    const last = await call("/gift-cards/gc-007/reactivate", {
      method: "POST",
      body: { fullName: "X", phoneLast4: "0000" },
    });
    expect(last.status).toBe(403);
    expect(giftCardById("gc-007")?.status).toBe("FROZEN");
  });

  it("interdit de dégeler une carte tant que son litige est ouvert", async () => {
    const r = await call("/gift-cards/gc-002/unfreeze", {
      method: "POST",
      body: { motif: "Vérification faite en boutique" },
    });
    expect(r.status).toBe(409);
  });
});

describe("litiges : décision à quatre yeux (cahier §5.10.4)", () => {
  it("refuse que l'ouvreur tranche son propre litige", async () => {
    await actAs("U2");
    const opened = await call("/disputes", {
      method: "POST",
      body: {
        giftCardId: "gc-006",
        usageId: "us-002",
        motif: "montant",
        detail: "Le montant débité ne correspond pas au ticket",
        declarantName: "Awa Diop",
        declarantPhone: "77 123 45 67",
        channel: "boutique",
      },
    });
    expect(opened.status).toBe(200);
    expect(giftCardById("gc-006")?.status).toBe("FROZEN");
    const self = await call(`/disputes/${opened.data.id}/decision`, {
      method: "POST",
      body: { decision: "fonde", text: "Ticket de caisse vérifié", block: false },
    });
    expect(self.status).toBe(403);
  });

  it("recrédite la carte et la dégèle quand le litige est fondé", async () => {
    const r = await call("/disputes/LIT-2026-0001/decision", {
      method: "POST",
      body: {
        decision: "fonde",
        text: "Vidéo : le bénéficiaire n'était pas en boutique",
        block: false,
      },
    });
    expect(r.status).toBe(200);
    const card = giftCardById("gc-002");
    expect(card?.remainingBalanceXof).toBe(12500 + 25000);
    expect(card?.status).toBe("ACTIVE");
  });
});

describe("configuration (cahier §5.1)", () => {
  it("signale les incohérences sans rien enregistrer", async () => {
    const r = await call("/config/preview", {
      method: "POST",
      body: { values: { cadeauMin: 2000000 } },
    });
    expect(r.data.errors.cadeauMin).toMatch(/inférieur au montant maximum/);
    expect(loPlusConfig.cadeauMin).toBe(5000);
  });

  it("exige une confirmation explicite pour désactiver la sécurité des cartes", async () => {
    const sans = await call("/config", {
      method: "PUT",
      body: { values: { cadeauSecurite: false } },
    });
    expect(sans.status).toBe(400);
    const avec = await call("/config", {
      method: "PUT",
      body: { values: { cadeauSecurite: false }, confirmSecurityOff: true },
    });
    expect(avec.data.applied).toBe(1);
    expect(loPlusConfig.cadeauSecurite).toBe(false);
  });

  it("répercute la valeur du point sur les routes publiques", async () => {
    await call("/config", { method: "PUT", body: { values: { valeurPoint: 150 } } });
    expect(loyaltyRules.pointValueXof).toBe(150);
  });

  it("refuse la configuration à un profil sans ce droit", async () => {
    await actAs("U3");
    const r = await call("/config", { method: "PUT", body: { values: { valeurPoint: 150 } } });
    expect(r.status).toBe(403);
  });
});

describe("journal d'audit chaîné cryptographique (CDC §4, §5.16)", () => {
  it("retourne les entrées scellées et vérifie l'intégrité de la chaîne", async () => {
    const r = await call("/audit");
    expect(r.status).toBe(200);
    expect(r.data.entries.length).toBeGreaterThan(0);
    expect(r.data.chainIntegrity.valid).toBe(true);
  });

  it("détecte une falsification de bloc dans la chaîne", async () => {
    const tamper = await call("/audit/tamper", { method: "POST", body: {} });
    expect(tamper.status).toBe(200);
    expect(tamper.data.success).toBe(true);

    const verify = await call("/audit/verify", { method: "POST" });
    expect(verify.status).toBe(200);
    expect(verify.data.valid).toBe(false);
    expect(verify.data.invalidEntryId).toBe(tamper.data.tamperedId);
  });
});

describe("paiements en ligne Wave/OM et rapprochement (CDC §4)", () => {
  it("liste les paiements en ligne avec KPIs", async () => {
    const r = await call("/paiements");
    expect(r.status).toBe(200);
    expect(r.data.payments.length).toBeGreaterThan(0);
    expect(r.data.kpis.totalVolumeXof).toBeGreaterThan(0);
  });

  it("reçoit et traite un paiement simulé par webhook", async () => {
    const r = await call("/paiements/webhook", {
      method: "POST",
      body: {
        provider: "WAVE",
        customerName: "Testeur Webhook",
        customerPhone: "+221 77 111 22 33",
        orderRef: "CMD-2026-9999",
        amountXof: 120000,
      },
    });
    expect(r.status).toBe(200);
    expect(r.data.payment.provider).toBe("WAVE");
    expect(r.data.payment.status).toBe("RAPPROCHE");
  });

  it("rapproche manuellement un paiement orphelin avec une commande", async () => {
    const r = await call("/paiements/rapprocher", {
      method: "POST",
      body: { paymentId: "PAY-2026-0888", orderRef: "CMD-2026-1033" },
    });
    expect(r.status).toBe(200);
    expect(r.data.success).toBe(true);
  });
});

describe("livraisons à confirmer et code SMS OTP (CDC §4, Annexe B)", () => {
  it("liste les livraisons en attente de code", async () => {
    const r = await call("/livraisons");
    expect(r.status).toBe(200);
    expect(r.data.deliveries.length).toBeGreaterThan(0);
  });

  it("refuse un code SMS OTP incorrect", async () => {
    const r = await call("/livraisons/confirmer", {
      method: "POST",
      body: { deliveryId: "LIV-2026-0301", otp: "0000" },
    });
    expect(r.status).toBe(400);
  });

  it("valide la remise avec le bon code OTP et active le crédit différé", async () => {
    const r = await call("/livraisons/confirmer", {
      method: "POST",
      body: { deliveryId: "LIV-2026-0301", otp: "4921" },
    });
    expect(r.status).toBe(200);
    expect(r.data.success).toBe(true);
    expect(r.data.delivery.status).toBe("LIVRE");
  });
});

describe("caisse et encaissement POS (CDC §4)", () => {
  it("enregistre un encaissement et consigne l'audit", async () => {
    const r = await call("/caisse/encaisser", {
      method: "POST",
      body: { totalXof: 450000, points: 90, clientName: "Client Test" },
    });
    expect(r.status).toBe(200);
    expect(r.data.success).toBe(true);
    expect(r.data.invoiceRef).toMatch(/^FAC-2026-/);
  });
});

