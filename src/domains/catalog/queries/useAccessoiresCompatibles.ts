import { useQueries } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { ProductDetail, ProductListItem } from '@/types/catalog';
import {
  besoinsAccessoires,
  candidatsAccessoires,
  estAccessoireCompatible,
  estConsommable,
} from '@/domains/catalog/utils/accessoiresFiche';
import { compatibilite } from '@/domains/catalog/utils/resumeFiche';

/** Résultats gardés par besoin : la rangée en montre une douzaine au plus. */
const RESULTATS_PAR_BESOIN = 6;
const CINQ_MINUTES = 5 * 60 * 1000;

/**
 * Accessoires compatibles avec le produit de la fiche : une recherche dans le catalogue
 * par besoin de ce type d'appareil, puis les produits dont la compatibilité correspond
 * (voir `accessoiresFiche.ts`). La compatibilité se lit dans le détail de chaque candidat
 * (même cache que `useProduct`). Vide tant que tout n'est pas chargé.
 */
export function useAccessoiresCompatibles(produit: ProductDetail, actif: boolean): ProductListItem[] {
  const besoins = actif ? besoinsAccessoires(produit.category, produit.breadcrumb) : [];
  const recherches = useQueries({
    queries: besoins.map((besoin) => ({
      queryKey: ['products', { q: besoin, pageSize: RESULTATS_PAR_BESOIN }],
      queryFn: () =>
        apiClient<ProductListItem[]>(
          `/api/v1/products?q=${encodeURIComponent(besoin)}&pageSize=${RESULTATS_PAR_BESOIN}`,
        ),
      staleTime: CINQ_MINUTES,
    })),
  });
  const liste = candidatsAccessoires(
    produit,
    besoins,
    recherches.map((recherche) => recherche.data?.data),
  );
  const details = useQueries({
    queries: liste.map((item) => ({
      queryKey: ['product', item.slug],
      queryFn: () => apiClient<ProductDetail>(`/api/v1/products/${encodeURIComponent(item.slug)}`),
      staleTime: CINQ_MINUTES,
    })),
  });

  return liste.filter((item, index) => {
    const detail = details[index]?.data?.data;
    return (
      detail !== undefined &&
      estAccessoireCompatible(
        { name: produit.name, categorie: produit.category.name },
        compatibilite(detail.specifications),
        estConsommable(item.category),
      )
    );
  });
}
