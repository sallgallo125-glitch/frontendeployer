/** Modèles du domaine delivery (02_API_CONTRACTS.md §5). */

export interface DeliveryZone {
  id: string;
  region: string;
  zoneLabel: string;
  etaText: string;
  expressAvailable: boolean;
  freeShippingThresholdXof: number;
}

export type DeliveryMethodCode = "STANDARD" | "EXPRESS" | "PICKUP";

export interface DeliveryMethod {
  id: string;
  code: DeliveryMethodCode;
  label: string;
  etaText: string;
  icon: string;
  hint: string;
}

export interface DeliveryStore {
  id: string;
  name: string;
  kind: "SIEGE" | "SHOWROOM";
  address: string;
  phone: string;
  hours: string;
  note: string;
  mapLeft: number;
  mapTop: number;
}

export interface DeliveryQuote {
  feeXof: number;
  freeShippingThresholdXof: number;
  etaText: string;
  weightSurchargeXof: number;
  freeShipping: boolean;
  totalXof: number;
  noticeText: string;
}
