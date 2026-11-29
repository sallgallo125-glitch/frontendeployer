/** Domaine b2b — inscription organisation, demande et suivi de devis. */
export { b2bApi } from "./api";
export {
  b2bKeys,
  useCreateOrganization,
  useCreateQuoteRequest,
  useOrganizationQuotes,
  useQuote,
} from "./hooks";
export {
  organizationSchema,
  quoteRequestSchema,
  type OrganizationValues,
  type QuoteRequestValues,
} from "./schemas";
export { ORGANIZATION_TYPES, QUOTE_REQUEST_TYPES, QUOTE_STATUS_LABELS } from "./types";
export type {
  OrganizationReceipt,
  OrganizationType,
  QuoteDetail,
  QuoteItem,
  QuoteRequestReceipt,
  QuoteRequestType,
  QuoteSummary,
} from "./types";
export {
  OrganizationSessionProvider,
  useOrganizationSession,
  type OrganizationSession,
} from "./organization-session";
export { OrganizationRegistrationForm } from "./components/OrganizationRegistrationForm";
export { QuoteRequestForm } from "./components/QuoteRequestForm";
export { OrganizationSessionPanel } from "./components/OrganizationSessionPanel";
export { QuoteList } from "./components/QuoteList";
export { QuoteDetailCard } from "./components/QuoteDetailCard";
export { B2bPage } from "./pages/B2bPage";
export { QuoteRequestPage } from "./pages/QuoteRequestPage";
export { B2bQuotesSpacePage } from "./pages/B2bQuotesSpacePage";
