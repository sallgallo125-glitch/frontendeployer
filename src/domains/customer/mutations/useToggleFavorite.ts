import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { FavoriteProduct } from "@/types/favorites";
import { showToast } from "@/components/ui/Toast";

export function useToggleFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ productId, favorite }: { productId: string; favorite: boolean }) => {
      const response = await apiClient<FavoriteProduct[]>(
        favorite ? "/api/v1/favorites" : `/api/v1/favorites/${productId}`,
        {
          method: favorite ? "POST" : "DELETE",
          ...(favorite ? { body: JSON.stringify({ productId }) } : {}),
        }
      );
      return response.data;
    },
    onSuccess: (favorites, variables) => {
      queryClient.setQueryData(["favorites"], { data: favorites });
      if (variables.favorite) {
        showToast('Produit ajouté aux favoris !', 'success');
      } else {
        showToast('Produit retiré des favoris', 'info');
      }
    },
    onError: () => {
      showToast('Erreur lors de la modification des favoris', 'error');
    },
  });
}