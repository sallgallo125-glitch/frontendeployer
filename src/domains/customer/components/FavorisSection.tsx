import { formatXof } from "../format";
import { useFavorites, useRemoveFavorite } from "../hooks";
import { EtatChargement, EtatErreur, EtatVide } from "./EtatsRequete";

export function FavorisSection() {
  const favoris = useFavorites();
  const retirer = useRemoveFavorite();

  return (
    <div className="carte-lo">
      <h1 className="compte-titre">Mes favoris</h1>
      <p className="compte-intro">Les produits que vous avez mis de côté.</p>

      {favoris.isPending && <EtatChargement />}
      {favoris.isError && (
        <EtatErreur error={favoris.error} onRetry={() => void favoris.refetch()} />
      )}
      {favoris.isSuccess && favoris.data.length === 0 && (
        <EtatVide>Aucun produit en favori pour le moment.</EtatVide>
      )}

      {favoris.isSuccess && favoris.data.length > 0 && (
        <div className="favoris-grille">
          {favoris.data.map((favori) => (
            <article key={favori.productId} className="favori">
              <img src={favori.imageUrl} alt={favori.name} loading="lazy" />
              <div className="corps">
                <b>{favori.name}</b>
                <span className="prix-lo">{formatXof(favori.salePriceXof)}</span>
                <button
                  type="button"
                  className="btn-lo secondaire"
                  style={{ marginTop: "auto" }}
                  disabled={retirer.isPending}
                  onClick={() => retirer.mutate(favori.productId)}
                >
                  {retirer.isPending ? "Suppression…" : "Retirer des favoris"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
