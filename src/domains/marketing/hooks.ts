import { useMutation, useQuery } from "@tanstack/react-query";

import { marketingApi } from "./api";
import type { ResellerApplicationValues } from "./schemas";

export const marketingKeys = {
  resellerProgram: ["marketing", "reseller-program"] as const,
};

/** Avantages et grille de remise du programme revendeur. */
export function useResellerProgram() {
  return useQuery({
    queryKey: marketingKeys.resellerProgram,
    queryFn: marketingApi.getResellerProgram,
    staleTime: 5 * 60_000,
  });
}

/** Candidature revendeur — POST /v1/marketing/reseller-applications. */
export function useResellerApplication() {
  return useMutation({
    mutationFn: (values: ResellerApplicationValues) =>
      marketingApi.submitResellerApplication(values),
  });
}
