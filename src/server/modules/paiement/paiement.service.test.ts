import { describe, expect, it, vi } from "vitest";

import { ErreurApi } from "../../common/errors/erreur-api";
import type { ClientErp, ReponseErp, RequeteErp } from "../../core/erp/client-erp";
import type { SessionsClient } from "../../core/session/sessions-client";
import type { CommandeErp } from "../commandes/convertir-commandes";
import { creerJournalMemoire } from "./journal-paiements";
import { creerServicePaiement } from "./paiement.service";
import type { EvenementTransaction, MoyenPaiement, PrestatairePaiement } from "./prestataire";
import { creerPrestataireDemo, ENTETE_SIGNATURE_DEMO } from "./prestataire-demo";
import { signer } from "./signature";

const SECRET = "secret-de-demo-de-trente-deux-caracteres";
const URL_SITE = "http://site.test";
const MAINTENANT = Date.parse("2026-10-05T10:00:00.000Z");
const URL_WEBHOOK = new URL(`${URL_SITE}/api/v1/payments/webhook/demo`);

const COMMANDE = {
  reference: "DEV-LMP-2026-000010",
  statut: "EN_ATTENTE_PAIEMENT",
  modePaiement: "EN_LIGNE",
  montantAPayerEnLigne: 140_500,
  paiementEnLigneAvant: "2026-10-05T10:30:00.000Z",
} as CommandeErp;

function reponse<T>(data: T): ReponseErp<T> {
  return {
    statut: 200,
    data,
    meta: null,
    requestId: "r",
    versionContrat: "1.3.0",
    rejeuIdempotent: false,
  };
}

/**
 * Banc d'essai : prestataire de démonstration réel, dont le webhook signé est
 * capté puis rejoué sur le service ; l'ERP est factice.
 */
function preparer(
  options: {
    commande?: Partial<CommandeErp>;
    declarer?: (requete: RequeteErp) => Promise<ReponseErp<unknown>>;
    rembourser?: () => Promise<never>;
  } = {},
) {
  const webhooks: { corps: string; entetes: Headers }[] = [];
  const envoyer = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    webhooks.push({ corps: String(init?.body), entetes: new Headers(init?.headers) });
    return new Response(null, { status: 200 });
  }) as unknown as typeof fetch;
  let n = 0;
  const demo = creerPrestataireDemo({
    secret: SECRET,
    urlSite: URL_SITE,
    envoyer,
    genererId: () => `id${++n}abcdefghijklmnopqrstuvwxyz`,
  });
  if (options.rembourser) demo.rembourser = options.rembourser;
  const declarer = vi.fn(
    options.declarer ?? (async () => reponse({ ...COMMANDE, statut: "EN_ATTENTE_CONFIRMATION" })),
  );
  const journal = creerJournalMemoire();
  const service = creerServicePaiement({
    routage: new Map([
      ["WAVE", demo],
      ["ORANGE_MONEY", demo],
    ]),
    urlSite: URL_SITE,
    client: { appeler: declarer } as unknown as ClientErp,
    sessions: {
      appeler: vi.fn(async () => reponse({ ...COMMANDE, ...options.commande })),
    } as unknown as SessionsClient,
    journal,
    maintenant: () => MAINTENANT,
  });

  /** Ouvre la session, fait « payer » le client chez le prestataire, renvoie le webhook capté. */
  async function payer(montant?: number) {
    const { paymentUrl } = await service.ouvrirSession("s", COMMANDE.reference, "WAVE", "r");
    const idSession = paymentUrl.split("/").pop() ?? "";
    await demo.conclure(idSession, "PAYEE", montant === undefined ? {} : { montant });
    return webhooks[webhooks.length - 1]!;
  }

  const traiter = (webhook: { corps: string; entetes: Headers }) =>
    service.traiterWebhook("demo", webhook.corps, webhook.entetes, "r", URL_WEBHOOK);

  return { demo, declarer, journal, service, payer, traiter, webhooks };
}

const types = async (journal: ReturnType<typeof creerJournalMemoire>) =>
  (await journal.lister()).map((entree) => entree.type);

