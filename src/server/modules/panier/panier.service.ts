/**
 * Panier temporaire : le BFF garde les lignes, l'ERP donne prix, montants,
 * disponibilité et anomalies à chaque lecture (POST /commandes/validation,
 * contrat §7.2). Aucune réservation de stock, aucun prix calculé ici.
 */
import type { Cart } from "@/types/cart";

import { ErreurApi, erreurBff } from "../../common/errors/erreur-api";
import { genererIdentifiantOpaque } from "../../common/http/cookies";
import { clientErp, type ClientErp } from "../../core/erp/client-erp";
import type { components } from "../../shared/erp-types/ecommerce";
import { convertirPanier, trouverLigneValidee, type ValidationPanierErp } from "./convertir-panier";
import {
  creerSourcePaniersMemoire,
  type EntreesPaniers,
  type LignePanierStockee,
  type SourcePaniers,
} from "./source-paniers";

type ProduitDetailErp = components["schemas"]["ProduitCatalogueDetailDto"];
export type LivraisonPanierErp = components["schemas"]["LivraisonPanierDto"];
export type LignePanierErp = components["schemas"]["LignePanierDto"];

export interface DemandeAjoutPanier {
  productId: string;
  variantId?: string | undefined;
  quantity: number;
  productSlug?: string | undefined;
}

export interface PanierModifie {
  /** Identifiant à poser dans le cookie (nouveau au premier ajout). */
  idPanier: string;
  panier: Cart;
}

