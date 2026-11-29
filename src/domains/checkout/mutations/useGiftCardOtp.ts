import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { GiftCardOtpResult } from "@/types/checkout";

/** Envoi du code de confirmation d'une carte cadeau au paiement (SMS simulé). */
export function useGiftCardOtp() {
  return useMutation({
    mutationFn: async (code: string) => {
      const response = await apiClient<GiftCardOtpResult>("/api/v1/checkout/gift-card-otp", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      return response.data;
    },
  });
}
