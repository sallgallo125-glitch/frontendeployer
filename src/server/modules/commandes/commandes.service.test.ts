import { describe, expect, it, vi } from "vitest";

import type { AccountAddress } from "@/types/account";
import type { DeliveryOptions } from "@/types/delivery";
import type { OnlinePaymentMethod } from "@/types/order";

import { ErreurApi } from "../../common/errors/erreur-api";
import type { ReponseErp, RequeteErp } from "../../core/erp/client-erp";
import type { ConfigurationErp } from "../../core/erp/configuration-erp";
import type { SessionsClient } from "../../core/session/sessions-client";
import type { ServiceAdresses } from "../comptes/adresses.service";
import type { ServiceLivraison } from "../livraison/livraison.service";
import type { ServicePanier } from "../panier/panier.service";
import { creerServiceCommandes } from "./commandes.service";
import { creerTentativesMemoire } from "./tentatives-commande";
import type { CommandeErp } from "./convertir-commandes";

const LIGNES = [{ produitId: "p-1", quantite: 2 }];

const ADRESSE = {
  id: "adr-1",
  region: "DAKAR",
  deliveryZone: { code: "medina", name: "Médina" },
} as AccountAddress;

const OPTIONS = {
  modes: [
    { code: "LIVRAISON_DOMICILE", acceptedPaymentModes: ["A_LA_LIVRAISON", "EN_LIGNE"] },
    { code: "RETRAIT_BOUTIQUE", acceptedPaymentModes: ["EN_BOUTIQUE", "EN_LIGNE"] },
  ],
} as unknown as DeliveryOptions;

const COMMANDE = {
  id: "c-1",
  reference: "DEV-LMP-2026-000042",
  statut: "EN_ATTENTE_CONFIRMATION",
  statutPaiement: "EN_ATTENTE",
  dateCreation: "2026-10-02T10:00:00.000Z",
  total: 850_000,
  devise: "XOF",
  nombreArticles: 2,
  modeLivraison: "LIVRAISON_DOMICILE",
  annulable: true,
  modePaiement: "A_LA_LIVRAISON",
  dateMiseAJour: "2026-10-02T10:00:00.000Z",
  lignes: [],
  sousTotal: 848_500,
  fraisLivraison: 1500,
  fraisLivraisonAConfirmer: false,
  montantAPayerEnLigne: null,
  paiementEnLigneAvant: null,
  paiementEnLigne: null,
  livraison: { mode: "LIVRAISON_DOMICILE", fraisLivraison: 1500, adresse: null, boutique: null },
  noteClient: null,
  historique: [],
} as CommandeErp;

function reponse<T>(data: T, rejeuIdempotent = false): ReponseErp<T> {
  return {
    statut: 201,
    data,
    meta: null,
    requestId: "r",
    versionContrat: "1.3.0",
    rejeuIdempotent,
  };
}

function preparer(
  options: {
    lignes?: typeof LIGNES;
    repondre?: (requete: Omit<RequeteErp, "jetonClient">) => Promise<ReponseErp<unknown>>;
    modesActifs?: string[];
    moyensEnLigne?: OnlinePaymentMethod[];
  } = {},
) {
  const appeler = vi.fn(
    async (_id: string, requete: Omit<RequeteErp, "jetonClient">) =>
      options.repondre?.(requete) ?? reponse(COMMANDE),
  );
  let lignes = options.lignes ?? LIGNES;
  const panier = {
    lignesACommander: vi.fn(async () => lignes),
    validerAvecLivraison: vi.fn(async () => ({
      panier: { id: "panier-1", items: [], subtotalXof: 848_500, itemCount: 2 },
      validation: { fraisLivraison: 1500, fraisLivraisonAConfirmer: false, total: 850_000 },
    })),
    vider: vi.fn(async () => {
      lignes = [];
    }),
  };
  const service = creerServiceCommandes({
    sessions: { appeler } as unknown as SessionsClient,
    panier: panier as unknown as ServicePanier,
    adresses: { lister: vi.fn(async () => [ADRESSE]) } as unknown as ServiceAdresses,
    livraison: { lireOptions: vi.fn(async () => OPTIONS) } as unknown as ServiceLivraison,
    configuration: async () =>
      ({
        commandes: {
          modesPaiementActifs: options.modesActifs ?? ["A_LA_LIVRAISON", "EN_BOUTIQUE"],
        },
      }) as ConfigurationErp,
    tentatives: creerTentativesMemoire(),
    moyensPaiementEnLigne: () => options.moyensEnLigne ?? [],
  });
  return { appeler, panier, service };
}

