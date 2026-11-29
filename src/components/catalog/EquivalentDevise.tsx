import { useDeviseChoisie } from "@/domains/catalog/queries/useDevisesAffichage";
import { equivalentDevise } from "@/domains/catalog/utils/devise";

/**
 * Ligne « ≈ 1 211,97 € » sous un prix en XOF, quand le visiteur a choisi une
 * devise d'affichage proposée par l'ERP. Indicatif : le montant à payer reste en XOF.
 */
export function EquivalentDevise({ montantXof, className }: { montantXof: number; className?: string }) {
  const { devise } = useDeviseChoisie();
  const texte = equivalentDevise(montantXof, devise);
  if (!texte) return null;
  return (
    <small className={`prix-equivalent${className ? ` ${className}` : ""}`} title="Équivalent indicatif ; le paiement se fait en FCFA">
      {texte}
    </small>
  );
}
