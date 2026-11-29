import { apiClient } from "@/lib/api-client";

import {
  deliveryMethodSchema,
  deliveryQuoteSchema,
  deliveryStoreSchema,
  deliveryZoneSchema,
  orderTrackingSchema,
  type OrderTracking,
  type OrderTrackingValues,
  type DeliveryQuoteValues,
} from "./schemas";
import type { DeliveryMethod, DeliveryQuote, DeliveryStore, DeliveryZone } from "./types";

interface Envelope<T> {
  data: T;
}

export const deliveryApi = {
  getZones: (): Promise<DeliveryZone[]> =>
    apiClient
      .get<Envelope<unknown>>("/v1/delivery/zones")
      .then((response) => deliveryZoneSchema.array().parse(response.data)),

  getMethods: (): Promise<DeliveryMethod[]> =>
    apiClient
      .get<Envelope<unknown>>("/v1/delivery/methods")
      .then((response) => deliveryMethodSchema.array().parse(response.data)),

  getStores: (): Promise<DeliveryStore[]> =>
    apiClient
      .get<Envelope<unknown>>("/v1/delivery/stores")
      .then((response) => deliveryStoreSchema.array().parse(response.data)),

  quote: (values: DeliveryQuoteValues): Promise<DeliveryQuote> =>
    apiClient
      .post<Envelope<unknown>>("/v1/delivery/quote", values)
      .then((response) => deliveryQuoteSchema.parse(response.data)),

  /** Suivi public d'une commande : numéro + téléphone du client (anti-énumération). */
  track: (values: OrderTrackingValues): Promise<OrderTracking> =>
    apiClient
      .post<Envelope<unknown>>("/v1/delivery/tracking", values)
      .then((response) => orderTrackingSchema.parse(response.data)),
};
