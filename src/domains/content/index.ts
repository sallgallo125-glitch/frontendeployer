/** Domaine content — FAQ, pages légales, à propos, blog, newsletter et contact. */
export { contentApi } from "./api";
export {
  contentKeys,
  useFaqs,
  useLegalDocument,
  useBlogArticles,
  useBlogArticle,
  useNewsletterSubscription,
  useContactMessage,
} from "./hooks";
export { DEFAULT_LEGAL_SLUG, LEGAL_LINKS, CONTACT_SUBJECTS } from "./types";
export type {
  Faq,
  LegalDocument,
  LegalLink,
  BlogArticle,
  BlogArticleCard,
  SubmissionReceipt,
  ContactSubject,
} from "./types";
export { FaqPage } from "./pages/FaqPage";
export { LegalPage } from "./pages/LegalPage";
export { AboutPage } from "./pages/AboutPage";
export { BlogPage } from "./pages/BlogPage";
export { BlogArticlePage } from "./pages/BlogArticlePage";
export { ContactPage } from "./pages/ContactPage";