const DEMANDE = {
  deliveryMode: "LIVRAISON_DOMICILE" as const,
  addressId: "adr-1",
  paymentMode: "A_LA_LIVRAISON" as const,
  expectedTotal: 850_000,
};

describe("récapitulatif de commande", () => {
  it("valide avec la région et la zone de l'adresse du carnet, total et frais de l'ERP", async () => {
    const { panier, service } = preparer();
    const recap = await service.recapituler(
      "s",
      "panier-1",
      { deliveryMode: "LIVRAISON_DOMICILE", addressId: "adr-1" },
      "r",
    );
    expect(panier.validerAvecLivraison).toHaveBeenCalledWith(
      "panier-1",
      { mode: "LIVRAISON_DOMICILE", region: "DAKAR", zoneLivraisonCode: "medina" },
      "r",
    );
    expect(recap).toMatchObject({ deliveryFeeXof: 1500, totalXof: 850_000 });
    // EN_LIGNE accepté par le mode mais inactif dans la configuration de l'ERP.
    expect(recap.paymentModes).toEqual(["A_LA_LIVRAISON"]);
  });

  it("EN_LIGNE proposé seulement si l'ERP l'active ET que le site sait encaisser", async () => {
    const destination = { deliveryMode: "LIVRAISON_DOMICILE" as const, addressId: "adr-1" };
    const tous = ["A_LA_LIVRAISON", "EN_BOUTIQUE", "EN_LIGNE"];
    const sansPrestataire = await preparer({ modesActifs: tous }).service.recapituler(
      "s",
      "panier-1",
      destination,
      "r",
    );
    expect(sansPrestataire.paymentModes).toEqual(["A_LA_LIVRAISON"]);
    expect(sansPrestataire.onlinePaymentMethods).toEqual([]);
    const avecPrestataire = await preparer({
      modesActifs: tous,
      moyensEnLigne: ["WAVE", "ORANGE_MONEY"],
    }).service.recapituler("s", "panier-1", destination, "r");
    expect(avecPrestataire.paymentModes).toEqual(["A_LA_LIVRAISON", "EN_LIGNE"]);
    expect(avecPrestataire.onlinePaymentMethods).toEqual(["WAVE", "ORANGE_MONEY"]);
  });

  it("retrait en boutique : boutiqueId transmis, modes du retrait", async () => {
    const { panier, service } = preparer();
    const recap = await service.recapituler(
      "s",
      "panier-1",
      { deliveryMode: "RETRAIT_BOUTIQUE", storeId: "b-1" },
      "r",
    );
    expect(panier.validerAvecLivraison).toHaveBeenCalledWith(
      "panier-1",
      { mode: "RETRAIT_BOUTIQUE", boutiqueId: "b-1" },
      "r",
    );
    expect(recap.paymentModes).toEqual(["EN_BOUTIQUE"]);
  });

  it("adresse absente du carnet : ADRESSE_INTROUVABLE ; panier vide : PANIER_VIDE", async () => {
    await expect(
      preparer().service.recapituler(
        "s",
        "panier-1",
        { deliveryMode: "LIVRAISON_DOMICILE", addressId: "autre" },
        "r",
      ),
    ).rejects.toMatchObject({ code: "ADRESSE_INTROUVABLE", statut: 404 });
    await expect(
      preparer({ lignes: [] }).service.recapituler(
        "s",
        null,
        { deliveryMode: "RETRAIT_BOUTIQUE", storeId: "b-1" },
        "r",
      ),
    ).rejects.toMatchObject({ code: "PANIER_VIDE", statut: 422 });
  });
});

