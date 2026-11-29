import { createFileRoute, Link, redirect } from "@tanstack/react-router";

import { BrandLogo } from "@/components/catalog/BrandLogo";
import { Header } from "@/components/layout/Header";
import { useBrands } from "@/domains/catalog/queries/useBrands";
import { apiErrorMessage } from "@/lib/api-client";

const TITRE = "Nos marques partenaires | LO Multimédia Dakar";
const DESCRIPTION =
  "HP, Lenovo, ASUS, Apple, Samsung, Starlink, Kaspersky… Toutes les marques distribuées par LO Multimédia au Sénégal : produits originaux, garantie constructeur et SAV agréé à Dakar.";

interface MarquesSearch {
  brand?: string | undefined;
}

export const Route = createFileRoute("/marques")({
  validateSearch: (search: Record<string, unknown>): MarquesSearch => ({
    brand: typeof search["brand"] === "string" ? search["brand"] : undefined,
  }),
  beforeLoad: ({ search }) => {
    // Ancienne adresse (/marques?brand=hp) : chaque marque a désormais sa propre page.
    if (search.brand) {
      throw redirect({ to: "/marque/$slug", params: { slug: search.brand }, replace: true });
    }
  },
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: BrandsPage,
});

function BrandsPage() {
  const { data, isPending, isError, error, refetch } = useBrands();
  const marques = data ?? [];
  const partenaires = marques.filter((marque) => marque.partnerLabel);

  return (
    <>
      <Header />

      <main id="marques" className="page on">
        <div className="fil">
          <div className="container">
            <Link to="/">Accueil</Link> / <span>Marques</span>
          </div>
        </div>

        <section>
          <div className="container">
            <div className="sec-tete">
              <div>
                <h1 className="titre-section">Nos marques partenaires</h1>
                <p>
                  {marques.length > 0 ? `${marques.length} marques distribuées au Sénégal` : "Les marques distribuées au Sénégal"}
                  {" "}: produits originaux, garantie constructeur et service après-vente agréé à Dakar.
                </p>
              </div>
              <Link to="/shop" className="lien-plus">
                Voir toute la boutique →
              </Link>
            </div>

            {isPending && (
              <div className="marques-grille" aria-busy="true" aria-live="polite">
                {Array.from({ length: 12 }).map((_, index) => (
                  <div key={index} className="squelette squelette-marque" />
                ))}
                <span className="sr-only-lo">Chargement des marques…</span>
              </div>
            )}

            {isError && (
              <div className="msg erreur" role="alert">
                {apiErrorMessage(error, "Les marques n'ont pas pu être chargées.")}
                <button type="button" className="admin-lien-inline" onClick={() => void refetch()}>
                  Réessayer
                </button>
              </div>
            )}

            {!isPending && !isError && marques.length === 0 && (
              <p className="vide-lo">Aucune marque n'est publiée pour le moment.</p>
            )}

            {partenaires.length > 0 && (
              <>
                <h2 className="titre-groupe">Partenariats et agréments</h2>
                <div className="marques-grille marques-partenaires">
                  {partenaires.map((marque) => (
                    <Link
                      key={marque.id}
                      to="/marque/$slug"
                      params={{ slug: marque.slug }}
                      className="carte-marque"
                    >
                      <span className="carte-marque-logo">
                        <BrandLogo brand={marque} decoratif />
                      </span>
                      <b>{marque.name}</b>
                      <span className="pill ok">{marque.partnerLabel}</span>
                    </Link>
                  ))}
                </div>
              </>
            )}

            {marques.length > 0 && (
              <>
                <h2 className="titre-groupe">Toutes nos marques</h2>
                <div className="marques-grille">
                  {marques.map((marque) => (
                    <Link
                      key={marque.id}
                      to="/marque/$slug"
                      params={{ slug: marque.slug }}
                      className="carte-marque"
                    >
                      <span className="carte-marque-logo">
                        <BrandLogo brand={marque} />
                      </span>
                      <small>{marque.description}</small>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
