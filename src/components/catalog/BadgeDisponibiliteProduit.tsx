import type { BadgeDisponibilite } from "./disponibilite-produit";

interface BadgeDisponibiliteProduitProps {
  badge: BadgeDisponibilite | null;
}

export function BadgeDisponibiliteProduit({ badge }: BadgeDisponibiliteProduitProps) {
  if (!badge) return null;

  return (
    <span className={`catalogue-disponibilite catalogue-disponibilite--${badge.ton}`} role="status">
      {badge.libelle}
    </span>
  );
}
