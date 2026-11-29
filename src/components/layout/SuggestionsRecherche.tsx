import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSearchSuggestions } from "@/domains/search/queries/useSearchSuggestions";

const DELAI_FRAPPE_MS = 250;

/**
 * Suggestions sous le champ de recherche de l'en-tête (catégories, produits).
 * Seul champ de recherche du site : la page `/search` n'en a plus.
 * Styles : `.search-suggestions` (base.css), `.suggestion-*` (recherche.css).
 */
export function SuggestionsRecherche({ texte, onChoisir }: { texte: string; onChoisir: () => void }) {
  // On attend une pause dans la frappe : pas un appel par lettre.
  const [texteStable, setTexteStable] = useState(texte);
  useEffect(() => {
    const minuteur = setTimeout(() => setTexteStable(texte.trim()), DELAI_FRAPPE_MS);
    return () => clearTimeout(minuteur);
  }, [texte]);

  const { data, isLoading, isError } = useSearchSuggestions(texteStable);
  if (texteStable.length <= 2) return null;

  const categories = data?.data?.categories ?? [];
  const produits = (data?.data?.products ?? []).slice(0, 5);

  return (
    <div className="search-suggestions" id="suggestionsRecherche">
      {isLoading ? (
        <div className="loading-state">Chargement des suggestions…</div>
      ) : isError ? (
        <div className="error-state">Les suggestions sont indisponibles.</div>
      ) : categories.length === 0 && produits.length === 0 ? (
        <div className="empty-state">Aucune suggestion trouvée.</div>
      ) : (
        <>
          {categories.length > 0 && (
            <div className="suggestion-section">
              <h3>Catégories</h3>
              <div className="suggestion-items">
                {categories.map((categorie) => (
                  <Link
                    key={categorie.slug}
                    to="/shop"
                    search={{ category: categorie.slug }}
                    className="suggestion-item"
                    onClick={onChoisir}
                  >
                    {categorie.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
          {produits.length > 0 && (
            <div className="suggestion-section">
              <h3>Produits suggérés</h3>
              <div className="suggestion-items">
                {produits.map((produit) => (
                  <Link
                    key={produit.id}
                    to="/products/$slug"
                    params={{ slug: produit.slug }}
                    className="suggestion-item"
                    onClick={onChoisir}
                  >
                    {produit.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
