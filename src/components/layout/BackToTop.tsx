import { useState, useEffect } from "react";
import { ArrowUp } from "@phosphor-icons/react";

/** En dessous de cette hauteur (px), on est déjà en haut : bouton caché. */
const HAUT_DE_PAGE = 300;
/** Déplacement minimal (px) dans un sens avant de changer d'état : évite le clignotement. */
const SEUIL_SENS = 10;

/**
 * Bouton « retour en haut » : il n'apparaît que lorsque l'on remonte la page
 * (signe qu'on veut revenir en haut) et se cache dès qu'on redescend.
 */
export function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let dernierePosition = window.scrollY;
    let enAttente = false;

    const mettreAJour = () => {
      enAttente = false;
      const position = window.scrollY;
      if (position < HAUT_DE_PAGE) {
        setIsVisible(false);
      } else if (position < dernierePosition - SEUIL_SENS) {
        setIsVisible(true); // on remonte
      } else if (position > dernierePosition + SEUIL_SENS) {
        setIsVisible(false); // on descend
      } else {
        return; // petit mouvement : on garde l'état et la position de référence
      }
      dernierePosition = position;
    };

    // Un seul calcul par image affichée.
    const surDefilement = () => {
      if (enAttente) return;
      enAttente = true;
      window.requestAnimationFrame(mettreAJour);
    };

    window.addEventListener("scroll", surDefilement, { passive: true });
    return () => window.removeEventListener("scroll", surDefilement);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  return (
    <>
      <button
        className={`back-to-top-btn${isVisible ? " visible" : ""}`}
        onClick={scrollToTop}
        aria-label="Retour vers le haut de la page"
        aria-hidden={!isVisible}
        tabIndex={isVisible ? 0 : -1}
      >
        <ArrowUp size={20} weight="fill" />
      </button>

      <style>{`
        .back-to-top-btn {
          position: fixed;
          bottom: 44px;
          left: 22px;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          border: none;
          cursor: pointer;
          display: grid;
          place-items: center;
          background: linear-gradient(135deg, #1B3A8C 0%, #2E56C0 100%);
          color: #fff;
          box-shadow: 0 14px 40px rgba(27,58,140,.16);
          z-index: 959;
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
          transform: translateY(16px);
          transition: opacity 0.25s ease, transform 0.25s ease, visibility 0.25s, box-shadow 0.24s;
        }

        .back-to-top-btn.visible {
          opacity: 1;
          visibility: visible;
          pointer-events: auto;
          transform: translateY(0);
        }

        .back-to-top-btn.visible:hover {
          transform: scale(1.08);
          box-shadow: 0 18px 50px rgba(27,58,140,.24);
        }

        @media(max-width: 480px) {
          .back-to-top-btn {
            width: 44px;
            height: 44px;
            bottom: 40px;
            left: 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .back-to-top-btn {
            transition: none;
          }
        }

        @media print {
          .back-to-top-btn {
            display: none !important;
          }
        }
      `}</style>
    </>
  );
}