describe("ouverture d'une session de paiement", () => {
  it("au montant exact de l'ERP, avant l'échéance, avec retour et webhook du site", async () => {
    const { demo, service } = preparer();
    const session = await service.ouvrirSession("s", COMMANDE.reference, "WAVE", "r");
    expect(session.expiresAt).toBe(COMMANDE.paiementEnLigneAvant);
    const ouverte = demo.lireSession(session.paymentUrl.split("/").pop() ?? "");
    expect(ouverte).toMatchObject({
      montant: 140_500,
      expireA: COMMANDE.paiementEnLigneAvant,
      urlWebhook: `${URL_SITE}/api/v1/payments/webhook/demo`,
      urlSucces: `${URL_SITE}/commande/${COMMANDE.reference}/paiement?retour=succes`,
    });
  });

  it.each([
    [{ modePaiement: "A_LA_LIVRAISON" }],
    [{ statut: "EN_ATTENTE_CONFIRMATION" }],
    [{ paiementEnLigneAvant: "2026-10-05T09:59:00.000Z" }],
  ] as Partial<CommandeErp>[][])(
    "refuse une commande non payable en ligne : %o",
    async (commande) => {
      await expect(
        preparer({ commande }).service.ouvrirSession("s", "DEV", "WAVE", "r"),
      ).rejects.toMatchObject({
        code: "PAIEMENT_IMPOSSIBLE",
        statut: 409,
      });
    },
  );

  it("le prestataire reçoit le moyen choisi par le client", async () => {
    const { demo, service } = preparer();
    const session = await service.ouvrirSession("s", COMMANDE.reference, "ORANGE_MONEY", "r");
    expect(demo.lireSession(session.paymentUrl.split("/").pop() ?? "")).toMatchObject({
      moyen: "ORANGE_MONEY",
    });
  });

  it("moyen que le site ne sait pas encaisser : MOYEN_PAIEMENT_INDISPONIBLE", async () => {
    const { demo } = preparer();
    const service = creerServicePaiement({
      routage: new Map([["WAVE", demo]]),
      urlSite: URL_SITE,
      client: {} as ClientErp,
      sessions: {} as SessionsClient,
      journal: creerJournalMemoire(),
    });
    expect(service.moyens()).toEqual(["WAVE"]);
    await expect(service.ouvrirSession("s", "DEV", "ORANGE_MONEY", "r")).rejects.toMatchObject({
      code: "MOYEN_PAIEMENT_INDISPONIBLE",
      statut: 409,
    });
  });

  it("sans prestataire configuré : PAIEMENT_EN_LIGNE_INDISPONIBLE", async () => {
    const service = creerServicePaiement({
      routage: new Map(),
      urlSite: "",
      client: {} as ClientErp,
      sessions: {} as SessionsClient,
      journal: creerJournalMemoire(),
    });
    expect(service.moyens()).toEqual([]);
    await expect(service.ouvrirSession("s", "DEV", "WAVE", "r")).rejects.toMatchObject({
      code: "PAIEMENT_EN_LIGNE_INDISPONIBLE",
    });
  });
});

