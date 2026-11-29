import { afterEach, describe, expect, it, vi } from "vitest";

import { creerPrestataireOrangeMoney, URL_API_ORANGE_MONEY } from "./prestataire-orange-money";

const SECRET_WEBHOOK = "secret-du-webhook-orange-money-32-caracteres";
const URL_SANDBOX = URL_API_ORANGE_MONEY.sandbox;
const MAINTENANT = Date.parse("2026-10-06T10:00:00.000Z");
const REFERENCE = "DEV-LMP-2026-000010";

const DEMANDE = {
  referenceCommande: REFERENCE,
  moyen: "ORANGE_MONEY" as const,
  montant: 140_500,
  devise: "XOF" as const,
  expireA: "2026-10-06T10:30:00.000Z",
  urlSucces: `https://site.test/commande/${REFERENCE}/paiement?retour=succes`,
  urlErreur: `https://site.test/commande/${REFERENCE}/paiement?retour=erreur`,
  urlWebhook: "https://site.test/api/v1/payments/webhook/orange_money",
};

const json = (statut: number, corps: unknown) =>
  new Response(JSON.stringify(corps), {
    status: statut,
    headers: { "Content-Type": "application/json" },
  });

/** Réponses du bac à sable Sonatel (collection Postman officielle, SDK @sonatel-os/juf). */
function repondreParDefaut(url: string): Response {
  if (url.endsWith("/oauth/v1/token")) {
    return json(200, { access_token: "jeton-acces", token_type: "bearer", expires_in: 35_999 });
  }
  return json(200, { link: "https://sandbox.orange-sonatel.com/pay/abc", secret: 123456 });
}

function preparer(repondre: (url: string) => Response = repondreParDefaut) {
  const appels: { url: string; init: RequestInit }[] = [];
  const envoyer = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    appels.push({ url: String(url), init: init ?? {} });
    return repondre(String(url));
  }) as unknown as typeof fetch;
  let horloge = MAINTENANT;
  const orange = creerPrestataireOrangeMoney({
    clientId: "client-id",
    clientSecret: "client-secret",
    codeMarchand: "047583",
    nomSite: "LO Multimedia",
    environnement: "sandbox",
    secretWebhook: SECRET_WEBHOOK,
    envoyer,
    maintenant: () => horloge,
  });
  const avancer = (ms: number) => {
    horloge += ms;
  };
  return { appels, avancer, orange };
}

/** URL de webhook signée telle qu'Orange la rappelle (celle passée à l'ouverture). */
async function urlWebhookSignee() {
  const { appels, orange } = preparer();
  await orange.creerSession(DEMANDE);
  const corps = JSON.parse(String(appels[1]?.init.body)) as { urls: { callbackUrl: string } };
  return new URL(corps.urls.callbackUrl);
}

afterEach(() => vi.restoreAllMocks());

describe("Orange Money : ouverture de la session (page hébergée)", () => {
  it("jeton OAuth puis onlinePayment/prepare : montant exact, URL de retour et de webhook", async () => {
    const { appels, orange } = preparer();
    const session = await orange.creerSession(DEMANDE);
    expect(session.urlPaiement).toBe("https://sandbox.orange-sonatel.com/pay/abc");

    const [jeton, prepare] = appels;
    expect(jeton?.url).toBe(`${URL_SANDBOX}/oauth/v1/token`);
    expect(String(jeton?.init.body)).toBe(
      "client_id=client-id&client_secret=client-secret&grant_type=client_credentials",
    );
    expect(prepare?.url).toBe(`${URL_SANDBOX}/api/v1/onlinePayment/prepare`);
    expect(new Headers(prepare?.init.headers).get("Authorization")).toBe("Bearer jeton-acces");
    const corps = JSON.parse(String(prepare?.init.body));
    expect(corps).toMatchObject({
      merchantCode: 47583,
      sitename: "LO Multimedia",
      amount: 140_500,
      onProd: false,
      onPProd: false,
      urls: {
        successUrl: DEMANDE.urlSucces,
        cancelUrl: DEMANDE.urlErreur,
        failedUrl: DEMANDE.urlErreur,
      },
    });
    // Référence unique par tentative (un nouvel essai ne réutilise pas la précédente).
    expect(corps.reference).toMatch(new RegExp(`^${REFERENCE}-[A-Z0-9]{6}$`));
    expect(session.idSession).toBe(corps.reference);
    const rappel = new URL(corps.urls.callbackUrl);
    expect(rappel.origin + rappel.pathname).toBe(DEMANDE.urlWebhook);
    expect(rappel.searchParams.get("commande")).toBe(REFERENCE);
    expect(rappel.searchParams.get("jeton")).toMatch(/^[0-9a-f]{64}$/);
  });

  it("le jeton OAuth est réutilisé tant qu'il est valable", async () => {
    const { appels, avancer, orange } = preparer();
    await orange.creerSession(DEMANDE);
    await orange.creerSession(DEMANDE);
    expect(appels.filter((appel) => appel.url.endsWith("/oauth/v1/token"))).toHaveLength(1);
    avancer(10 * 60 * 60 * 1000);
    await orange.creerSession(DEMANDE);
    expect(appels.filter((appel) => appel.url.endsWith("/oauth/v1/token"))).toHaveLength(2);
  });

  it.each([
    [
      "identifiants refusés",
      (url: string) =>
        url.endsWith("/oauth/v1/token")
          ? json(401, { error: "invalid_client" })
          : repondreParDefaut(url),
    ],
    [
      "Sonatel en panne",
      (url: string) =>
        url.endsWith("/prepare") ? json(503, { status: "503" }) : repondreParDefaut(url),
    ],
  ])("%s : PRESTATAIRE_PAIEMENT_INDISPONIBLE", async (_cas, repondre) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { orange } = preparer(repondre);
    await expect(orange.creerSession(DEMANDE)).rejects.toMatchObject({
      code: "PRESTATAIRE_PAIEMENT_INDISPONIBLE",
    });
  });
});

