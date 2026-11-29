// Petits composants communs du portail SAV : étiquettes et panneau latéral.

import { useEffect, type ReactNode } from "react";
import { LIBELLES_CONSTRUCTEUR, LIBELLES_GARANTIE } from "../data/referentiels";
import type { StatutConstructeur, StatutGarantie } from "../types";

export function PuceGarantie({ garantie }: { garantie: StatutGarantie }) {
  const { libelle, classe } = LIBELLES_GARANTIE[garantie];
  return <span className={`chip ${classe}`}>{libelle}</span>;
}

export function PuceConstructeur({ statut }: { statut: StatutConstructeur }) {
  const { libelle, classe } = LIBELLES_CONSTRUCTEUR[statut];
  return <span className={`chip ${classe}`}>{libelle}</span>;
}

/** Panneau latéral (suivi, rapport, facture) : se ferme par le fond ou la touche Échap. */
export function Tiroir({
  libelle,
  large,
  onFermer,
  children,
}: {
  libelle: string;
  large?: boolean;
  onFermer: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const touche = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [onFermer]);

  return (
    <>
      <div className="scrim" onClick={onFermer} />
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={libelle}
        style={large ? { width: "min(900px,100%)" } : undefined}
      >
        {children}
      </aside>
    </>
  );
}

/** Action pas encore disponible (paiement, livraison payante) : bouton inactif et explication. */
export function BientotDisponible({ children }: { children: ReactNode }) {
  return (
    <p className="note" style={{ margin: "8px 0 0" }}>
      {children} — bientôt disponible en ligne. En attendant, réglez en boutique ou par téléphone au SAV.
    </p>
  );
}
