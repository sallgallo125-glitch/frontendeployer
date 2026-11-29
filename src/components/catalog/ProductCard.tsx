import { useState } from "react";
import type { ProductListItem } from "@/types/catalog";
import { useAddToCart } from "@/domains/cart/mutations/useAddToCart";
import { useToggleFavorite } from "@/domains/customer/mutations/useToggleFavorite";
import { useFavorites } from "@/domains/customer/queries/useFavorites";
import { CarteProduit } from "./CarteProduit";

interface ProductCardProps {
  product: ProductListItem;
}

/**
 * Carte produit autonome (recherche, marque, offres, produits similaires) :
 * gère elle-même favori et ajout au panier, mais affiche la même carte que
 * l'accueil et la boutique (`CarteProduit`) — un seul design sur tout le site.
 */
export function ProductCard({ product }: ProductCardProps) {
  const addToCart = useAddToCart();
  const toggleFavorite = useToggleFavorite();
  const { data: favoritesData } = useFavorites();
  const [enAjout, setEnAjout] = useState(false);
  const [favoriLocal, setFavoriLocal] = useState<boolean | null>(null);

  const id = String(product.id);
  const favori = favoriLocal ?? favoritesData?.data?.some((favorite) => favorite.productId === id) ?? false;

  const basculerFavori = () => {
    setFavoriLocal(!favori);
    toggleFavorite.mutate({ productId: id, favorite: !favori });
  };

  const ajouterAuPanier = () => {
    setEnAjout(true);
    addToCart.mutate(
      { productId: id, quantity: 1 },
      { onSuccess: () => setEnAjout(false), onError: () => setEnAjout(false) },
    );
  };

  return (
    <CarteProduit
      produit={product}
      favori={favori}
      enAjout={enAjout}
      ajoutDesactive={addToCart.isPending}
      onFavori={basculerFavori}
      onAjouter={ajouterAuPanier}
    />
  );
}
