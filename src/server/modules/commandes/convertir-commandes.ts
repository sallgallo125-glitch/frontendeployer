/**
 * Commandes ERP → contrat du front (src/types/order.ts). Renommage pur :
 * montants, statuts et `annulable` sont ceux de l'ERP.
 */
import type { Order, OrderSummary } from "@/types/order";

import type { components } from "../../shared/erp-types/ecommerce";

type Schemas = components["schemas"];
export type CommandeErp = Schemas["CommandeDto"];
export type CommandeResumeErp = Schemas["CommandeResumeDto"];
type BoutiqueErp = Schemas["BoutiqueRetraitDto"];

export function convertirResumeCommande(commande: CommandeResumeErp): OrderSummary {
  return {
    id: commande.id,
    reference: commande.reference,
    status: commande.statut,
    paymentStatus: commande.statutPaiement,
    createdAt: commande.dateCreation,
    totalXof: commande.total,
    itemCount: commande.nombreArticles,
    deliveryMode: commande.modeLivraison,
    cancellable: commande.annulable,
  };
}

function convertirBoutique(boutique: BoutiqueErp) {
  return {
    id: boutique.id,
    code: boutique.code,
    name: boutique.nom,
    address: boutique.adresse,
    city: boutique.ville,
    phone: boutique.telephone,
    openingHours: boutique.horaires,
    preparationHours: boutique.delaiPreparationHeures,
  };
}

export function convertirCommande(commande: CommandeErp): Order {
  const adresse = commande.livraison.adresse;
  return {
    ...convertirResumeCommande(commande),
    paymentMode: commande.modePaiement,
    updatedAt: commande.dateMiseAJour,
    lines: commande.lignes.map((ligne) => ({
      productId: ligne.produitId,
      variantId: ligne.varianteId,
      sku: ligne.codeArticle,
      productName: ligne.designation,
      variantLabel: ligne.libelleVariante,
      quantity: ligne.quantite,
      unitPriceXof: ligne.prixUnitaire,
      lineTotalXof: ligne.montant,
    })),
    subtotalXof: commande.sousTotal,
    deliveryFeeXof: commande.fraisLivraison,
    deliveryFeeToConfirm: commande.fraisLivraisonAConfirmer,
    onlinePaymentAmountXof: commande.montantAPayerEnLigne,
    onlinePaymentDeadline: commande.paiementEnLigneAvant,
    delivery: {
      mode: commande.livraison.mode,
      feeXof: commande.livraison.fraisLivraison,
      address: adresse
        ? {
            recipient: adresse.destinataire,
            phone: adresse.telephone,
            region: adresse.region,
            deliveryZone: adresse.zoneLivraison
              ? { code: adresse.zoneLivraison.code, name: adresse.zoneLivraison.libelle }
              : null,
            city: adresse.ville,
            district: adresse.commune,
            street: adresse.adresse,
            instructions: adresse.indications,
          }
        : null,
      store: commande.livraison.boutique ? convertirBoutique(commande.livraison.boutique) : null,
    },
    note: commande.noteClient,
    history: commande.historique.map((evenement) => ({
      status: evenement.statut,
      date: evenement.date,
      comment: evenement.commentaire,
    })),
  };
}