describe("Orange Money : webhook", () => {
  const SUCCES = {
    status: "SUCCESS",
    transactionId: "MP261006.1000.A12345",
    reference: `${REFERENCE}-ABC123`,
    amount: { unit: "XOF", value: 140_500 },
  };

  it("URL signée et paiement réussi : la commande vient de l'URL, la transaction d'Orange", async () => {
    const url = await urlWebhookSignee();
    const { orange } = preparer();
    expect(await orange.lireWebhook(JSON.stringify(SUCCES), new Headers(), url)).toEqual({
      type: "PAIEMENT_REUSSI",
      referenceTransaction: "MP261006.1000.A12345",
      idSession: `${REFERENCE}-ABC123`,
      referenceCommande: REFERENCE,
      montant: 140_500,
      moyen: "ORANGE_MONEY",
      payeLe: "2026-10-06T10:00:00.000Z",
    });
    // Montant en nombre simple : accepté aussi.
    const simple = JSON.stringify({ ...SUCCES, amount: 140_500 });
    expect(await orange.lireWebhook(simple, new Headers(), url)).toMatchObject({
      montant: 140_500,
    });
  });

  it("jeton absent, faux ou d'une autre commande : SIGNATURE_WEBHOOK_INVALIDE", async () => {
    const url = await urlWebhookSignee();
    const { orange } = preparer();
    const corps = JSON.stringify(SUCCES);
    const sansJeton = new URL(url);
    sansJeton.searchParams.delete("jeton");
    const autreCommande = new URL(url);
    autreCommande.searchParams.set("commande", "DEV-LMP-2026-000099");
    for (const fausse of [sansJeton, autreCommande]) {
      await expect(orange.lireWebhook(corps, new Headers(), fausse)).rejects.toMatchObject({
        code: "SIGNATURE_WEBHOOK_INVALIDE",
      });
    }
  });

  it("paiement échoué ou annulé : PAIEMENT_ECHOUE", async () => {
    const url = await urlWebhookSignee();
    const { orange } = preparer();
    const echec = JSON.stringify({ status: "FAILED", reference: `${REFERENCE}-ABC123` });
    expect(await orange.lireWebhook(echec, new Headers(), url)).toMatchObject({
      type: "PAIEMENT_ECHOUE",
      referenceCommande: REFERENCE,
    });
  });

  it("format inattendu : NOTIFICATION_ILLISIBLE, forme journalisée sans les chiffres", async () => {
    const avertir = vi.spyOn(console, "warn").mockImplementation(() => {});
    const url = await urlWebhookSignee();
    const { orange } = preparer();
    const inconnu = JSON.stringify({ etat: "OK", client: { msisdn: "771234567" } });
    await expect(orange.lireWebhook(inconnu, new Headers(), url)).rejects.toMatchObject({
      code: "NOTIFICATION_ILLISIBLE",
    });
    const journalise = avertir.mock.calls.flat().join(" ");
    expect(journalise).toContain("msisdn");
    expect(journalise).not.toContain("771234567");
  });
});

describe("Orange Money : remboursement", () => {
  it("pas d'API de remboursement marchand : à rembourser à la main, sans appel", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { appels, orange } = preparer();
    expect(
      await orange.rembourser({
        referenceTransaction: "MP261006.1000.A12345",
        idSession: `${REFERENCE}-ABC123`,
        montant: 140_500,
        motif: "Refus ERP PAIEMENT_NON_ATTENDU",
      }),
    ).toEqual({ statut: "A_REMBOURSER", referenceRemboursement: null });
    expect(appels).toHaveLength(0);
  });
});