describe("création de commande", () => {
  it("envoie lignes, livraison, mode de paiement, totalAttendu et la clé ; vide le panier", async () => {
    const { appeler, panier, service } = preparer();
    const { order, replayed } = await service.passer("s", "panier-1", DEMANDE, "cle-1", "r");
    expect(appeler).toHaveBeenCalledWith("s", {
      methode: "POST",
      chemin: "/commandes",
      corps: {
        lignes: LIGNES,
        livraison: { mode: "LIVRAISON_DOMICILE", adresseId: "adr-1" },
        modePaiement: "A_LA_LIVRAISON",
        totalAttendu: 850_000,
      },
      idempotencyKey: "cle-1",
      requestId: "r",
      delaiMs: 15_000,
    });
    expect(order).toMatchObject({ reference: "DEV-LMP-2026-000042", cancellable: true });
    expect(replayed).toBe(false);
    expect(panier.vider).toHaveBeenCalledWith("panier-1");
  });

  it("délai dépassé : rejoue UNE fois avec la même clé, et signale le rejeu de l'ERP", async () => {
    let essais = 0;
    const { appeler, service } = preparer({
      repondre: async () => {
        essais += 1;
        if (essais === 1) throw new ErreurApi(504, "ERP_DELAI_DEPASSE", "délai");
        return reponse(COMMANDE, true);
      },
    });
    const { replayed } = await service.passer("s", "panier-1", DEMANDE, "cle-1", "r");
    expect(appeler).toHaveBeenCalledTimes(2);
    expect(appeler.mock.calls.map(([, requete]) => requete.idempotencyKey)).toEqual([
      "cle-1",
      "cle-1",
    ]);
    expect(replayed).toBe(true);
  });

  it("réponse perdue après création : le rejeu de la même clé renvoie le même corps à l'ERP", async () => {
    const { appeler, service } = preparer({
      repondre: async () => reponse(COMMANDE, appeler.mock.calls.length > 1),
    });
    await service.passer("s", "panier-1", DEMANDE, "cle-1", "r");
    // Le panier est vide désormais ; le front rejoue la même tentative.
    const { order, replayed } = await service.passer("s", "panier-1", DEMANDE, "cle-1", "r");
    expect(order.reference).toBe("DEV-LMP-2026-000042");
    expect(replayed).toBe(true);
    expect(appeler.mock.calls[1]?.[1].corps).toEqual(appeler.mock.calls[0]?.[1].corps);
  });

  it("nouvelle clé avec un panier vide : PANIER_VIDE", async () => {
    const { service } = preparer();
    await service.passer("s", "panier-1", DEMANDE, "cle-1", "r");
    await expect(service.passer("s", "panier-1", DEMANDE, "cle-2", "r")).rejects.toMatchObject({
      code: "PANIER_VIDE",
    });
  });

  it("sans clé : pas de rejeu automatique", async () => {
    const { appeler, service } = preparer({
      repondre: async () => {
        throw new ErreurApi(503, "ERP_INDISPONIBLE", "injoignable");
      },
    });
    await expect(service.passer("s", "panier-1", DEMANDE, null, "r")).rejects.toMatchObject({
      code: "ERP_INDISPONIBLE",
    });
    expect(appeler).toHaveBeenCalledTimes(1);
  });

  it("TOTAL_MODIFIE : nouveau total au format du front, panier conservé", async () => {
    const { panier, service } = preparer({
      repondre: async () => {
        throw new ErreurApi(409, "TOTAL_MODIFIE", "Le total a changé", { totalActuel: 860_000 });
      },
    });
    await expect(service.passer("s", "panier-1", DEMANDE, "cle-1", "r")).rejects.toMatchObject({
      code: "TOTAL_MODIFIE",
      details: { currentTotalXof: 860_000 },
    });
    expect(panier.vider).not.toHaveBeenCalled();
  });

  it("COMMANDE_INVALIDE : anomalies converties comme au panier", async () => {
    const { service } = preparer({
      repondre: async () => {
        throw new ErreurApi(422, "COMMANDE_INVALIDE", "Rupture", {
          anomalies: [
            {
              code: "PRODUIT_EN_RUPTURE",
              message: "En rupture",
              produitId: "p-1",
              varianteId: null,
              details: null,
            },
          ],
        });
      },
    });
    await expect(service.passer("s", "panier-1", DEMANDE, "cle-1", "r")).rejects.toMatchObject({
      details: { anomalies: [{ code: "PRODUIT_EN_RUPTURE", productId: "p-1", variantId: null }] },
    });
  });

  it("STOCK_INSUFFISANT : quantités au format du front, panier conservé", async () => {
    const { panier, service } = preparer({
      repondre: async () => {
        throw new ErreurApi(409, "STOCK_INSUFFISANT", "Stock insuffisant", {
          articleId: "art-1",
          quantiteDemandee: 3,
          quantiteDisponible: 1,
        });
      },
    });
    await expect(service.passer("s", "panier-1", DEMANDE, "cle-1", "r")).rejects.toMatchObject({
      code: "STOCK_INSUFFISANT",
      details: { articleId: "art-1", requestedQuantity: 3, availableQuantity: 1 },
    });
    expect(panier.vider).not.toHaveBeenCalled();
  });

  it("STOCK_INSUFFISANT : stock illisible relayé en availableQuantity null", async () => {
    const { service } = preparer({
      repondre: async () => {
        throw new ErreurApi(409, "STOCK_INSUFFISANT", "Stock invérifiable", {
          articleId: "art-1",
          quantiteDemandee: 3,
          quantiteDisponible: null,
        });
      },
    });
    await expect(service.passer("s", "panier-1", DEMANDE, "cle-1", "r")).rejects.toMatchObject({
      details: { articleId: "art-1", requestedQuantity: 3, availableQuantity: null },
    });
  });
});

