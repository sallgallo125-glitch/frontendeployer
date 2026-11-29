import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { useFavorites } from "@/domains/customer/queries/useFavorites";
import { useToggleFavorite } from "@/domains/customer/mutations/useToggleFavorite";
import { PriceDisplay } from "@/components/catalog/PriceDisplay";

export const Route = createFileRoute("/favoris")({ component: FavoritesPage });

function FavoritesPage() {
  const { data, isLoading, isError, refetch } = useFavorites();
  const toggleFavorite = useToggleFavorite();
  const favorites = data?.data ?? [];

  return (
    <SiteChrome>
      <main className="page-lo">
        <div className="container-lo">
          <nav className="fil-lo" aria-label="Fil d'Ariane">
            <Link to="/">Accueil</Link> / Favoris
          </nav>
          <header className="tete-lo">
            <h1>Mes favoris</h1>
            <p>Retrouvez vos produits enregistrés pour plus tard, puis reprenez vos achats en un clic.</p>
          </header>

          {isLoading ? <p className="msg info">Chargement des favoris…</p> : null}
          {isError ? (
            <p className="msg erreur" role="alert">
              Impossible de charger les favoris.
              <button type="button" className="auth-lien" style={{ marginLeft: 8 }} onClick={() => void refetch()}>
                Réessayer
              </button>
            </p>
          ) : null}
          {!isLoading && !isError && favorites.length === 0 ? (
            <div className="carte-lo vide-lo">
              <p>Aucun favori pour le moment.</p>
              <Link to="/shop" className="btn-lo" style={{ maxWidth: 240, margin: "16px auto 0" }}>
                Continuer mes achats
              </Link>
            </div>
          ) : null}

          {favorites.length > 0 ? (
            <div className="favoris-grille">
              {favorites.map((favorite) => (
                <article key={favorite.productId} className="favori">
                  <Link to="/products/$slug" params={{ slug: favorite.slug }}>
                    <img src={favorite.imageUrl} alt={favorite.name} />
                  </Link>
                  <div className="corps">
                    <Link to="/products/$slug" params={{ slug: favorite.slug }}>
                      <b>{favorite.name}</b>
                    </Link>
                    <PriceDisplay salePriceXof={favorite.salePriceXof} />
                    <button
                      type="button"
                      className="btn-lo secondaire"
                      disabled={toggleFavorite.isPending}
                      onClick={() =>
                        toggleFavorite.mutate({ productId: favorite.productId, favorite: false })
                      }
                    >
                      Retirer des favoris
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : null}
        </div>
      </main>
    </SiteChrome>
  );
}
