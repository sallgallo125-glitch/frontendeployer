import { useMutation, useQuery } from "@tanstack/react-query";

import { contentApi } from "./api";
import type { ContactValues, NewsletterValues } from "./schemas";

export const contentKeys = {
  faqs: ["content", "faqs"] as const,
  legal: (slug: string) => ["content", "legal", slug] as const,
  blogList: (category?: string) => ["content", "blog", "list", category ?? "all"] as const,
  blogArticle: (slug: string) => ["content", "blog", "detail", slug] as const,
};

/** FAQ publique — contenu peu volatil, on garde un cache long. */
export function useFaqs() {
  return useQuery({
    queryKey: contentKeys.faqs,
    queryFn: contentApi.getFaqs,
    staleTime: 5 * 60_000,
  });
}

/** Document légal courant (/legal/:slug). */
export function useLegalDocument(slug: string) {
  return useQuery({
    queryKey: contentKeys.legal(slug),
    queryFn: () => contentApi.getLegalDocument(slug),
    staleTime: 5 * 60_000,
    retry: false,
  });
}

/** Liste des articles du blog, filtrée côté serveur (mock MSW aujourd'hui). */
export function useBlogArticles(category?: string) {
  return useQuery({
    queryKey: contentKeys.blogList(category),
    queryFn: () => contentApi.getBlogArticles(category),
    staleTime: 5 * 60_000,
  });
}

/** Article complet (/blog/:slug). */
export function useBlogArticle(slug: string) {
  return useQuery({
    queryKey: contentKeys.blogArticle(slug),
    queryFn: () => contentApi.getBlogArticle(slug),
    staleTime: 5 * 60_000,
    retry: false,
  });
}

/** Inscription newsletter — POST /newsletter. */
export function useNewsletterSubscription() {
  return useMutation({
    mutationFn: (values: NewsletterValues) => contentApi.subscribeNewsletter(values),
  });
}

/** Envoi d'un message de contact — POST /contact. */
export function useContactMessage() {
  return useMutation({
    mutationFn: (values: ContactValues) => contentApi.sendContactMessage(values),
  });
}