describe("refus de stock : identifiants de ligne relayés", () => {
  const refuserStock = (details: Record<string, unknown>) =>
    preparer({
      repondre: async () => {
        throw new ErreurApi(409, "STOCK_INSUFFISANT", "Stock insuffisant", details);
      },
    });

  const lireRefus = async (details: Record<string, unknown>) => {
    const erreur = await refuserStock(details)
      .service.passer("s", "panier-1", DEMANDE, "cle-1", "r")
      .catch((e: unknown) => e);
    expect(erreur).toBeInstanceOf(ErreurApi);
    return (erreur as ErreurApi).details;
  };

  it("relaie productId et variantId, et garde articleId et les quantités", async () => {
    expect(
      await lireRefus({
        produitId: "p-1",
        varianteId: "v-noir",
        articleId: "p-1",
        quantiteDemandee: 5,
        quantiteDisponible: 4,
      }),
    ).toEqual({
      articleId: "p-1",
      productId: "p-1",
      variantId: "v-noir",
      requestedQuantity: 5,
      availableQuantity: 4,
    });
  });

  it("sans variante : variantId vaut null", async () => {
    expect(
      await lireRefus({
        produitId: "p-1",
        varianteId: null,
        articleId: "p-1",
        quantiteDemandee: 3,
        quantiteDisponible: 1,
      }),
    ).toMatchObject({ productId: "p-1", variantId: null });
  });

  it("ERP plus ancien sans produitId : productId et variantId absents, rien ne casse", async () => {
    const details = await lireRefus({
      articleId: "p-1",
      quantiteDemandee: 3,
      quantiteDisponible: 1,
    });
    expect(details).toEqual({ articleId: "p-1", requestedQuantity: 3, availableQuantity: 1 });
    expect(details).not.toHaveProperty("productId");
    expect(details).not.toHaveProperty("variantId");
  });

  it("stock illisible : availableQuantity null, identifiants conservés", async () => {
    expect(
      await lireRefus({
        produitId: "p-1",
        varianteId: null,
        articleId: "p-1",
        quantiteDemandee: 3,
        quantiteDisponible: null,
      }),
    ).toEqual({
      articleId: "p-1",
      productId: "p-1",
      variantId: null,
      requestedQuantity: 3,
      availableQuantity: null,
    });
  });
});

