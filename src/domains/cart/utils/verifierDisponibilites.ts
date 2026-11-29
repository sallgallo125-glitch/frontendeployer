import type { CartItem } from '@/types/cart';
import type { ProductAvailability } from '@/types/catalog';
import type { ApiResponse } from '@/lib/api-client';

export type DemanderDisponibilites = (corps: {
  items: { productId: string; variantId?: string }[];
}) => Promise<ApiResponse<ProductAvailability[]>>;

/** Une seule requête groupée pour les lignes du panier ; une panne reste non bloquante. */
export async function verifierDisponibilitesPanier(
  lignes: CartItem[],
  demander: DemanderDisponibilites,
): Promise<ProductAvailability[] | null> {
  if (lignes.length === 0 || lignes.length > 100) return null;
  try {
    const resultat = await demander({
      items: lignes.map(({ productId, variantId }) => ({
        productId,
        ...(variantId ? { variantId } : {}),
      })),
    });
    return resultat.data;
  } catch {
    return null;
  }
}
