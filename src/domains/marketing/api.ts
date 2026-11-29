import { apiClient } from "@/lib/api-client";

import {
  resellerApplicationReceiptSchema,
  resellerProgramSchema,
  type ResellerApplicationValues,
} from "./schemas";
import type { ResellerApplicationReceipt, ResellerProgram } from "./types";

interface Envelope<T> {
  data: T;
}

export const marketingApi = {
  getResellerProgram: (): Promise<ResellerProgram> =>
    apiClient
      .get<Envelope<unknown>>("/v1/marketing/reseller-program")
      .then((response) => resellerProgramSchema.parse(response.data)),

  submitResellerApplication: (
    values: ResellerApplicationValues,
  ): Promise<ResellerApplicationReceipt> =>
    apiClient
      .post<Envelope<unknown>>("/v1/marketing/reseller-applications", values)
      .then((response) => resellerApplicationReceiptSchema.parse(response.data)),
};
