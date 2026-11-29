import { useEffect, type RefObject } from "react";

/** Blocs qui apparaissent au défilement (voir src/lo/composants/apparitions.css). */
const BLOCS = ":scope > section:not(.hero), :scope > .confiance";

/** Grilles dont les éléments apparaissent en cascade, l'un après l'autre. */
const CASCADES = [".cats", ".confiance .container", ".prods", ".temoins", ".blog-grille"];

/** Délai maximal de la cascade : au-delà de 8 éléments, ils arrivent ensemble. */
const RANG_MAX = 8;

/**
 * Apparitions au défilement de la page d'accueil, dans l'esprit d'Apple : chaque section
 * monte en fondu une seule fois quand elle entre à l'écran, et les cartes de ses grilles
 * arrivent en cascade. Sans JavaScript ou avec « réduire les animations », tout reste
 * visible : le contenu n'est masqué qu'une fois la classe `apparitions` posée.
 */
export function useApparitionAuDefilement(conteneur: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const racine = conteneur.current;
    if (!racine || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const blocs = [...racine.querySelectorAll<HTMLElement>(BLOCS)];
    for (const selecteur of CASCADES) {
      racine.querySelectorAll<HTMLElement>(selecteur).forEach((grille) => {
        [...grille.children].forEach((enfant, rang) => {
          (enfant as HTMLElement).style.setProperty("--rang", String(Math.min(rang, RANG_MAX)));
        });
      });
    }

    const observateur = new IntersectionObserver(
      (entrees) => {
        for (const entree of entrees) {
          if (!entree.isIntersecting) continue;
          entree.target.classList.add("vu");
          observateur.unobserve(entree.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.08 },
    );
    blocs.forEach((bloc) => {
      bloc.classList.add("apparition");
      observateur.observe(bloc);
    });
    racine.classList.add("apparitions");

    return () => {
      observateur.disconnect();
      racine.classList.remove("apparitions");
      blocs.forEach((bloc) => bloc.classList.remove("apparition", "vu"));
    };
  }, [conteneur]);
}
