import type { ProductDetail } from "@/types/catalog";

/** Longueur conseillée d'une description pour les moteurs de recherche. */
const LONGUEUR_DESCRIPTION = 160;

export interface ReferencementFiche {
  titre: string;
  description: string;
  /** Adresse unique de la fiche : slug canonique, sans la configuration choisie (`?variante=`). */
  adresseCanonique: string;
  /** Image de partage : la photo principale, absente si le produit n'en a pas. */
  image: string | null;
}

/** Titre, description, adresse canonique et image de partage d'une fiche produit, tirés de ses seules données. */
export function referencementFiche(
  produit: Pick<ProductDetail, "name" | "slug" | "brand" | "shortDescription" | "description" | "primaryImageUrl">,
  origine: string,
): ReferencementFiche {
  const texte = (produit.shortDescription || produit.description || "").replace(/\s+/g, " ").trim();
  const description = texte
    ? texte.length > LONGUEUR_DESCRIPTION
      ? `${texte.slice(0, LONGUEUR_DESCRIPTION - 1).trimEnd()}…`
      : texte
    : `${produit.name} de ${produit.brand.name}, garanti et livré par LO Multimédia à Dakar.`;
  return {
    titre: `${produit.name} | LO Multimédia Dakar`,
    description,
    adresseCanonique: `${origine}/products/${encodeURIComponent(produit.slug)}`,
    image: /^https?:\/\//.test(produit.primaryImageUrl) ? produit.primaryImageUrl : null,
  };
}
