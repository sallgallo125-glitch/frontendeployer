import { apiClient } from "@/lib/api-client";

import {
  resellerCartSchema,
  resellerCatalogueSchema,
  resellerCreditLineSchema,
  resellerCreditRequestReceiptSchema,
  resellerInvoiceListSchema,
  resellerOrderListSchema,
  resellerOrderReceiptSchema,
  resellerOrderSchema,
  type CreditLineRequestValues,
  type ResellerOrderFormValues,
} from "./schemas";
import { resellerProfileSchema } from "./schemas";
import type {
  ResellerCart,
  ResellerCreditLine,
  ResellerCreditRequestReceipt,
  ResellerInvoice,
  ResellerOrder,
  ResellerOrderReceipt,
  ResellerProduct,
  ResellerProfile,
} from "./types";
import { RESELLER_CART_ID } from "./types";

interface Envelope<T> {
  data: T;
}

/** Appels du domaine reseller — uniquement les endpoints simulés existants. */
export const resellerApi = {
  getProfile: (): Promise<ResellerProfile> =>
    apiClient
      .get<Envelope<unknown>>("/v1/reseller/profile")
      .then((response) => resellerProfileSchema.parse(response.data)),

  getCatalogue: (filtres: { category?: string; q?: string }): Promise<ResellerProduct[]> =>
    apiClient
      .get<Envelope<unknown>>("/v1/products", {
        query: {
          ...(filtres.category ? { category: filtres.category } : {}),
          ...(filtres.q ? { q: filtres.q } : {}),
        },
      })
      .then((response) => resellerCatalogueSchema.parse(response.data)),

  getCart: (): Promise<ResellerCart> =>
    apiClient
      .get<Envelope<unknown>>(`/v1/cart/${RESELLER_CART_ID}`)
      .then((response) => resellerCartSchema.parse(response.data)),

  addCartItem: (payload: { productId: string; quantity: number }): Promise<ResellerCart> =>
    apiClient
      .post<Envelope<unknown>>(`/v1/cart/${RESELLER_CART_ID}/items`, payload)
      .then((response) => resellerCartSchema.parse(response.data)),

  updateCartItem: (payload: { itemId: string; quantity: number }): Promise<ResellerCart> =>
    apiClient
      .patch<Envelope<unknown>>(`/v1/cart/${RESELLER_CART_ID}/items/${payload.itemId}`, {
        quantity: payload.quantity,
      })
      .then((response) => resellerCartSchema.parse(response.data)),

  removeCartItem: (itemId: string): Promise<ResellerCart> =>
    apiClient
      .delete<Envelope<unknown>>(`/v1/cart/${RESELLER_CART_ID}/items/${itemId}`)
      .then((response) => resellerCartSchema.parse(response.data)),

  createOrder: (values: ResellerOrderFormValues): Promise<ResellerOrderReceipt> =>
    apiClient
      .post<Envelope<unknown>>("/v1/reseller/orders", { cartId: RESELLER_CART_ID, ...values })
      .then((response) => resellerOrderReceiptSchema.parse(response.data)),

  getOrders: (): Promise<ResellerOrder[]> =>
    apiClient
      .get<Envelope<unknown>>("/v1/reseller/orders")
      .then((response) => resellerOrderListSchema.parse(response.data)),

  getOrder: (id: string): Promise<ResellerOrder> =>
    apiClient
      .get<Envelope<unknown>>(`/v1/reseller/orders/${id}`)
      .then((response) => resellerOrderSchema.parse(response.data)),

  getInvoices: (): Promise<ResellerInvoice[]> =>
    apiClient
      .get<Envelope<unknown>>("/v1/reseller/invoices")
      .then((response) => resellerInvoiceListSchema.parse(response.data)),

  getCreditLine: (): Promise<ResellerCreditLine> =>
    apiClient
      .get<Envelope<unknown>>("/v1/reseller/credit-line")
      .then((response) => resellerCreditLineSchema.parse(response.data)),

  requestCreditLine: (values: CreditLineRequestValues): Promise<ResellerCreditRequestReceipt> =>
    apiClient
      .post<Envelope<unknown>>("/v1/reseller/credit-line-requests", values)
      .then((response) => resellerCreditRequestReceiptSchema.parse(response.data)),
};
