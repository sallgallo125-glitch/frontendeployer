import { z } from "zod";

import { apiClient } from "@/lib/api-client";

import { GIFT_CARD_DELIVERY_OPTIONS } from "./data";
import {
  giftCardBalanceSchema,
  giftCardConfigSchema,
  giftCardOrderSchema,
  myGiftCardSchema,
  type GiftCardReactivationValues,
  type GiftCardValues,
} from "./schemas";
import type { GiftCardBalance, GiftCardConfig, GiftCardOrder, MyGiftCard } from "./types";

interface Envelope<T> {
  data: T;
}

/** Traduit l'option choisie à l'écran en couple format / canal du contrat. */
function toContractPayload(values: GiftCardValues) {
  const option =
    GIFT_CARD_DELIVERY_OPTIONS.find((item) => item.id === values.format) ??
    GIFT_CARD_DELIVERY_OPTIONS[0];
  return {
    amountXof: values.amountXof,
    format: option.format,
    deliveryChannel: option.deliveryChannel,
    beneficiaryName: values.recipient,
    buyerName: values.buyerName,
    buyerPhone: values.buyerPhone,
    sendDate: values.sendDate,
    message: values.message,
  };
}

const cardPath = (id: string) => `/v1/gift-cards/mine/${encodeURIComponent(id)}`;

export const giftCardApi = {
  getConfig: (): Promise<GiftCardConfig> =>
    apiClient
      .get<Envelope<unknown>>("/v1/gift-cards/config")
      .then((response) => giftCardConfigSchema.parse(response.data)),

  create: (values: GiftCardValues): Promise<GiftCardOrder> =>
    apiClient
      .post<Envelope<unknown>>("/v1/gift-cards", toContractPayload(values))
      .then((response) => giftCardOrderSchema.parse(response.data)),

  getBalance: (code: string): Promise<GiftCardBalance> =>
    apiClient
      .get<Envelope<unknown>>(`/v1/gift-cards/${encodeURIComponent(code.trim())}/balance`)
      .then((response) => giftCardBalanceSchema.parse(response.data)),

  /* ---------- Cartes du client connecté ---------- */

  getMine: (): Promise<MyGiftCard[]> =>
    apiClient
      .get<Envelope<unknown>>("/v1/gift-cards/mine")
      .then((response) => z.array(myGiftCardSchema).parse(response.data)),

  suspend: (id: string): Promise<MyGiftCard> =>
    apiClient
      .post<Envelope<unknown>>(`${cardPath(id)}/suspension`, {})
      .then((response) => myGiftCardSchema.parse(response.data)),

  reactivate: (id: string, values: GiftCardReactivationValues): Promise<MyGiftCard> =>
    apiClient
      .post<Envelope<unknown>>(`${cardPath(id)}/reactivation`, values)
      .then((response) => myGiftCardSchema.parse(response.data)),
};