describe("plusieurs prestataires", () => {
  /** Second prestataire factice : son webhook est « authentique » par construction. */
  function autrePrestataire() {
    return {
      code: "AUTRE",
      creerSession: vi.fn(async () => ({ idSession: "a1", urlPaiement: "https://autre.test/a1" })),
      lireWebhook: vi.fn(async () => ({
        type: "PAIEMENT_REUSSI" as const,
        referenceTransaction: "TX-AUTRE-1",
        idSession: "a1",
        referenceCommande: COMMANDE.reference,
        montant: 140_500,
        moyen: "ORANGE_MONEY",
        payeLe: "2026-10-05T10:05:00.000Z",
      })),
      rembourser: vi.fn(async () => ({
        statut: "REMBOURSE" as const,
        referenceRemboursement: "R-AUTRE",
      })),
    } satisfies PrestatairePaiement;
  }

  function preparerDeux(declarer: () => Promise<ReponseErp<unknown>>) {
    const demo = creerPrestataireDemo({ secret: SECRET, urlSite: URL_SITE });
    demo.rembourser = vi.fn(demo.rembourser);
    const autre = autrePrestataire();
    const service = creerServicePaiement({
      routage: new Map<MoyenPaiement, PrestatairePaiement>([
        ["WAVE", demo],
        ["ORANGE_MONEY", autre],
      ]),
      urlSite: URL_SITE,
      client: { appeler: vi.fn(declarer) } as unknown as ClientErp,
      sessions: {
        appeler: vi.fn(async () => reponse(COMMANDE)),
      } as unknown as SessionsClient,
      journal: creerJournalMemoire(),
      maintenant: () => MAINTENANT,
    });
    return { autre, demo, service };
  }

  it("la session s'ouvre chez le prestataire du moyen, avec son propre webhook", async () => {
    const { autre, service } = preparerDeux(async () => reponse(COMMANDE));
    const session = await service.ouvrirSession("s", COMMANDE.reference, "ORANGE_MONEY", "r");
    expect(session.paymentUrl).toBe("https://autre.test/a1");
    expect(autre.creerSession).toHaveBeenCalledWith(
      expect.objectContaining({
        moyen: "ORANGE_MONEY",
        urlWebhook: `${URL_SITE}/api/v1/payments/webhook/autre`,
      }),
    );
  });

  it("double paiement : le remboursement part chez le prestataire qui a encaissé", async () => {
    const { autre, demo, service } = preparerDeux(async () => {
      throw new ErreurApi(409, "PAIEMENT_DEJA_ENREGISTRE", "déjà payée");
    });
    const resultat = await service.traiterWebhook("autre", "{}", new Headers(), "r", URL_WEBHOOK);
    expect(resultat.traitement).toEqual({
      resultat: "REMBOURSE",
      codeErp: "PAIEMENT_DEJA_ENREGISTRE",
    });
    expect(autre.rembourser).toHaveBeenCalledWith(
      expect.objectContaining({ referenceTransaction: "TX-AUTRE-1", idSession: "a1" }),
    );
    expect(demo.rembourser).not.toHaveBeenCalled();
  });
});

describe("confirmation chez le prestataire et événements sans rapport", () => {
  /** Prestataire factice dont le webhook est « authentique » par construction. */
  function prestataire(surcharges: Partial<PrestatairePaiement> = {}): PrestatairePaiement {
    return {
      code: "FAUX",
      creerSession: vi.fn(),
      lireWebhook: vi.fn(async () => ({
        type: "PAIEMENT_REUSSI" as const,
        referenceTransaction: "TX-1",
        idSession: "S-1",
        referenceCommande: COMMANDE.reference,
        montant: 1,
        moyen: "WAVE",
        payeLe: "2026-10-05T10:05:00.000Z",
      })),
      rembourser: vi.fn(),
      ...surcharges,
    };
  }

  function preparerAvec(faux: PrestatairePaiement) {
    const declarer = vi.fn(async (_requete: RequeteErp) => reponse(COMMANDE));
    const journal = creerJournalMemoire();
    const service = creerServicePaiement({
      routage: new Map([["WAVE", faux]]),
      urlSite: URL_SITE,
      client: { appeler: declarer } as unknown as ClientErp,
      sessions: {} as SessionsClient,
      journal,
    });
    const traiter = () => service.traiterWebhook("faux", "{}", new Headers(), "r", URL_WEBHOOK);
    return { declarer, journal, traiter };
  }

  it("le paiement est relu chez le prestataire : ce sont SES valeurs qui sont déclarées", async () => {
    const confirmer = vi.fn(async (evenement: EvenementTransaction) => ({
      ...evenement,
      montant: 140_500,
    }));
    const { declarer, traiter } = preparerAvec(prestataire({ confirmer }));
    expect((await traiter()).traitement.resultat).toBe("DECLARE");
    expect(confirmer).toHaveBeenCalledTimes(1);
    expect(declarer.mock.calls[0]?.[0]).toMatchObject({ corps: { montant: 140_500 } });
  });

  it("prestataire qui ne confirme pas : rien n'est déclaré, tracé, webhook à renvoyer", async () => {
    const confirmer = vi.fn(async () => {
      throw new ErreurApi(409, "PAIEMENT_NON_CONFIRME", "non confirmé");
    });
    const { declarer, journal, traiter } = preparerAvec(prestataire({ confirmer }));
    await expect(traiter()).rejects.toMatchObject({ code: "PAIEMENT_NON_CONFIRME" });
    expect(declarer).not.toHaveBeenCalled();
    expect(await types(journal)).toEqual(["CONFIRMATION_IMPOSSIBLE"]);
    // Rien n'est conclu : au renvoi, le traitement reprend.
    confirmer.mockImplementationOnce(async () => {
      throw new ErreurApi(409, "PAIEMENT_NON_CONFIRME", "non confirmé");
    });
    await expect(traiter()).rejects.toMatchObject({ code: "PAIEMENT_NON_CONFIRME" });
  });

  it("événement sans rapport (test du portail) : acquitté, sans effet", async () => {
    const lireWebhook = vi.fn(async () => ({
      type: "EVENEMENT_IGNORE" as const,
      description: "test.test_event",
    }));
    const { declarer, journal, traiter } = preparerAvec(prestataire({ lireWebhook }));
    expect(await traiter()).toEqual({
      traitement: { resultat: "IGNORE", codeErp: null },
      rejoue: false,
    });
    expect(declarer).not.toHaveBeenCalled();
    expect(await types(journal)).toEqual(["WEBHOOK_IGNORE"]);
  });
});