export function creerServicePanier(dependances: {
  client: ClientErp;
  source: SourcePaniers;
  genererId?: () => string;
  genererIdLigne?: () => string;
}) {
  const { client, source } = dependances;
  const genererId = dependances.genererId ?? genererIdentifiantOpaque;
  const genererIdLigne = dependances.genererIdLigne ?? (() => crypto.randomUUID());

  function versLignesErp(lignes: LignePanierStockee[]): LignePanierErp[] {
    return lignes.map((ligne) => ({
      produitId: ligne.produitId,
      ...(ligne.varianteId ? { varianteId: ligne.varianteId } : {}),
      quantite: ligne.quantite,
    }));
  }

  async function valider(
    lignes: LignePanierStockee[],
    requestId: string,
    livraison?: LivraisonPanierErp,
  ): Promise<ValidationPanierErp | null> {
    if (lignes.length === 0) return null;
    const reponse = await client.appeler<ValidationPanierErp>({
      methode: "POST",
      chemin: "/commandes/validation",
      corps: { lignes: versLignesErp(lignes), ...(livraison ? { livraison } : {}) },
      requestId,
    });
    return reponse.data;
  }

  /** Image et lien de la fiche, si le slug fourni désigne bien ce produit dans l'ERP. */
  async function lireAffichage(
    produitId: string,
    slug: string | undefined,
    requestId: string,
  ): Promise<LignePanierStockee["affichage"]> {
    if (!slug) return null;
    try {
      const reponse = await client.appeler<ProduitDetailErp>({
        chemin: `/catalogue/produits/${encodeURIComponent(slug)}`,
        requestId,
      });
      if (reponse.data.id !== produitId) return null;
      return { slug: reponse.data.slug, imageUrl: reponse.data.imagePrincipale?.url ?? "" };
    } catch {
      // L'affichage est accessoire : sans image, la ligne reste valable.
      return null;
    }
  }

  async function lignesDe(idPanier: string | null) {
    return idPanier ? ((await source.trouver(idPanier)) ?? []) : [];
  }

  async function obtenirLignes(idPanier: string | null) {
    if (!idPanier) throw erreurBff("LIGNE_PANIER_INTROUVABLE");
    return lignesDe(idPanier);
  }

  async function enregistrerEtConvertir(
    idPanier: string,
    lignes: LignePanierStockee[],
    validation: ValidationPanierErp | null,
  ): Promise<PanierModifie> {
    await source.enregistrer(idPanier, lignes);
    return { idPanier, panier: convertirPanier(idPanier, lignes, validation) };
  }

  return {
    /**
     * Récapitulatif de commande : même validation, avec la destination, pour que
     * l'ERP donne frais de livraison et total (à reprendre en `totalAttendu`).
     */
    async validerAvecLivraison(
      idPanier: string | null,
      livraison: LivraisonPanierErp,
      requestId: string,
    ): Promise<{ panier: Cart; validation: ValidationPanierErp | null }> {
      const lignes = await lignesDe(idPanier);
      const validation = await valider(lignes, requestId, livraison);
      return { panier: convertirPanier(idPanier ?? "", lignes, validation), validation };
    },

    /** Lignes à transmettre à `POST /commandes` (format du contrat ERP). */
    async lignesACommander(idPanier: string | null): Promise<LignePanierErp[]> {
      return versLignesErp(await lignesDe(idPanier));
    },

    /** Après une commande créée : le panier temporaire est vidé. */
    async vider(idPanier: string | null): Promise<void> {
      if (idPanier) await source.enregistrer(idPanier, []);
    },

    async lire(idPanier: string | null, requestId: string): Promise<Cart> {
      const lignes = await lignesDe(idPanier);
      return convertirPanier(idPanier ?? "", lignes, await valider(lignes, requestId));
    },

    /**
     * Ajoute (ou cumule) une ligne. Si l'ERP signale une anomalie sur cette ligne
     * (rupture, quantité insuffisante, variante obligatoire…), l'ajout est refusé
     * avec son code et son message, et le panier reste tel qu'il était.
     */
    async ajouter(
      idPanier: string | null,
      demande: DemandeAjoutPanier,
      requestId: string,
    ): Promise<PanierModifie> {
      const actuelles = await lignesDe(idPanier);
      const cle = { produitId: demande.productId, varianteId: demande.variantId ?? null };
      const existante = actuelles.find(
        (ligne) => ligne.produitId === cle.produitId && ligne.varianteId === cle.varianteId,
      );
      const lignes = existante
        ? actuelles.map((ligne) =>
            ligne === existante ? { ...ligne, quantite: ligne.quantite + demande.quantity } : ligne,
          )
        : [
            ...actuelles,
            {
              id: genererIdLigne(),
              ...cle,
              quantite: demande.quantity,
              affichage: await lireAffichage(cle.produitId, demande.productSlug, requestId),
            },
          ];

      const validation = await valider(lignes, requestId);
      const anomalie = validation && trouverLigneValidee(validation, cle)?.anomalies[0];
      if (anomalie) {
        throw new ErreurApi(409, anomalie.code, anomalie.message, {
          productId: anomalie.produitId,
          variantId: anomalie.varianteId,
          ...anomalie.details,
        });
      }
      return enregistrerEtConvertir(idPanier ?? genererId(), lignes, validation);
    },

    /** Change la quantité ; une anomalie éventuelle s'affiche sur la ligne. */
    async modifierQuantite(
      idPanier: string | null,
      idLigne: string,
      quantite: number,
      requestId: string,
    ): Promise<PanierModifie> {
      const actuelles = await obtenirLignes(idPanier);
      if (!actuelles.some((ligne) => ligne.id === idLigne)) {
        throw erreurBff("LIGNE_PANIER_INTROUVABLE");
      }
      const lignes = actuelles.map((ligne) =>
        ligne.id === idLigne ? { ...ligne, quantite } : ligne,
      );
      return enregistrerEtConvertir(idPanier!, lignes, await valider(lignes, requestId));
    },

    async retirer(
      idPanier: string | null,
      idLigne: string,
      requestId: string,
    ): Promise<PanierModifie> {
      const actuelles = await obtenirLignes(idPanier);
      const lignes = actuelles.filter((ligne) => ligne.id !== idLigne);
      if (lignes.length === actuelles.length) throw erreurBff("LIGNE_PANIER_INTROUVABLE");
      return enregistrerEtConvertir(idPanier!, lignes, await valider(lignes, requestId));
    },
  };
}

export type ServicePanier = ReturnType<typeof creerServicePanier>;

// Seules les données survivent au rechargement à chaud de Vite (cf. sessions-client.ts).
const memoire = globalThis as { __loEntreesPaniers?: EntreesPaniers };
let serviceParDefaut: ServicePanier | undefined;

export function servicePanier(): ServicePanier {
  memoire.__loEntreesPaniers ??= new Map();
  serviceParDefaut ??= creerServicePanier({
    client: clientErp(),
    source: creerSourcePaniersMemoire({ entrees: memoire.__loEntreesPaniers }),
  });
  return serviceParDefaut;
}
