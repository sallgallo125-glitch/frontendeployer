/** Domaine marketing — programme revendeur et candidatures partenaires. */
export { marketingApi } from "./api";
export { marketingKeys, useResellerProgram, useResellerApplication } from "./hooks";
export { resellerApplicationSchema, type ResellerApplicationValues } from "./schemas";
export { RESELLER_CATEGORIES } from "./types";
export type {
  ResellerBenefit,
  ResellerTier,
  ResellerProgram,
  ResellerApplicationReceipt,
  ResellerCategory,
} from "./types";
export { ResellerApplicationForm } from "./components/ResellerApplicationForm";
export { ResellerPage } from "./pages/ResellerPage";
