import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";

import { BrandLogo } from "@/components/catalog/BrandLogo";
import { Header } from "@/components/layout/Header";
import { Boutique, rechercheBoutiqueSchema } from "@/domains/catalog/components/boutique/Boutique";
import { logoMarque } from "@/domains/catalog/data/logosMarques";
import { isBrandNotFound, useBrand } from "@/domains/catalog/queries/useBrand";
import { useProducts } from "@/domains/catalog/queries/useProducts";
import { apiErrorMessage } from "@/lib/api-client";
import type { Brand } from "@/types/catalog";

const TITRE = "Marque partenaire | LO Multimédia Dakar";
const DESCRIPTION =
  "Produits originaux, garantie constructeur et service après-vente agréé à Dakar pour chacune des marques distribuées par LO Multimédia.";

/** Produits lus pour connaître les rayons de la marque (taille maximale d'une page de l'ERP). */
const PRODUITS_POUR_RAYONS = 100;

export const Route = createFileRoute("/marque/$slug")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  // Mêmes filtres que la boutique, dans l'adresse de la page (?category=…&sort=…).
  validateSearch: (search) => rechercheBoutiqueSchema.parse(search),
  component: BrandPage,
});

/**
 * Page d'une marque : la boutique, déjà filtrée sur la marque (choix de Galo, option B).
 * Aucun nombre de produits n'y est affiché, ni dans l'en-tête ni dans les rayons.
 */
function BrandPage() {
  const { slug } = Route.useParams();
  const recherche = Route.useSearch();
  const navigate = useNavigate();
  const marque = useBrand(slug);
  // Rayons proposés : les catégories des produits de la marque.
  const produitsMarque = useProducts({ brand: slug, pageSize: PRODUITS_POUR_RAYONS });
  const rayons = useMemo(
    () => [...new Set((produitsMarque.data?.data ?? []).map((produit) => produit.category.slug))],
    [produitsMarque.data],
  );
  const marqueFixe = useMemo(() => ({ slug, rayons }), [slug, rayons]);
  const nom = marque.data?.name ?? slug;
  const titreSeo = marque.data
    ? (marque.data.seoTitle ?? `${marque.data.name} chez LO Multimédia — Dakar, Sénégal`)
    : null;

  // Le titre de l'onglet suit la marque. Tant que les données viennent de MSW (navigateur), le
  // rendu serveur ne peut pas les lire : le titre définitif sera posé par le routeur avec l'API réelle.
  useEffect(() => {
    if (titreSeo) document.title = titreSeo;
  }, [titreSeo]);

  if (marque.isError && isBrandNotFound(marque.error)) {
    return (
      <>
        <Header />
        <main className="page on">
          <div className="fil">
            <div className="container">
              <Link to="/">Accueil</Link> / <Link to="/marques">Marques</Link> / <span>{slug}</span>
            </div>
          </div>
          <section>
            <div className="container">
              <div className="bloc-demi">
                <h1 className="titre-section">Marque introuvable</h1>
                <p className="st">
                  La marque « {slug} » n'existe pas ou n'est plus distribuée par LO Multimédia.
                </p>
                <Link to="/marques" className="btn btn-r">
                  Voir toutes nos marques
                </Link>
              </div>
            </div>
          </section>
        </main>
      </>
    );
  }

  const entete = (
    <>
      {marque.isPending && (
        <div className="squelette squelette-marque-tete" aria-busy="true" aria-live="polite">
          <span className="sr-only-lo">Chargement de la marque…</span>
        </div>
      )}
      {marque.isError && (
        <div className="msg erreur" role="alert">
          {apiErrorMessage(marque.error, "Cette marque n'a pas pu être chargée.")}
          <button type="button" className="admin-lien-inline" onClick={() => void marque.refetch()}>
            Réessayer
          </button>
        </div>
      )}
      {marque.data && <EnteteMarque marque={marque.data} />}
    </>
  );
  // Marque connue mais aucun produit en ligne : pas de boutique vide, un conseiller à la place.
  const sansProduit = produitsMarque.isSuccess && (produitsMarque.data?.data.length ?? 0) === 0;

  return (
    <>
      <Header />

      <main className="page on">
        {sansProduit ? (
          <>
            <div className="fil">
              <div className="container">
                <Link to="/">Accueil</Link> / <Link to="/marques">Marques</Link> / <span>{nom}</span>
              </div>
            </div>
            <section>
              <div className="container">
                {entete}
                <div className="marque-vide">
                  <p>
                    Aucun produit {nom} n'est encore en ligne. Nos conseillers peuvent vous le commander et
                    vous répondre en français comme en wolof.
                  </p>
                  <div className="marque-tete-liens">
                    <a href="https://wa.me/221779980404" target="_blank" rel="noreferrer" className="btn btn-ob btn-sm">
                      Demander sur WhatsApp
                    </a>
                    <Link to="/contact" className="btn btn-b btn-sm">
                      Nous écrire
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          </>
        ) : (
          <Boutique
            recherche={recherche}
            naviguer={(maj) => void navigate({ to: "/marque/$slug", params: { slug }, replace: true, search: maj })}
            marqueFixe={marqueFixe}
            filAriane={(etapes) => (
              <>
                <Link to="/">Accueil</Link> / <Link to="/marques">Marques</Link> /{" "}
                {etapes.length > 0 ? <Link to="/marque/$slug" params={{ slug }}>{nom}</Link> : <span>{nom}</span>}
                {etapes.map((etape, index) => (
                  <span key={etape.slug}>
                    {" "}/{" "}
                    {index === etapes.length - 1 ? (
                      <span>{etape.nom}</span>
                    ) : (
                      <Link to="/marque/$slug" params={{ slug }} search={{ category: etape.slug }}>
                        {etape.nom}
                      </Link>
                    )}
                  </span>
                ))}
              </>
            )}
            entete={() => entete}
          />
        )}

        <div className="container">
          <p className="marque-retour">
            <Link to="/marques" className="lien-plus">
              ← Revenir à toutes nos marques
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}

/** En-tête compact : logo (ou nom), nom de la marque, engagements et lien vers le SAV. */
function EnteteMarque({ marque }: { marque: Brand }) {
  const logoUrl = marque.logoUrl ?? logoMarque(marque.slug);
  return (
    <div className="marque-entete">
      <span className="marque-entete-logo">
        <BrandLogo brand={logoUrl ? { name: marque.name, logoUrl } : { name: marque.name }} decoratif />
      </span>
      <div className="marque-entete-texte">
        <h1>{marque.name}</h1>
        {marque.partnerLabel && <span className="pill ok">{marque.partnerLabel}</span>}
        <p>{marque.description ?? "Produits neufs et originaux · garantie constructeur et SAV agréé à Dakar"}</p>
      </div>
      <Link to="/sav" className="marque-entete-sav">
        Service après-vente →
      </Link>
    </div>
  );
}
