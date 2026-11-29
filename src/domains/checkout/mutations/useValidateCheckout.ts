import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { getOrCreateCartId } from '@/domains/cart/utils/cartSession';
import type { CheckoutValidateInput, CheckoutValidationResult } from '@/types/checkout';

export function useValidateCheckout() {
  const queryClient = useQueryClient();
  const cartId = getOrCreateCartId();

  return useMutation({
    mutationFn: async (input: CheckoutValidateInput) => {
      const response = await apiClient<CheckoutValidationResult>('/api/v1/checkout/validate', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['checkout', cartId], data);
    },
  });
}
