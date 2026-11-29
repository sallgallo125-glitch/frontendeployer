import { describe, expect, it } from "vitest";

import { lireConfigPaiement } from "./config-paiement";

const SECRET = "x".repeat(32);
const BASE = { SITE_URL_PUBLIQUE: "http://127.0.0.1:4173/", PAIEMENT_DEMO_SECRET: SECRET };

describe("configuration du paiement : échec fermé", () => {
  it("désactivé sans moyen configuré, en signalant l'ancienne variable", () => {
    expect(lireConfigPaiement({})).toMatchObject({ actif: false });
    expect(lireConfigPaiement({ ...BASE, PAIEMENT_PRESTATAIRE: "demo" })).toEqual({
      actif: false,
      raison: "PAIEMENT_MOYENS absent (il remplace PAIEMENT_PRESTATAIRE)",
    });
  });

  it("désactivé sans URL publique du site", () => {
    expect(
      lireConfigPaiement({ PAIEMENT_MOYENS: "WAVE:demo", PAIEMENT_DEMO_SECRET: SECRET }).actif,
    ).toBe(false);
  });

  it("désactivé si aucun moyen n'a de prestataire complet", () => {
    const config = lireConfigPaiement({
      ...BASE,
      PAIEMENT_MOYENS: "WAVE:demo",
      PAIEMENT_DEMO_SECRET: "trop-court",
    });
    expect(config.actif).toBe(false);
    expect(config).toHaveProperty("raison", expect.stringContaining("PAIEMENT_DEMO_SECRET"));
  });

  it("actif : chaque moyen routé vers son prestataire, dans l'ordre configuré", () => {
    expect(
      lireConfigPaiement({ ...BASE, PAIEMENT_MOYENS: " ORANGE_MONEY:demo , WAVE:demo " }),
    ).toEqual({
      actif: true,
      urlSite: "http://127.0.0.1:4173",
      routage: [
        { moyen: "ORANGE_MONEY", prestataire: "demo" },
        { moyen: "WAVE", prestataire: "demo" },
      ],
      prestataires: { demo: { secret: SECRET } },
      ecartes: [],
    });
  });

  it("une entrée inconnue, mal formée ou en double est écartée, les autres restent", () => {
    const config = lireConfigPaiement({
      ...BASE,
      PAIEMENT_MOYENS: "WAVE:demo,PAYPAL:demo,ORANGE_MONEY:paypal,FREE_MONEY,WAVE:demo",
    });
    expect(config).toMatchObject({
      actif: true,
      routage: [{ moyen: "WAVE", prestataire: "demo" }],
    });
    expect(config.actif && config.ecartes).toHaveLength(4);
  });
});

describe("configuration du prestataire Wave", () => {
  const WAVE = {
    SITE_URL_PUBLIQUE: "https://lo-dev.devtunnels.ms",
    WAVE_CLE_API: "wave_sn_prod_cle",
    WAVE_SECRET_WEBHOOK: "wave_sn_WHS_secret",
  };

  it("complète : clé API et secret de webhook (signature des requêtes facultative)", () => {
    expect(
      lireConfigPaiement({ ...WAVE, PAIEMENT_MOYENS: "WAVE:wave", WAVE_SECRET_SIGNATURE_API: "" }),
    ).toMatchObject({
      actif: true,
      urlSite: "https://lo-dev.devtunnels.ms",
      routage: [{ moyen: "WAVE", prestataire: "wave" }],
      prestataires: {
        wave: {
          cleApi: "wave_sn_prod_cle",
          secretWebhook: "wave_sn_WHS_secret",
          secretSignatureApi: null,
        },
      },
    });
    const signee = lireConfigPaiement({
      ...WAVE,
      PAIEMENT_MOYENS: "WAVE:wave",
      WAVE_SECRET_SIGNATURE_API: "wave_sn_AKS_secret",
    });
    expect(signee.actif && signee.prestataires.wave?.secretSignatureApi).toBe("wave_sn_AKS_secret");
  });

  it("site en http ou clé absente : Wave écarté, les autres moyens restent", () => {
    const config = lireConfigPaiement({
      ...WAVE,
      SITE_URL_PUBLIQUE: "http://localhost:8080",
      PAIEMENT_DEMO_SECRET: SECRET,
      PAIEMENT_MOYENS: "WAVE:wave,ORANGE_MONEY:demo",
    });
    expect(config).toMatchObject({
      actif: true,
      routage: [{ moyen: "ORANGE_MONEY", prestataire: "demo" }],
    });
    expect(config.actif && config.ecartes.join()).toContain("https");
    expect(
      lireConfigPaiement({ ...WAVE, WAVE_CLE_API: "", PAIEMENT_MOYENS: "WAVE:wave" }).actif,
    ).toBe(false);
  });
});

describe("configuration du prestataire Orange Money", () => {
  const ORANGE = {
    SITE_URL_PUBLIQUE: "https://lo-dev.devtunnels.ms",
    PAIEMENT_MOYENS: "ORANGE_MONEY:orange_money",
    OM_CLIENT_ID: "client-id",
    OM_CLIENT_SECRET: "client-secret",
    OM_CODE_MARCHAND: "047583",
    OM_ENVIRONNEMENT: "sandbox",
    OM_SECRET_WEBHOOK: SECRET,
  };

  it("complète, en bac à sable : nom du commerce par défaut", () => {
    expect(lireConfigPaiement(ORANGE)).toMatchObject({
      actif: true,
      routage: [{ moyen: "ORANGE_MONEY", prestataire: "orange_money" }],
      prestataires: {
        orange_money: {
          clientId: "client-id",
          clientSecret: "client-secret",
          codeMarchand: "047583",
          nomSite: "LO Multimedia",
          environnement: "sandbox",
          secretWebhook: SECRET,
        },
      },
    });
  });

  it.each([
    ["production (ni statut ni remboursement par API)", { OM_ENVIRONNEMENT: "production" }],
    ["code marchand non numérique", { OM_CODE_MARCHAND: "LO-123" }],
    ["secret de webhook trop court", { OM_SECRET_WEBHOOK: "court" }],
    ["identifiants absents", { OM_CLIENT_SECRET: "" }],
  ])("%s : Orange Money écarté", (_cas, ecart) => {
    expect(lireConfigPaiement({ ...ORANGE, ...ecart }).actif).toBe(false);
  });
});
