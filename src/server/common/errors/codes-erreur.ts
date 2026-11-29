/**
 * Catalogue **fermé** des codes d'erreur propres au BFF : code → statut HTTP
 * et message par défaut. Un nouveau code s'ajoute ici d'abord.
 *
 * Les codes venus de l'ERP (`TOTAL_MODIFIE`, `COMPTE_VERROUILLE`…) ne sont
 * pas listés : ils sont relayés tels quels au front.
 * Voir docs/back/REGLES-BACKEND-SITE.md §5.
 */
export const CODES_ERREUR_BFF = {
  VALIDATION_INVALIDE: {
    statut: 400,
    message: "Certains champs sont invalides.",
  },
  CLIENT_NON_AUTHENTIFIE: {
    statut: 401,
    message: "Connectez-vous pour continuer.",
  },
  SESSION_INVALIDE: {
    statut: 401,
    message: "Votre session a expiré. Reconnectez-vous.",
  },
  LIGNE_PANIER_INTROUVABLE: {
    statut: 404,
    message: "Cette ligne n'est plus dans votre panier.",
  },
  PANIER_VIDE: {
    statut: 422,
    message: "Votre panier est vide : ajoutez un produit avant de commander.",
  },
  SIGNATURE_WEBHOOK_INVALIDE: {
    statut: 401,
    message: "Signature du webhook absente, invalide ou expirée.",
  },
  PRESTATAIRE_INCONNU: {
    statut: 404,
    message: "Prestataire de paiement inconnu ou non configuré.",
  },
  SESSION_PAIEMENT_INTROUVABLE: {
    statut: 404,
    message: "Session de paiement inconnue ou expirée.",
  },
  PAIEMENT_IMPOSSIBLE: {
    statut: 409,
    message: "Cette commande ne peut pas être payée en ligne.",
  },
  ORIGINE_REFUSEE: {
    statut: 403,
    message: "Requête refusée : origine non autorisée.",
  },
  ERREUR_INTERNE: {
    statut: 500,
    message: "Une erreur inattendue est survenue. Réessayez dans un instant.",
  },
  ERP_REPONSE_INVALIDE: {
    statut: 502,
    message: "Le service est momentanément indisponible. Réessayez dans un instant.",
  },
  ERP_INDISPONIBLE: {
    statut: 503,
    message: "Le service est momentanément indisponible. Réessayez dans un instant.",
  },
  PAIEMENT_EN_LIGNE_INDISPONIBLE: {
    statut: 503,
    message: "Le paiement en ligne est momentanément indisponible.",
  },
  MOYEN_PAIEMENT_INDISPONIBLE: {
    statut: 409,
    message: "Ce moyen de paiement n'est pas disponible. Choisissez-en un autre.",
  },
  PRESTATAIRE_PAIEMENT_INDISPONIBLE: {
    statut: 502,
    message: "Le service de paiement ne répond pas. Réessayez dans un instant.",
  },
  PAIEMENT_NON_CONFIRME: {
    statut: 409,
    message: "Le prestataire ne confirme pas ce paiement.",
  },
  NOTIFICATION_ILLISIBLE: {
    statut: 422,
    message: "Notification du prestataire de paiement non reconnue.",
  },
  BFF_NON_CONFIGURE: {
    statut: 503,
    message: "Le service est momentanément indisponible. Réessayez dans un instant.",
  },
  ERP_DELAI_DEPASSE: {
    statut: 504,
    message: "Le service met trop de temps à répondre. Réessayez dans un instant.",
  },
} as const satisfies Record<string, { statut: number; message: string }>;

export type CodeErreurBff = keyof typeof CODES_ERREUR_BFF;
