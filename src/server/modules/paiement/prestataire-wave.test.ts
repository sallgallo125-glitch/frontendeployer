import { describe, expect, it, vi } from "vitest";

import type { EvenementTransaction } from "./prestataire";
import { creerPrestataireWave } from "./prestataire-wave";
import { FORMAT_WAVE, signatureValide, signer } from "./signature";

const CLE_API = "wave_sn_prod_cle-de-test";
const SECRET_WEBHOOK = "wave_sn_WHS_secret-de-webhook-de-test";
const SECRET_API = "wave_sn_AKS_secret-de-signature-api";
const MAINTENANT = Date.parse("2026-10-06T10:00:00.000Z");
const T = Math.floor(MAINTENANT / 1000);

const DEMANDE = {
  referenceCommande: "DEV-LMP-2026-000010",
  moyen: "WAVE" as const,
  montant: 140_500,
  devise: "XOF" as const,
  expireA: "2026-10-06T10:30:00.000Z",
  urlSucces: "https://site.test/commande/DEV-LMP-2026-000010/paiement?retour=succes",
  urlErreur: "https://site.test/commande/DEV-LMP-2026-000010/paiement?retour=erreur",
  urlWebhook: "https://site.test/api/v1/payments/webhook/wave",
};

const URL_WEBHOOK = new URL(DEMANDE.urlWebhook);

/** Session telle que Wave la renvoie (docs.wave.com/checkout). */
const SESSION = {
  id: "cos-18qq25rgr100a",
  amount: "140500",
  checkout_status: "complete",
  client_reference: "DEV-LMP-2026-000010",
  currency: "XOF",
  payment_status: "succeeded",
  transaction_id: "TCN4Y4ZC3FM",
  wave_launch_url: "https://pay.wave.com/c/cos-18qq25rgr100a",
  when_completed: "2026-10-06T10:05:32Z",
  when_expires: "2026-10-06T10:30:00Z",
};

const EVENEMENT: EvenementTransaction = {
  type: "PAIEMENT_REUSSI",
  referenceTransaction: "TCN4Y4ZC3FM",
  idSession: "cos-18qq25rgr100a",
  referenceCommande: "DEV-LMP-2026-000010",
  montant: 140_500,
  moyen: "WAVE",
  payeLe: "2026-10-06T10:05:32Z",
};

const json = (statut: number, corps: unknown) =>
  new Response(corps === null ? null : JSON.stringify(corps), {
    status: statut,
    headers: { "Content-Type": "application/json" },
  });

function preparer(
  repondre: (url: string, init: RequestInit) => Response | Promise<Response> = () =>
    json(200, SESSION),
  options: { secretSignatureApi?: string } = {},
) {
  const appels: { url: string; init: RequestInit }[] = [];
  const envoyer = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    appels.push({ url: String(url), init: init ?? {} });
    return repondre(String(url), init ?? {});
  }) as unknown as typeof fetch;
  const wave = creerPrestataireWave({
    cleApi: CLE_API,
    secretWebhook: SECRET_WEBHOOK,
    secretSignatureApi: options.secretSignatureApi ?? null,
    envoyer,
    maintenant: () => MAINTENANT,
  });
  return { appels, wave };
}

const webhook = async (corps: unknown, horodatage = T) => {
  const brut = JSON.stringify(corps);
  return {
    brut,
    entetes: new Headers({
      "Wave-Signature": await signer(SECRET_WEBHOOK, brut, horodatage, FORMAT_WAVE),
    }),
  };
};

