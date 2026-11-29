/** Modèles du domaine content (contrats 02_API_CONTRACTS.md §8). */

export interface Faq {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export interface LegalDocument {
  slug: string;
  title: string;
  bodyHtml: string;
  updatedAt: string;
}

/**
 * Carte d'article de blog. Champs figés par le contrat : id, slug, title,
 * excerpt, coverUrl, publishedAt. `category` et `readingMinutes` sont des
 * extensions nécessaires au design du prototype (tag + temps de lecture) et
 * sont optionnelles pour rester compatibles avec un backend qui ne les
 * fournirait pas encore.
 */
export interface BlogArticleCard {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string;
  publishedAt: string;
  category?: string | undefined;
  readingMinutes?: number | undefined;
}

/** Article complet servi par GET /content/blog/:slug (corps HTML inclus). */
export interface BlogArticle extends BlogArticleCard {
  bodyHtml: string;
}

/** Réponse commune de POST /newsletter et POST /contact. */
export interface SubmissionReceipt {
  status: string;
}

/** Documents légaux exposés par la navigation horizontale de /legal. */
export interface LegalLink {
  slug: string;
  label: string;
}

export const LEGAL_LINKS: readonly LegalLink[] = [
  { slug: "confidentialite", label: "Confidentialité" },
  { slug: "cookies", label: "Cookies" },
  { slug: "retour", label: "Retour et remboursement" },
  { slug: "livraison", label: "Livraison" },
  { slug: "garantie", label: "Garantie" },
  { slug: "retractation", label: "Droit de rétractation" },
  { slug: "cgv", label: "CGU / CGV" },
  { slug: "mentions-legales", label: "Mentions légales" },
] as const;

export const DEFAULT_LEGAL_SLUG = "confidentialite";

/** Objets proposés dans le formulaire de contact (prototype v5, page Contact). */
export const CONTACT_SUBJECTS = [
  "Demande de devis",
  "Question produit",
  "Service après-vente",
  "Devenir revendeur",
  "Marché public / appel d'offres",
  "Autre",
] as const;

export type ContactSubject = (typeof CONTACT_SUBJECTS)[number];
