/**
 * Tunnel de commande et suivi (contrat §7.3, §7.4). Pas de commande sans compte.
 *
 * - Récapitulatif : validation ERP du panier AVEC la destination, pour les frais
 *   et le total ; ce total revient tel quel en `totalAttendu`.
 * - Commande : `Idempotency-Key` fournie par le front (une par tentative) et
 *   rejouée à l'identique ; un délai dépassé ou une coupure est rejoué une fois
 *   ici avec la même clé (seul nouvel essai autorisé, REGLES §4).
 * - L'ERP décide des frais, du total, des statuts et de `annulable`.
 */
import type { PaymentMode } from "@/types/delivery";
import type {
  CheckoutDelivery,
  CheckoutSummary,
  OnlinePaymentMethod,
  Order,
  OrderStatus,
  OrderSummary,
  PlaceOrderRequest,
  PlacedOrder,
} from "@/types/order";

import { ErreurApi, erreurBff } from "../../common/errors/erreur-api";
import { DELAIS_ERP, type MetaPaginationErp } from "../../core/erp/client-erp";
import { configurationErp, type ConfigurationErp } from "../../core/erp/configuration-erp";
import { sessionsClient, type SessionsClient } from "../../core/session/sessions-client";
import { serviceAdresses, type ServiceAdresses } from "../comptes/adresses.service";
import { servicePaiement } from "../paiement/paiement.module";
import { serviceLivraison, type ServiceLivraison } from "../livraison/livraison.service";
import { convertirAnomalie, type AnomaliePanierErp } from "../panier/convertir-panier";
import {
  servicePanier,
  type LivraisonPanierErp,
  type ServicePanier,
} from "../panier/panier.service";
import {
  convertirCommande,
  convertirResumeCommande,
  type CommandeErp,
  type CommandeResumeErp,
} from "./convertir-commandes";
import {
  creerTentativesMemoire,
  type EntreesTentatives,
  type TentativesCommande,
} from "./tentatives-commande";

/** Échecs de transport après lesquels la commande a peut-être été créée : rejouer avec la même clé. */
const CODES_A_REJOUER = new Set(["ERP_DELAI_DEPASSE", "ERP_INDISPONIBLE"]);

const cheminCommande = (reference: string) => `/commandes/${encodeURIComponent(reference)}`;

/** `details` des refus de commande, au format du front (src/types/order.ts). */
function convertirRefus(erreur: unknown): unknown {
  if (!(erreur instanceof ErreurApi) || !erreur.details) return erreur;
  const details = erreur.details;
  const avec = (nouveaux: Record<string, unknown>) =>
    new ErreurApi(erreur.statut, erreur.code, erreur.message, nouveaux, erreur.requestId);

  if (erreur.code === "TOTAL_MODIFIE" && typeof details["totalActuel"] === "number") {
    return avec({ currentTotalXof: details["totalActuel"] });
  }
  if (erreur.code === "COMMANDE_INVALIDE" && Array.isArray(details["anomalies"])) {
    return avec({
      anomalies: (details["anomalies"] as AnomaliePanierErp[]).map(convertirAnomalie),
    });
  }
  if (erreur.code === "STOCK_INSUFFISANT" && typeof details["quantiteDemandee"] === "number") {
    // `produitId` désigne la première ligne du panier concernant ce produit ;
    // un ERP plus ancien ne l'envoie pas : productId et variantId restent alors absents.
    const identifiantsLigne =
      typeof details["produitId"] === "string"
        ? {
            productId: details["produitId"],
            variantId: typeof details["varianteId"] === "string" ? details["varianteId"] : null,
          }
        : {};
    return avec({
      articleId: details["articleId"],
      ...identifiantsLigne,
      requestedQuantity: details["quantiteDemandee"],
      availableQuantity:
        typeof details["quantiteDisponible"] === "number" ? details["quantiteDisponible"] : null,
    });
  }
  if (erreur.code === "ANNULATION_IMPOSSIBLE" && typeof details["statutActuel"] === "string") {
    return avec({ currentStatus: details["statutActuel"] });
  }
  return erreur;
}