describe("Wave : ouverture de la session", () => {
  it("montant en chaîne sans décimales, référence de commande, page wave_launch_url", async () => {
    const { appels, wave } = preparer();
    expect(await wave.creerSession(DEMANDE)).toEqual({
      idSession: "cos-18qq25rgr100a",
      urlPaiement: "https://pay.wave.com/c/cos-18qq25rgr100a",
    });
    const [appel] = appels;
    expect(appel?.url).toBe("https://api.wave.com/v1/checkout/sessions");
    expect(appel?.init.method).toBe("POST");
    expect(new Headers(appel?.init.headers).get("Authorization")).toBe(`Bearer ${CLE_API}`);
    expect(JSON.parse(String(appel?.init.body))).toEqual({
      amount: "140500",
      currency: "XOF",
      success_url: DEMANDE.urlSucces,
      error_url: DEMANDE.urlErreur,
      client_reference: DEMANDE.referenceCommande,
    });
  });

  it("clé API à signature obligatoire : requête signée (format Wave)", async () => {
    const { appels, wave } = preparer(undefined, { secretSignatureApi: SECRET_API });
    await wave.creerSession(DEMANDE);
    const init = appels[0]?.init;
    const entete = new Headers(init?.headers).get("Wave-Signature");
    expect(await signatureValide(SECRET_API, String(init?.body), entete, T, FORMAT_WAVE)).toBe(
      true,
    );
  });

  it("montant non entier : refusé avant tout appel (XOF sans décimales)", async () => {
    const { appels, wave } = preparer();
    await expect(wave.creerSession({ ...DEMANDE, montant: 100.5 })).rejects.toThrow();
    expect(appels).toHaveLength(0);
  });

  it.each([
    ["refus de Wave", () => json(400, { error: { code: "request-validation-error" } })],
    // Forme réellement renvoyée par api.wave.com sans clé (constaté le 2026-10-06).
    ["clé absente", () => json(401, { code: "missing-auth-header", message: "Missing" })],
    ["Wave en panne", () => json(503, { error: { code: "service-unavailable" } })],
    [
      "réseau coupé",
      () => {
        throw new TypeError("fetch failed");
      },
    ],
  ])("%s : PRESTATAIRE_PAIEMENT_INDISPONIBLE", async (_cas, repondre) => {
    const { wave } = preparer(repondre);
    await expect(wave.creerSession(DEMANDE)).rejects.toMatchObject({
      code: "PRESTATAIRE_PAIEMENT_INDISPONIBLE",
    });
  });
});

describe("Wave : webhook", () => {
  it("checkout.session.completed signé : paiement réussi, transaction et session Wave", async () => {
    const { wave } = preparer();
    const { brut, entetes } = await webhook({
      id: "EV_QvEZuDSQbLdI",
      type: "checkout.session.completed",
      data: SESSION,
    });
    expect(await wave.lireWebhook(brut, entetes, URL_WEBHOOK)).toEqual(EVENEMENT);
  });

  it("signature fausse, absente ou trop ancienne : SIGNATURE_WEBHOOK_INVALIDE", async () => {
    const { wave } = preparer();
    const corps = { id: "EV_1", type: "checkout.session.completed", data: SESSION };
    const { brut, entetes } = await webhook(corps);
    await expect(
      wave.lireWebhook(brut.replace("140500", "1"), entetes, URL_WEBHOOK),
    ).rejects.toMatchObject({
      code: "SIGNATURE_WEBHOOK_INVALIDE",
    });
    await expect(wave.lireWebhook(brut, new Headers(), URL_WEBHOOK)).rejects.toMatchObject({
      code: "SIGNATURE_WEBHOOK_INVALIDE",
    });
    const ancien = await webhook(corps, T - 10 * 60);
    await expect(wave.lireWebhook(ancien.brut, ancien.entetes, URL_WEBHOOK)).rejects.toMatchObject({
      code: "SIGNATURE_WEBHOOK_INVALIDE",
    });
  });

  it("checkout.session.payment_failed : paiement échoué (sans transaction)", async () => {
    const { wave } = preparer();
    const { brut, entetes } = await webhook({
      id: "EV_8bO0d7TwW6Eq",
      type: "checkout.session.payment_failed",
      data: {
        id: "cos-18qq25rgr100a",
        payment_status: "failed",
        checkout_status: "failed",
        last_payment_error: { code: "insufficient-funds", message: "Insufficient balance" },
      },
    });
    expect(await wave.lireWebhook(brut, entetes, URL_WEBHOOK)).toMatchObject({
      type: "PAIEMENT_ECHOUE",
      referenceTransaction: "cos-18qq25rgr100a",
      idSession: "cos-18qq25rgr100a",
    });
  });

  it("événement de test du portail ou autre produit : ignoré", async () => {
    const { wave } = preparer();
    const { brut, entetes } = await webhook({ id: "EV_T", type: "test.test_event", data: {} });
    expect(await wave.lireWebhook(brut, entetes, URL_WEBHOOK)).toEqual({
      type: "EVENEMENT_IGNORE",
      description: "test.test_event",
    });
  });
});

