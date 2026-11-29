import { apiClient } from "@/lib/api-client";

import {
  organizationReceiptSchema,
  quoteDetailSchema,
  quoteListSchema,
  quoteRequestReceiptSchema,
  type OrganizationValues,
  type QuoteRequestValues,
} from "./schemas";
import type { OrganizationReceipt, QuoteDetail, QuoteRequestReceipt, QuoteSummary } from "./types";

interface Envelope<T> {
  data: T;
}

/** Appels du domaine b2b — uniquement les quatre endpoints contractuels. */
export const b2bApi = {
  createOrganization: (values: OrganizationValues): Promise<OrganizationReceipt> =>
    apiClient
      .post<Envelope<unknown>>("/v1/organizations", values)
      .then((response) => organizationReceiptSchema.parse(response.data)),

  createQuoteRequest: (values: QuoteRequestValues): Promise<QuoteRequestReceipt> =>
    apiClient
      .post<Envelope<unknown>>("/v1/quote-requests", values)
      .then((response) => quoteRequestReceiptSchema.parse(response.data)),

  getOrganizationQuotes: (organizationId: string): Promise<QuoteSummary[]> =>
    apiClient
      .get<Envelope<unknown>>(`/v1/organizations/${organizationId}/quotes`)
      .then((response) => quoteListSchema.parse(response.data)),

  getQuote: (quoteId: string): Promise<QuoteDetail> =>
    apiClient
      .get<Envelope<unknown>>(`/v1/quotes/${quoteId}`)
      .then((response) => quoteDetailSchema.parse(response.data)),
};
