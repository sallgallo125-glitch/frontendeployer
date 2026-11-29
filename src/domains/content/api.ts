import { apiClient } from "@/lib/api-client";

import {
  blogArticleListSchema,
  blogArticleSchema,
  faqListSchema,
  legalDocumentSchema,
  submissionReceiptSchema,
  type ContactValues,
  type NewsletterValues,
} from "./schemas";
import type { BlogArticle, BlogArticleCard, Faq, LegalDocument, SubmissionReceipt } from "./types";

interface Envelope<T> {
  data: T;
}

export const contentApi = {
  getFaqs: (): Promise<Faq[]> =>
    apiClient
      .get<Envelope<unknown>>("/v1/content/faqs")
      .then((response) => faqListSchema.parse(response.data)),

  getLegalDocument: (slug: string): Promise<LegalDocument> =>
    apiClient
      .get<Envelope<unknown>>(`/v1/content/legal/${slug}`)
      .then((response) => legalDocumentSchema.parse(response.data)),

  getBlogArticles: (category?: string): Promise<BlogArticleCard[]> =>
    apiClient
      .get<Envelope<unknown>>("/v1/content/blog", {
        ...(category ? { query: { category } } : {}),
      })
      .then((response) => blogArticleListSchema.parse(response.data)),

  getBlogArticle: (slug: string): Promise<BlogArticle> =>
    apiClient
      .get<Envelope<unknown>>(`/v1/content/blog/${slug}`)
      .then((response) => blogArticleSchema.parse(response.data)),

  subscribeNewsletter: (values: NewsletterValues): Promise<SubmissionReceipt> =>
    apiClient
      .post<Envelope<unknown>>("/v1/newsletter", values)
      .then((response) => submissionReceiptSchema.parse(response.data)),

  sendContactMessage: (values: ContactValues): Promise<SubmissionReceipt> =>
    apiClient
      .post<Envelope<unknown>>("/v1/contact", values)
      .then((response) => submissionReceiptSchema.parse(response.data)),
};