describe("Wave : confirmation avant déclaration", () => {
  it("relit la session : paiement réussi, valeurs de Wave", async () => {
    const { appels, wave } = preparer(() => json(200, { ...SESSION, amount: "140500" }));
    expect(await wave.confirmer?.(EVENEMENT)).toEqual(EVENEMENT);
    expect(appels[0]?.url).toBe("https://api.wave.com/v1/checkout/sessions/cos-18qq25rgr100a");
    expect(appels[0]?.init.method).toBe("GET");
  });

  it.each([
    ["paiement pas encore réussi", { payment_status: "processing" }],
    ["autre transaction", { transaction_id: "TAUTRE" }],
    ["autre commande", { client_reference: "DEV-LMP-2026-000099" }],
  ])("%s : PAIEMENT_NON_CONFIRME", async (_cas, ecart) => {
    const { wave } = preparer(() => json(200, { ...SESSION, ...ecart }));
    await expect(wave.confirmer?.(EVENEMENT)).rejects.toMatchObject({
      code: "PAIEMENT_NON_CONFIRME",
    });
  });

  it("Wave injoignable : PRESTATAIRE_PAIEMENT_INDISPONIBLE (le webhook sera renvoyé)", async () => {
    const { wave } = preparer(() => json(503, { error: { code: "service-unavailable" } }));
    await expect(wave.confirmer?.(EVENEMENT)).rejects.toMatchObject({
      code: "PRESTATAIRE_PAIEMENT_INDISPONIBLE",
    });
  });
});

describe("Wave : remboursement", () => {
  const demande = {
    referenceTransaction: "TCN4Y4ZC3FM",
    idSession: "cos-18qq25rgr100a",
    montant: 140_500,
    motif: "Refus ERP PAIEMENT_NON_ATTENDU",
  };

  it("POST …/refund sur la session : remboursé", async () => {
    const { appels, wave } = preparer(() => json(200, null));
    expect(await wave.rembourser(demande)).toEqual({
      statut: "REMBOURSE",
      referenceRemboursement: "cos-18qq25rgr100a",
    });
    expect(appels[0]?.url).toBe(
      "https://api.wave.com/v1/checkout/sessions/cos-18qq25rgr100a/refund",
    );
    expect(appels[0]?.init.method).toBe("POST");
  });

  it("refus définitif de Wave ou session inconnue : à rembourser à la main", async () => {
    const refus = preparer(() => json(400, { error: { code: "checkout-refund-failed" } }));
    expect((await refus.wave.rembourser(demande)).statut).toBe("A_REMBOURSER");
    const sansSession = preparer();
    expect((await sansSession.wave.rembourser({ ...demande, idSession: null })).statut).toBe(
      "A_REMBOURSER",
    );
    expect(sansSession.appels).toHaveLength(0);
  });

  it("Wave injoignable : erreur (non conclu, retenté au renvoi du webhook)", async () => {
    const { wave } = preparer(() => json(503, { error: { code: "service-unavailable" } }));
    await expect(wave.rembourser(demande)).rejects.toMatchObject({
      code: "PRESTATAIRE_PAIEMENT_INDISPONIBLE",
    });
  });
});
