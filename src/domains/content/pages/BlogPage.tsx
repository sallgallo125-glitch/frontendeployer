import { useMemo, useState } from "react";

import { EtatChargement, EtatErreur, EtatVide } from "@/domains/customer/components/EtatsRequete";

import { BlogCard } from "../components/BlogCard";
import { BlogFilters } from "../components/BlogFilters";
import { NewsletterForm } from "../components/NewsletterForm";
import { useBlogArticles } from "../hooks";

/** Liste des articles du blog (/blog) : filtres, grille et bannière newsletter. */
export function BlogPage() {
  const [categorie, setCategorie] = useState<string | undefined>(undefined);

  // Liste complète : sert de source stable pour les catégories des filtres.
  const complet = useBlogArticles();
  const liste = useBlogArticles(categorie);

  const categories = useMemo(
    () =>
      Array.from(
        new Set((complet.data ?? []).map((a) => a.category).filter((c): c is string => Boolean(c))),
      ),
    [complet.data],
  );

  const { data, isPending, isError, error, refetch } = liste;

  return (
    <main className="page-lo">
      <div className="container-lo">
        <nav className="fil-lo" aria-label="Fil d'Ariane">
          <a href="/">Accueil</a> / Blog
        </nav>

        <header className="tete-lo">
          <h1>Le blog LO Multimédia</h1>
          <p>
            Guides d'achat, tests produits et actualités tech au Sénégal, par les équipes de nos
            showrooms de Dakar.
          </p>
        </header>

        {categories.length > 0 && (
          <div className="blog-filtres">
            <BlogFilters categories={categories} active={categorie} onChange={setCategorie} />
          </div>
        )}

        {isPending && <EtatChargement lignes={4} />}
        {isError && <EtatErreur error={error} onRetry={() => void refetch()} />}
        {!isPending && !isError && data.length === 0 && (
          <EtatVide>Aucun article publié dans cette catégorie pour le moment.</EtatVide>
        )}
        {!isPending && !isError && data.length > 0 && (
          <div className="blog-grille">
            {data.map((article) => (
              <BlogCard key={article.id} article={article} />
            ))}
          </div>
        )}

        <section className="news-banniere" aria-label="Inscription à la newsletter">
          <NewsletterForm />
        </section>
      </div>
    </main>
  );
}
