/**
 * Domaine giftcard — contenu statique de la page Carte cadeau.
 * Les routes de la carte cadeau sont une extension du contrat, documentée
 * dans docs/contrats/lo-plus.md.
 */

export interface GiftCardAmount {
  id: string;
  amountXof: number;
  label: string;
  usage: string;
}

/**
 * Montants proposés d'un clic. Les bornes réelles (5 000 à 1 000 000 FCFA,
 * multiples de 1 000) viennent de GET /v1/gift-cards/config : le formulaire
 * accepte donc aussi tout montant libre compris entre ces bornes.
 */
export const GIFT_CARD_AMOUNTS: GiftCardAmount[] = [
  { id: "cd1", amountXof: 5000, label: "5 000", usage: "FCFA · le plus petit montant possible" },
  { id: "cd2", amountXof: 25000, label: "25 000", usage: "FCFA · accessoires et papeterie" },
  { id: "cd3", amountXof: 50000, label: "50 000", usage: "FCFA · casque, souris, disque dur" },
  { id: "cd4", amountXof: 100000, label: "100 000", usage: "FCFA · smartphone d'entrée de gamme" },
  {
    id: "cd5",
    amountXof: 500000,
    label: "500 000",
    usage: "FCFA · ordinateur portable ou console",
  },
  { id: "cd6", amountXof: 1000000, label: "1 000 000", usage: "FCFA · le montant maximum" },
];

/**
 * Options de remise proposées à l'écran. Chaque option se traduit par le
 * couple `format` / `deliveryChannel` attendu par POST /v1/gift-cards.
 */
export const GIFT_CARD_DELIVERY_OPTIONS = [
  {
    id: "DIGITAL_EMAIL",
    label: "Carte numérique envoyée par e-mail",
    format: "DIGITAL",
    deliveryChannel: "EMAIL",
  },
  {
    id: "DIGITAL_WHATSAPP",
    label: "Carte numérique envoyée par WhatsApp",
    format: "DIGITAL",
    deliveryChannel: "WHATSAPP",
  },
  {
    id: "PHYSICAL_SHOWROOM",
    label: "Carte physique à retirer en showroom",
    format: "PHYSICAL",
    deliveryChannel: "SHOWROOM",
  },
  {
    id: "PHYSICAL_HOME",
    label: "Carte physique livrée à domicile (+2 500 FCFA)",
    format: "PHYSICAL",
    deliveryChannel: "HOME",
  },
] as const;

export const GIFT_CARD_FORMATS = GIFT_CARD_DELIVERY_OPTIONS.map((option) => option.id) as [
  "DIGITAL_EMAIL",
  "DIGITAL_WHATSAPP",
  "PHYSICAL_SHOWROOM",
  "PHYSICAL_HOME",
];

export type GiftCardFormat = (typeof GIFT_CARD_DELIVERY_OPTIONS)[number]["id"];

export interface GiftCardCondition {
  id: string;
  question: string;
  answer: string;
}

export const GIFT_CARD_CONDITIONS: GiftCardCondition[] = [
  {
    id: "validite",
    question: "Quelle est la durée de validité ?",
    answer:
      "Douze mois à compter de son activation. La date d'expiration figure dans l'e-mail de confirmation et dans votre espace client.",
  },
  {
    id: "fractionnement",
    question: "La carte est-elle utilisable en plusieurs fois ?",
    answer:
      "Oui. Le solde restant reste disponible jusqu'à épuisement ou expiration, en ligne comme en showroom.",
  },
  {
    id: "cumul",
    question: "Peut-on la cumuler avec une promotion ?",
    answer:
      "Oui, la carte cadeau est un moyen de paiement : elle se cumule avec les promotions, les codes promo et les remises Lo+.",
  },
  {
    id: "securite",
    question: "Comment ma carte est-elle protégée ?",
    answer:
      "À chaque utilisation, le porteur donne son nom et les 4 derniers chiffres du téléphone de l'acheteur ou du bénéficiaire. Un code de confirmation par SMS est demandé pour une carte offerte, un achat d'au moins 100 000 FCFA ou un code saisi à la main. Vous pouvez suspendre votre carte à tout moment depuis votre espace client.",
  },
  {
    id: "remboursement",
    question: "Est-elle remboursable ?",
    answer:
      "Elle n'est ni remboursable ni échangeable contre des espèces, conformément à nos conditions générales de vente. En cas de perte d'une carte numérique, nous pouvons la réémettre sur justificatif d'achat.",
  },
];
