import { apiClient } from "@/lib/api-client";

import {
  loyaltyChallengesSchema,
  loyaltyExchangeSchema,
  loyaltyHistorySchema,
  loyaltyMemberSchema,
  loyaltyMembershipReceiptSchema,
  loyaltyProgramSchema,
  loyaltyQrTokenSchema,
  loyaltyReferralsSchema,
  loyaltySimulationSchema,
  loyaltyVoucherSchema,
  type LoyaltyConversionValues,
  type LoyaltyMembershipValues,
  type LoyaltySimulationValues,
} from "./schemas";
import type {
  LoyaltyChallenges,
  LoyaltyExchange,
  LoyaltyHistory,
  LoyaltyMember,
  LoyaltyMembershipReceipt,
  LoyaltyProgram,
  LoyaltyQrToken,
  LoyaltyReferrals,
  LoyaltyShareNetwork,
  LoyaltySimulation,
  LoyaltyVoucher,
} from "./types";

interface Envelope<T> {
  data: T;
}

export const loyaltyApi = {
  getProgram: (): Promise<LoyaltyProgram> =>
    apiClient
      .get<Envelope<unknown>>("/v1/loyalty/program")
      .then((response) => loyaltyProgramSchema.parse(response.data)),

  simulate: (values: LoyaltySimulationValues): Promise<LoyaltySimulation> =>
    apiClient
      .post<Envelope<unknown>>("/v1/loyalty/simulations", values)
      .then((response) => loyaltySimulationSchema.parse(response.data)),

  join: (values: LoyaltyMembershipValues): Promise<LoyaltyMembershipReceipt> =>
    apiClient
      .post<Envelope<unknown>>("/v1/loyalty/memberships", values)
      .then((response) => loyaltyMembershipReceiptSchema.parse(response.data)),

  /* ---------- Espace membre (session requise) ---------- */

  getMember: (): Promise<LoyaltyMember> =>
    apiClient
      .get<Envelope<unknown>>("/v1/loyalty/me")
      .then((response) => loyaltyMemberSchema.parse(response.data)),

  getHistory: (): Promise<LoyaltyHistory> =>
    apiClient
      .get<Envelope<unknown>>("/v1/loyalty/me/movements")
      .then((response) => loyaltyHistorySchema.parse(response.data)),

  issueQr: (): Promise<LoyaltyQrToken> =>
    apiClient
      .post<Envelope<unknown>>("/v1/loyalty/me/qr", {})
      .then((response) => loyaltyQrTokenSchema.parse(response.data)),

  getExchange: (): Promise<LoyaltyExchange> =>
    apiClient
      .get<Envelope<unknown>>("/v1/loyalty/me/exchange")
      .then((response) => loyaltyExchangeSchema.parse(response.data)),

  convert: (values: LoyaltyConversionValues): Promise<LoyaltyVoucher> =>
    apiClient
      .post<Envelope<unknown>>("/v1/loyalty/me/conversions", values)
      .then((response) => loyaltyVoucherSchema.parse(response.data)),

  getReferrals: (): Promise<LoyaltyReferrals> =>
    apiClient
      .get<Envelope<unknown>>("/v1/loyalty/me/referrals")
      .then((response) => loyaltyReferralsSchema.parse(response.data)),

  share: (network: LoyaltyShareNetwork): Promise<LoyaltyReferrals> =>
    apiClient
      .post<Envelope<unknown>>("/v1/loyalty/me/shares", { network })
      .then((response) => loyaltyReferralsSchema.parse(response.data)),

  getChallenges: (): Promise<LoyaltyChallenges> =>
    apiClient
      .get<Envelope<unknown>>("/v1/loyalty/me/challenges")
      .then((response) => loyaltyChallengesSchema.parse(response.data)),
};
