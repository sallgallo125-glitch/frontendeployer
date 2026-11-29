/** Libellés français des rubriques d'exploitation (affichage uniquement, aucune règle métier). */

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Paiement en attente",
  PAID: "Payée",
  PREPARING: "En préparation",
  SHIPPED: "Expédiée",
  DELIVERED: "Livrée",
  RETURN_REQUESTED: "Retour demandé",
  CANCELLED: "Annulée",
};

export const ORDER_STATUS_TONES: Record<string, string> = {
  PENDING_PAYMENT: "ko",
  PAID: "ok",
  PREPARING: "att",
  SHIPPED: "att",
  DELIVERED: "ok",
  RETURN_REQUESTED: "att",
  CANCELLED: "ko",
};

export const STOCK_STATE_LABELS: Record<string, string> = {
  OUT: "Rupture",
  LOW: "Stock bas",
  OK: "En stock",
};

export const STOCK_STATE_TONES: Record<string, string> = { OUT: "ko", LOW: "att", OK: "ok" };

export const SAV_STATUS_LABELS: Record<string, string> = {
  DIAGNOSTIC: "Diagnostic",
  WAITING_PART: "Pièce commandée",
  QUOTE_SENT: "Devis envoyé",
  REPAIRING: "En réparation",
  READY: "Prêt à restituer",
  CLOSED: "Clôturé",
};

export const SAV_STATUS_TONES: Record<string, string> = {
  DIAGNOSTIC: "att",
  WAITING_PART: "att",
  QUOTE_SENT: "att",
  REPAIRING: "att",
  READY: "ok",
  CLOSED: "ok",
};

export const REVIEW_STATUS_LABELS: Record<string, string> = {
  PENDING: "À modérer",
  PUBLISHED: "Publié",
  HIDDEN: "Masqué",
};

export const REVIEW_STATUS_TONES: Record<string, string> = {
  PENDING: "att",
  PUBLISHED: "ok",
  HIDDEN: "ko",
};

export const CAMPAIGN_STATUS_LABELS: Record<string, string> = {
  RUNNING: "Diffusée",
  SCHEDULED: "Programmée",
  ARCHIVED: "Archivée",
};

export const CAMPAIGN_STATUS_TONES: Record<string, string> = {
  RUNNING: "ok",
  SCHEDULED: "att",
  ARCHIVED: "ko",
};

export const NOTIFICATION_CHANNEL_LABELS: Record<string, string> = {
  WHATSAPP: "WhatsApp",
  SMS: "SMS",
  EMAIL: "E-mail",
  PUSH: "Notification push",
};

export const NOTIFICATION_STATUS_LABELS: Record<string, string> = {
  SENT: "Envoyée",
  SCHEDULED: "Programmée",
  AUTOMATIC: "Automatique",
  DRAFT: "Brouillon",
};

export const NOTIFICATION_STATUS_TONES: Record<string, string> = {
  SENT: "ok",
  SCHEDULED: "att",
  AUTOMATIC: "ok",
  DRAFT: "ko",
};

export const USER_ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrateur",
  CATALOG: "Gestionnaire catalogue",
  SALES: "Commercial",
  SUPPORT: "Technicien SAV",
  DELIVERY: "Livreur",
  ACCOUNTING: "Comptable",
};

export const USER_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Actif",
  SUSPENDED: "Suspendu",
  INVITED: "Invitation envoyée",
};

export const USER_STATUS_TONES: Record<string, string> = {
  ACTIVE: "ok",
  SUSPENDED: "ko",
  INVITED: "att",
};

export const PERMISSION_LABELS: Record<string, string> = {
  FULL: "Total",
  READ: "Lecture",
  NONE: "Aucun",
};

export const PERMISSION_TONES: Record<string, string> = { FULL: "ok", READ: "att", NONE: "ko" };

export const TREND_LABELS: Record<string, string> = {
  UP: "↗ en hausse",
  DOWN: "↘ en baisse",
  FLAT: "→ stable",
};

export const formatPercent = (value: number, digits = 1) =>
  `${value.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits })} %`;

export const formatCount = (value: number) => value.toLocaleString("fr-FR");
