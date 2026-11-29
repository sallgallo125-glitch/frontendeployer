import { useMutation, useQuery } from "@tanstack/react-query";

import { b2bApi } from "./api";
import type { OrganizationValues, QuoteRequestValues } from "./schemas";

export const b2bKeys = {
  quotes: (organizationId: string) => ["b2b", "organizations", organizationId, "quotes"] as const,
  quote: (quoteId: string) => ["b2b", "quotes", quoteId] as const,
};

/** Inscription organisation — POST /v1/organizations (retourne toujours PENDING). */
export function useCreateOrganization() {
  return useMutation({
    mutationFn: (values: OrganizationValues) => b2bApi.createOrganization(values),
  });
}

/** Demande de devis — POST /v1/quote-requests. */
export function useCreateQuoteRequest() {
  return useMutation({
    mutationFn: (values: QuoteRequestValues) => b2bApi.createQuoteRequest(values),
  });
}

/** Devis d'une organisation — GET /v1/organizations/:id/quotes. */
export function useOrganizationQuotes(organizationId: string | null) {
  return useQuery({
    queryKey: b2bKeys.quotes(organizationId ?? "none"),
    queryFn: () => b2bApi.getOrganizationQuotes(organizationId!),
    enabled: Boolean(organizationId),
  });
}

/** Détail d'un devis — GET /v1/quotes/:id. */
export function useQuote(quoteId: string | null) {
  return useQuery({
    queryKey: b2bKeys.quote(quoteId ?? "none"),
    queryFn: () => b2bApi.getQuote(quoteId!),
    enabled: Boolean(quoteId),
  });
}
