import { useEffect, useRef, useState, type ReactNode } from "react";
import { CaretLeft, CaretRight, Heart, Plugs } from "@phosphor-icons/react";
import type { ProductListItem } from "@/types/catalog";
import { ProductCard } from "@/components/catalog/ProductCard";

/** Rangée défilante (au doigt, ou avec les flèches) des sections de recommandation. */
function Carrousel({ titre, icone, classe, children }: { titre: string; icone: ReactNode; classe: string; children: ReactNode }) {
  const piste = useRef<HTMLDivElement>(null);
  // Flèches seulement si la rangée dépasse la largeur disponible.
  const [deborde, setDeborde] = useState(false);
  useEffect(() => {
    const element = piste.current;
    if (!element) return;
    const mesurer = () => setDeborde(element.scrollWidth > element.clientWidth + 1);
    mesurer();
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(element);
    return () => observateur.disconnect();
  }, [children]);
  const defiler = (sens: 1 | -1) => {
    const element = piste.current;
    if (element) element.scrollBy({ left: sens * element.clientWidth * 0.9, behavior: "smooth" });
  };

  return (
    <div className={`pd-reco ${classe}`}>
      <div className="pd-section-tete">
        <h2>
          {icone}
          {titre}
        </h2>
        {deborde && (
          <div className="pd-carrousel-fleches">
            <button type="button" onClick={() => defiler(-1)} aria-label={`${titre} : précédents`}>
              <CaretLeft size={20} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => defiler(1)} aria-label={`${titre} : suivants`}>
              <CaretRight size={20} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <div ref={piste} className="pd-carrousel">
        {children}
      </div>
    </div>
  );
}

/** « Ils devraient bien vous plaire » : autres produits de la même marque (choix A de Galo). */
export function IlsDevraientVousPlaire({ produits }: { produits: ProductListItem[] }) {
  if (produits.length === 0) return null;
  return (
    <Carrousel titre="Ils devraient bien vous plaire" icone={<Heart size={24} aria-hidden="true" />} classe="pd-plaire">
      {produits.map((produit) => (
        <div key={produit.id} className="pd-carrousel-el">
          <ProductCard product={produit} />
        </div>
      ))}
    </Carrousel>
  );
}

/**
 * « Accessoires compatibles » : produits du catalogue vendus à part, à ne pas confondre
 * avec « Accessoires et services » de la colonne d'achat (compléments ajoutés au produit).
 */
export function AccessoiresFiche({ accessoires }: { accessoires: ProductListItem[] }) {
  if (accessoires.length === 0) return null;
  return (
    <Carrousel titre="Accessoires compatibles"icone={<Plugs size={24} aria-hidden="true" />} classe="pd-accessoires">
      {accessoires.map((produit) => (
        <div key={produit.id} className="pd-carrousel-el">
          <ProductCard product={produit} />
        </div>
      ))}
    </Carrousel>
  );
}
