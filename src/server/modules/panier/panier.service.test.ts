import { describe, expect, it, vi } from "vitest";

import type { ClientErp, ReponseErp, RequeteErp } from "../../core/erp/client-erp";
import type { ValidationPanierErp } from "./convertir-panier";
import { creerServicePanier } from "./panier.service";
import { creerSourcePaniersMemoire } from "./source-paniers";

type LigneDemandee = { produitId: string; varianteId?: string; quantite: number };

const PRIX: Record<string, number> = { "p-ideapad": 425_000, "p-souris": 7_500 };
const STOCK: Record<string, number> = { "p-ideapad": 3, "p-souris": 50 };

/** ERP factice : valide comme l'ERP (prix, montants, anomalies), sans rien réserver. */
function validationFactice(lignes: LigneDemandee[]): ValidationPanierErp {
  const validees = lignes.map((ligne) => {
    const prix = PRIX[ligne.produitId] ?? null;
    const anomalies =
      prix === null
        ? [anomalie("PRODUIT_INTROUVABLE", "Produit introuvable", ligne)]
        : ligne.quantite > (STOCK[ligne.produitId] ?? 0)
          ? [
              anomalie("QUANTITE_INSUFFISANTE", "Stock insuffisant", ligne, {
                quantiteDisponible: STOCK[ligne.produitId],
              }),
            ]
          : [];
    return {
      produitId: ligne.produitId,
      varianteId: ligne.varianteId ?? null,
      codeArticle: null,
      designation: prix === null ? null : `Désignation ${ligne.produitId}`,
      libelleVariante: null,
      quantite: ligne.quantite,
      prixUnitaire: prix,
      montant: prix === null ? null : prix * ligne.quantite,
      disponibilite: null,
      anomalies,
    };
  });
  const toutes = validees.flatMap((ligne) => ligne.anomalies);
  const sousTotal = validees.reduce((total, ligne) => total + (ligne.montant ?? 0), 0);
  return {
    valide: toutes.length === 0,
    lignes: validees,
    sousTotal,
    fraisLivraison: null,
    fraisLivraisonAConfirmer: true,
    total: sousTotal,
    devise: "XOF",
    anomalies: toutes,
    valideJusqua: "2026-10-02T12:15:00.000Z",
  };
}

function anomalie(
  code: ValidationPanierErp["anomalies"][number]["code"],
  message: string,
  ligne: LigneDemandee,
  details: Record<string, unknown> | null = null,
) {
  return {
    code,
    message,
    produitId: ligne.produitId,
    varianteId: ligne.varianteId ?? null,
    details,
  };
}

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

function preparer() {
  const appeler = vi.fn(async (requete: RequeteErp): Promise<ReponseErp<unknown>> => {
    if (requete.chemin === "/commandes/validation") {
      return reponse(validationFactice((requete.corps as { lignes: LigneDemandee[] }).lignes));
    }
    if (requete.chemin === "/catalogue/produits/lenovo-ideapad") {
      return reponse({
        id: "p-ideapad",
        slug: "lenovo-ideapad",
        imagePrincipale: { url: "https://img/ideapad.webp" },
      });
    }
    throw new Error(`appel inattendu ${requete.chemin}`);
  });
  let n = 0;
  const service = creerServicePanier({
    client: { appeler } as unknown as ClientErp,
    source: creerSourcePaniersMemoire(),
    genererId: () => "panier-1",
    genererIdLigne: () => `ligne-${++n}`,
  });
  return { appeler, service };
}

const validations = (appeler: ReturnType<typeof preparer>["appeler"]) =>
  appeler.mock.calls.filter(([r]) => r.chemin === "/commandes/validation").length;