describe("webhook du prestataire", () => {
  it("déclare le paiement à l'ERP (clé de canal seule) avec la transaction du prestataire", async () => {
    const { declarer, journal, payer, traiter } = preparer();
    const resultat = await traiter(await payer());
    expect(resultat).toEqual({ traitement: { resultat: "DECLARE", codeErp: null }, rejoue: false });
    const requete = declarer.mock.calls[0]?.[0];
    expect(requete).toMatchObject({
      methode: "POST",
      chemin: `/commandes/${COMMANDE.reference}/paiement-en-ligne`,
      corps: { prestataire: "DEMO", moyen: "WAVE", montant: 140_500 },
    });
    expect(requete).not.toHaveProperty("jetonClient");
    expect(await types(journal)).toEqual([
      "SESSION_OUVERTE",
      "WEBHOOK_RECU",
      "DECLARATION_ACCEPTEE",
    ]);
  });

  it("webhook rejoué : aucun effet, même réponse", async () => {
    const { declarer, payer, traiter } = preparer();
    const webhook = await payer();
    await traiter(webhook);
    const rejeu = await traiter(webhook);
    expect(rejeu).toEqual({ traitement: { resultat: "DECLARE", codeErp: null }, rejoue: true });
    expect(declarer).toHaveBeenCalledTimes(1);
  });

  it("signature invalide : 401, rien n'est lu ni déclaré, incident tracé", async () => {
    const { declarer, journal, payer, traiter } = preparer();
    const webhook = await payer();
    const falsifie = { corps: webhook.corps.replace("140500", "1"), entetes: webhook.entetes };
    await expect(traiter(falsifie)).rejects.toMatchObject({
      code: "SIGNATURE_WEBHOOK_INVALIDE",
      statut: 401,
    });
    const autreSecret = new Headers({
      [ENTETE_SIGNATURE_DEMO]: await signer("x".repeat(32), webhook.corps),
    });
    await expect(traiter({ corps: webhook.corps, entetes: autreSecret })).rejects.toMatchObject({
      code: "SIGNATURE_WEBHOOK_INVALIDE",
    });
    expect(declarer).not.toHaveBeenCalled();
    expect(await types(journal)).toContain("WEBHOOK_SIGNATURE_INVALIDE");
  });

  it.each(["PAIEMENT_NON_ATTENDU", "PAIEMENT_DEJA_ENREGISTRE", "MONTANT_PAIEMENT_INCORRECT"])(
    "refus %s de l'ERP : remboursement tracé, puis plus aucun effet au rejeu",
    async (code) => {
      const { declarer, journal, payer, traiter } = preparer({
        declarer: async () => {
          throw new ErreurApi(409, code, "refus");
        },
      });
      const webhook = await payer();
      const resultat = await traiter(webhook);
      expect(resultat.traitement).toEqual({ resultat: "REMBOURSE", codeErp: code });
      expect(await types(journal)).toEqual([
        "SESSION_OUVERTE",
        "WEBHOOK_RECU",
        "DECLARATION_REFUSEE",
        "REMBOURSEMENT",
      ]);
      expect((await traiter(webhook)).rejoue).toBe(true);
      expect(declarer).toHaveBeenCalledTimes(1);
    },
  );

  it("deux webhooks identiques simultanés : un seul remboursement", async () => {
    const rembourser = vi.fn(async () => ({
      statut: "REMBOURSE" as const,
      referenceRemboursement: "R1",
    }));
    const { demo, payer, traiter } = preparer({
      declarer: async () => {
        throw new ErreurApi(409, "PAIEMENT_NON_ATTENDU", "refus");
      },
    });
    demo.rembourser = rembourser;
    const webhook = await payer();
    await Promise.all([traiter(webhook), traiter(webhook)]);
    expect(rembourser).toHaveBeenCalledTimes(1);
  });

  it("ERP injoignable : rien n'est conclu, le webhook pourra être renvoyé", async () => {
    let essais = 0;
    const { declarer, payer, traiter } = preparer({
      declarer: async () => {
        essais += 1;
        if (essais === 1) throw new ErreurApi(503, "ERP_INDISPONIBLE", "injoignable");
        return reponse(COMMANDE);
      },
    });
    const webhook = await payer();
    await expect(traiter(webhook)).rejects.toMatchObject({ code: "ERP_INDISPONIBLE" });
    expect((await traiter(webhook)).traitement.resultat).toBe("DECLARE");
    expect(declarer).toHaveBeenCalledTimes(2);
  });

  it("remboursement impossible : tracé, non conclu, retenté au renvoi du webhook", async () => {
    let essais = 0;
    const { demo, journal, payer, traiter } = preparer({
      declarer: async () => {
        throw new ErreurApi(409, "PAIEMENT_NON_ATTENDU", "refus");
      },
    });
    const rembourser = demo.rembourser.bind(demo);
    demo.rembourser = async (demande) => {
      essais += 1;
      if (essais === 1) throw new Error("prestataire indisponible");
      return rembourser(demande);
    };
    const webhook = await payer();
    await expect(traiter(webhook)).rejects.toMatchObject({ code: "ERP_INDISPONIBLE" });
    expect((await traiter(webhook)).traitement.resultat).toBe("REMBOURSE");
    expect(await types(journal)).toContain("REMBOURSEMENT_ECHOUE");
  });

  it("paiement échoué chez le prestataire : tracé, rien n'est déclaré", async () => {
    const { declarer, demo, journal, service, webhooks } = preparer();
    const { paymentUrl } = await service.ouvrirSession("s", COMMANDE.reference, "WAVE", "r");
    await demo.conclure(paymentUrl.split("/").pop() ?? "", "ECHOUEE");
    const resultat = await service.traiterWebhook(
      "demo",
      webhooks[0]!.corps,
      webhooks[0]!.entetes,
      "r",
      URL_WEBHOOK,
    );
    expect(resultat.traitement.resultat).toBe("ECHEC_PRESTATAIRE");
    expect(declarer).not.toHaveBeenCalled();
    expect(await types(journal)).toContain("PAIEMENT_ECHOUE");
  });

  it("prestataire inconnu : 404", async () => {
    const { service } = preparer();
    await expect(
      service.traiterWebhook("paypal", "{}", new Headers(), "r", URL_WEBHOOK),
    ).rejects.toMatchObject({ code: "PRESTATAIRE_INCONNU" });
  });
});