async function relayer<T>(action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (erreur) {
    throw convertirRefus(erreur);
  }
}

export function creerServiceCommandes(dependances: {
  sessions: SessionsClient;
  panier: ServicePanier;
  adresses: ServiceAdresses;
  livraison: ServiceLivraison;
  configuration: () => Promise<ConfigurationErp>;
  tentatives: TentativesCommande;
  /** Moyens que le site sait encaisser ; aucun : EN_LIGNE n'est pas proposé. */
  moyensPaiementEnLigne: () => OnlinePaymentMethod[];
}) {
  const {
    sessions,
    panier,
    adresses,
    livraison,
    configuration,
    tentatives,
    moyensPaiementEnLigne,
  } = dependances;

  async function exigerLignes(idPanier: string | null) {
    const lignes = await panier.lignesACommander(idPanier);
    if (lignes.length === 0) throw erreurBff("PANIER_VIDE");
    return lignes;
  }

  /**
   * La validation ERP ne prend pas d'`adresseId` (OpenAPI 1.3.0) : on lui donne
   * la région et la zone de l'adresse choisie, lues dans le carnet de l'ERP.
   */
  async function destinationPourValidation(
    idSession: string,
    destination: CheckoutDelivery,
    requestId: string,
  ): Promise<LivraisonPanierErp> {
    if (destination.deliveryMode === "RETRAIT_BOUTIQUE") {
      return { mode: "RETRAIT_BOUTIQUE", boutiqueId: destination.storeId ?? "" };
    }
    const adresse = (await adresses.lister(idSession, requestId)).find(
      (candidate) => candidate.id === destination.addressId,
    );
    if (!adresse) {
      throw new ErreurApi(
        404,
        "ADRESSE_INTROUVABLE",
        "Cette adresse n'est plus dans votre carnet.",
        {
          addressId: destination.addressId ?? null,
        },
      );
    }
    return {
      mode: "LIVRAISON_DOMICILE",
      region: adresse.region,
      ...(adresse.deliveryZone ? { zoneLivraisonCode: adresse.deliveryZone.code } : {}),
    };
  }

  /** Modes acceptés par ce mode de livraison, actifs dans l'ERP, et encaissables par le site. */
  async function modesPaiement(
    destination: CheckoutDelivery,
    requestId: string,
  ): Promise<PaymentMode[]> {
    const [options, config] = await Promise.all([
      livraison.lireOptions(requestId),
      configuration(),
    ]);
    const acceptes =
      options.modes.find((mode) => mode.code === destination.deliveryMode)?.acceptedPaymentModes ??
      [];
    return acceptes.filter(
      (mode) =>
        config.commandes.modesPaiementActifs.includes(mode) &&
        (mode !== "EN_LIGNE" || moyensPaiementEnLigne().length > 0),
    );
  }

  return {
    async recapituler(
      idSession: string,
      idPanier: string | null,
      destination: CheckoutDelivery,
      requestId: string,
    ): Promise<CheckoutSummary> {
      await exigerLignes(idPanier);
      const [livraisonErp, paymentModes] = await Promise.all([
        destinationPourValidation(idSession, destination, requestId),
        modesPaiement(destination, requestId),
      ]);
      const { panier: cart, validation } = await panier.validerAvecLivraison(
        idPanier,
        livraisonErp,
        requestId,
      );
      return {
        cart,
        deliveryFeeXof: validation?.fraisLivraison ?? null,
        deliveryFeeToConfirm: validation?.fraisLivraisonAConfirmer ?? false,
        totalXof: validation?.total ?? 0,
        paymentModes,
        onlinePaymentMethods: paymentModes.includes("EN_LIGNE") ? moyensPaiementEnLigne() : [],
      };
    },

    async passer(
      idSession: string,
      idPanier: string | null,
      demande: PlaceOrderRequest,
      idempotencyKey: string | null,
      requestId: string,
    ): Promise<PlacedOrder> {
      // Même clé = même tentative : on renvoie le corps déjà envoyé, même si le
      // panier a été vidé entre-temps (réponse perdue après une commande créée).
      const cleTentative = idempotencyKey ? `${idSession}:${idempotencyKey}` : null;
      const corpsMemorise = cleTentative ? await tentatives.trouver(cleTentative) : null;
      const corps = corpsMemorise ?? {
        lignes: await exigerLignes(idPanier),
        livraison:
          demande.deliveryMode === "RETRAIT_BOUTIQUE"
            ? { mode: demande.deliveryMode, boutiqueId: demande.storeId }
            : { mode: demande.deliveryMode, adresseId: demande.addressId },
        modePaiement: demande.paymentMode,
        totalAttendu: demande.expectedTotal,
        ...(demande.note ? { noteClient: demande.note } : {}),
      };
      if (cleTentative && !corpsMemorise) await tentatives.enregistrer(cleTentative, corps);
      const creer = () =>
        sessions.appeler<CommandeErp>(idSession, {
          methode: "POST",
          chemin: "/commandes",
          corps,
          ...(idempotencyKey ? { idempotencyKey } : {}),
          requestId,
          delaiMs: DELAIS_ERP.creationCommande,
        });

      const reponse = await relayer(async () => {
        try {
          return await creer();
        } catch (erreur) {
          if (
            !(erreur instanceof ErreurApi) ||
            !CODES_A_REJOUER.has(erreur.code) ||
            !idempotencyKey
          ) {
            throw erreur;
          }
          // Créée ou non ? La même clé rend la réponse sûre : l'ERP renvoie la même commande.
          console.warn(`[BFF] ${requestId} création de commande rejouée après ${erreur.code}`);
          return creer();
        }
      });

      await panier.vider(idPanier);
      return { order: convertirCommande(reponse.data), replayed: reponse.rejeuIdempotent };
    },

    async lister(
      idSession: string,
      statut: OrderStatus | undefined,
      requestId: string,
      page?: number,
      limit?: number,
    ): Promise<{ commandes: OrderSummary[]; meta: MetaPaginationErp | null }> {
      const reponse = await sessions.appeler<CommandeResumeErp[]>(idSession, {
        chemin: "/commandes",
        query: { statut, page, limit },
        requestId,
      });
      return { commandes: reponse.data.map(convertirResumeCommande), meta: reponse.meta };
    },

    async obtenir(idSession: string, reference: string, requestId: string): Promise<Order> {
      const reponse = await sessions.appeler<CommandeErp>(idSession, {
        chemin: cheminCommande(reference),
        requestId,
      });
      return convertirCommande(reponse.data);
    },

    /** Idempotente côté ERP ; le bouton n'est proposé que si `cancellable`. */
    async annuler(
      idSession: string,
      reference: string,
      motif: string | undefined,
      requestId: string,
    ): Promise<Order> {
      const reponse = await relayer(() =>
        sessions.appeler<CommandeErp>(idSession, {
          methode: "POST",
          chemin: `${cheminCommande(reference)}/annulation`,
          corps: motif ? { motif } : {},
          requestId,
        }),
      );
      return convertirCommande(reponse.data);
    },
  };
}

export type ServiceCommandes = ReturnType<typeof creerServiceCommandes>;

// Seules les données survivent au rechargement à chaud de Vite (cf. sessions-client.ts).
const memoire = globalThis as { __loTentativesCommande?: EntreesTentatives };
let serviceParDefaut: ServiceCommandes | undefined;

export function serviceCommandes(): ServiceCommandes {
  memoire.__loTentativesCommande ??= new Map();
  serviceParDefaut ??= creerServiceCommandes({
    tentatives: creerTentativesMemoire({ entrees: memoire.__loTentativesCommande }),
    sessions: sessionsClient(),
    panier: servicePanier(),
    adresses: serviceAdresses(),
    livraison: serviceLivraison(),
    configuration: configurationErp,
    moyensPaiementEnLigne: () => servicePaiement().moyens(),
  });
  return serviceParDefaut;
}
