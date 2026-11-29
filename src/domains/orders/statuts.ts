import type { OnlinePaymentMethod, OrderStatus, PaymentStatus } from "@/types/order";
import type { PaymentMode } from "@/types/delivery";

/** Libellés d'affichage des statuts de l'ERP (aucune règle métier ici). */
export const STATUTS_COMMANDE: Record<OrderStatus, { label: string; ton: string }> = {
  EN_ATTENTE_PAIEMENT: { label: "En attente de paiement", ton: "or" },
  PAIEMENT_A_VERIFIER: { label: "Paiement en vérification", ton: "or" },
  EN_ATTENTE_CONFIRMATION: { label: "En attente de confirmation", ton: "or" },
  CONFIRMEE: { label: "Confirmée", ton: "bleu" },
  EN_PREPARATION: { label: "En préparation", ton: "bleu" },
  PRETE_POUR_RETRAIT: { label: "Prête pour le retrait", ton: "vert" },
  EXPEDIEE: { label: "Expédiée", ton: "bleu" },
  LIVREE: { label: "Livrée", ton: "vert" },
  ANNULEE: { label: "Annulée", ton: "rouge" },
  EXPIREE: { label: "Expirée", ton: "gris" },
};

export const STATUTS_PAIEMENT: Record<PaymentStatus, string> = {
  EN_ATTENTE: "Paiement en attente",
  A_VERIFIER: "Paiement en vérification",
  PAYEE: "Payée",
  ECHOUEE: "Paiement échoué",
  REMBOURSEE: "Remboursée",
};

export const MODES_PAIEMENT: Record<PaymentMode, { label: string; aide: string }> = {
  A_LA_LIVRAISON: {
    label: "Paiement à la livraison",
    aide: "Vous réglez le livreur à la réception.",
  },
  EN_BOUTIQUE: { label: "Paiement en boutique", aide: "Vous réglez à la caisse lors du retrait." },
  EN_LIGNE: { label: "Paiement en ligne", aide: "Wave ou Orange Money." },
};

/** Moyens de paiement en ligne : chacun mène à la page de son prestataire (QR code). */
export const MOYENS_PAIEMENT_EN_LIGNE: Record<
  OnlinePaymentMethod,
  { label: string; aide: string }
> = {
  WAVE: {
    label: "Wave",
    aide: "Scannez le QR code avec l'application Wave, ou ouvrez-la sur votre téléphone.",
  },
  ORANGE_MONEY: {
    label: "Orange Money",
    aide: "Scannez le QR code avec Max it ou Orange Money, ou payez depuis votre téléphone.",
  },
};

/** Statut inconnu (évolution du contrat) : on affiche le code tel quel. */
export function statutCommande(statut: string) {
  return STATUTS_COMMANDE[statut as OrderStatus] ?? { label: statut, ton: "gris" };
}