describe("service panier", () => {
  it("panier vide sans cookie : aucun appel à l'ERP", async () => {
    const { appeler, service } = preparer();
    expect(await service.lire(null, "r")).toMatchObject({
      items: [],
      subtotalXof: 0,
      itemCount: 0,
    });
    expect(appeler).not.toHaveBeenCalled();
  });

  it("ajout : crée le panier, prix et sous-total viennent de l'ERP, image vérifiée par le slug", async () => {
    const { service } = preparer();
    const { idPanier, panier } = await service.ajouter(
      null,
      { productId: "p-ideapad", quantity: 2, productSlug: "lenovo-ideapad" },
      "r",
    );
    expect(idPanier).toBe("panier-1");
    expect(panier.items[0]).toMatchObject({
      id: "ligne-1",
      productName: "Désignation p-ideapad",
      productSlug: "lenovo-ideapad",
      imageUrl: "https://img/ideapad.webp",
      unitPriceXof: 425_000,
      lineTotalXof: 850_000,
      anomalies: [],
    });
    expect(panier).toMatchObject({ subtotalXof: 850_000, itemCount: 2, valid: true });
  });

  it("un slug qui désigne un autre produit est ignoré (pas d'image empruntée)", async () => {
    const { service } = preparer();
    const { panier } = await service.ajouter(
      null,
      { productId: "p-souris", quantity: 1, productSlug: "lenovo-ideapad" },
      "r",
    );
    expect(panier.items[0]).toMatchObject({ productSlug: "", imageUrl: "" });
  });

  it("ajouter deux fois le même produit cumule la quantité sur une seule ligne", async () => {
    const { appeler, service } = preparer();
    await service.ajouter(null, { productId: "p-souris", quantity: 1 }, "r");
    const { panier } = await service.ajouter(
      "panier-1",
      { productId: "p-souris", quantity: 2 },
      "r",
    );
    expect(panier.items).toHaveLength(1);
    expect(panier.items[0]?.quantity).toBe(3);
    expect(appeler).toHaveBeenLastCalledWith(
      expect.objectContaining({ corps: { lignes: [{ produitId: "p-souris", quantite: 3 }] } }),
    );
  });

  it("ajout refusé par une anomalie de la ligne : code ERP relayé, panier inchangé", async () => {
    const { service } = preparer();
    await service.ajouter(null, { productId: "p-ideapad", quantity: 2 }, "r");
    await expect(
      service.ajouter("panier-1", { productId: "p-ideapad", quantity: 5 }, "r"),
    ).rejects.toMatchObject({
      statut: 409,
      code: "QUANTITE_INSUFFISANTE",
      details: { productId: "p-ideapad", quantiteDisponible: 3 },
    });
    await expect(
      service.ajouter(null, { productId: "p-inconnu", quantity: 1 }, "r"),
    ).rejects.toMatchObject({
      code: "PRODUIT_INTROUVABLE",
    });
    expect((await service.lire("panier-1", "r")).items[0]?.quantity).toBe(2);
  });

  it("modifier la quantité garde la ligne et affiche l'anomalie sur elle", async () => {
    const { service } = preparer();
    await service.ajouter(null, { productId: "p-ideapad", quantity: 1 }, "r");
    const { panier } = await service.modifierQuantite("panier-1", "ligne-1", 4, "r");
    expect(panier.valid).toBe(false);
    expect(panier.items[0]?.anomalies?.[0]).toMatchObject({
      code: "QUANTITE_INSUFFISANTE",
      productId: "p-ideapad",
      details: { quantiteDisponible: 3 },
    });
  });

  it("retirer la dernière ligne : panier vide sans appel de validation", async () => {
    const { appeler, service } = preparer();
    await service.ajouter(null, { productId: "p-souris", quantity: 1 }, "r");
    const avant = validations(appeler);
    const { panier } = await service.retirer("panier-1", "ligne-1", "r");
    expect(panier.items).toEqual([]);
    expect(validations(appeler)).toBe(avant);
  });

  it("ligne inconnue ou panier absent : LIGNE_PANIER_INTROUVABLE", async () => {
    const { service } = preparer();
    await expect(service.retirer(null, "ligne-1", "r")).rejects.toMatchObject({
      code: "LIGNE_PANIER_INTROUVABLE",
      statut: 404,
    });
    await service.ajouter(null, { productId: "p-souris", quantity: 1 }, "r");
    await expect(service.modifierQuantite("panier-1", "autre", 2, "r")).rejects.toMatchObject({
      code: "LIGNE_PANIER_INTROUVABLE",
    });
  });
});
