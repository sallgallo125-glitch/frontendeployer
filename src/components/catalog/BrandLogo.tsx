import type { Brand } from "@/types/catalog";

/**
 * Logo d'une marque. Les 10 marques sans fichier de logo affichent leur nom dans la même zone,
 * pour garder des cartes de taille identique.
 *
 * `decoratif` : à utiliser quand le nom de la marque est déjà écrit à côté du logo.
 */
export function BrandLogo({
  brand,
  decoratif = false,
}: {
  brand: Pick<Brand, "name" | "logoUrl">;
  decoratif?: boolean;
}) {
  if (brand.logoUrl) {
    return <img src={brand.logoUrl} alt={decoratif ? "" : brand.name} />;
  }
  return (
    <span className="logo-marque-texte" aria-hidden={decoratif || undefined}>
      {brand.name}
    </span>
  );
}