describe("nouvelle tentative après un refus de stock", () => {
  it("une nouvelle clé envoie le panier ajusté, pas le corps de la tentative refusée", async () => {
    const lignes = [{ produitId: "p-1", quantite: 3 }];
    const corpsEnvoyes: unknown[] = [];
    let essais = 0;
    const { appeler, service } = preparer({
      lignes,
      repondre: async (requete) => {
        corpsEnvoyes.push(structuredClone(requete.corps));
        essais += 1;
        if (essais === 1) {
          throw new ErreurApi(409, "STOCK_INSUFFISANT", "Stock insuffisant", {
            produitId: "p-1",
            varianteId: null,
            articleId: "p-1",
            quantiteDemandee: 3,
            quantiteDisponible: 1,
          });
        }
        return reponse(COMMANDE);
      },
    });

    await expect(service.passer("s", "panier-1", DEMANDE, "cle-1", "r")).rejects.toMatchObject({
      code: "STOCK_INSUFFISANT",
    });
    // Le client ajuste son panier (3 → 1), puis confirme avec une nouvelle clé.
    lignes[0] = { produitId: "p-1", quantite: 1 };
    await service.passer("s", "panier-1", DEMANDE, "cle-2", "r");

    expect(appeler.mock.calls.map(([, requete]) => requete.idempotencyKey)).toEqual([
      "cle-1",
      "cle-2",
    ]);
    expect(corpsEnvoyes[0]).toMatchObject({ lignes: [{ produitId: "p-1", quantite: 3 }] });
    expect(corpsEnvoyes[1]).toMatchObject({ lignes: [{ produitId: "p-1", quantite: 1 }] });
  });
});

describe("suivi des commandes", () => {
  it("annulation refusée : statut actuel au format du front", async () => {
    const { service } = preparer({
      repondre: async () => {
        throw new ErreurApi(409, "ANNULATION_IMPOSSIBLE", "Trop tard", {
          statutActuel: "EXPEDIEE",
        });
      },
    });
    await expect(service.annuler("s", "DEV-1", undefined, "r")).rejects.toMatchObject({
      code: "ANNULATION_IMPOSSIBLE",
      details: { currentStatus: "EXPEDIEE" },
    });
  });

  it("liste filtrée par statut", async () => {
    const { appeler, service } = preparer({
      repondre: async () => ({
        ...reponse([COMMANDE]),
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      }),
    });
    const { commandes, meta } = await service.lister("s", "LIVREE", "r");
    expect(appeler.mock.calls[0]?.[1]).toMatchObject({
      chemin: "/commandes",
      query: { statut: "LIVREE" },
    });
    expect(commandes[0]).toMatchObject({
      reference: "DEV-LMP-2026-000042",
      status: "EN_ATTENTE_CONFIRMATION",
    });
    expect(meta?.total).toBe(1);
  });

  it("relaie les paramètres de pagination des commandes", async () => {
    const { appeler, service } = preparer({
      repondre: async () => ({ ...reponse([COMMANDE]), meta: { page: 2, limit: 5, total: 6, totalPages: 2 } }),
    });
    await service.lister("s", undefined, "r", 2, 5);
    expect(appeler.mock.calls[0]?.[1]).toMatchObject({
      chemin: "/commandes",
      query: { page: 2, limit: 5 },
    });
  });
});
