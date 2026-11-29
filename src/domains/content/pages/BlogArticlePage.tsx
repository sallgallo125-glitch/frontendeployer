import { Link } from "@tanstack/react-router";

import { EtatChargement } from "@/domains/customer/components/EtatsRequete";
import { apiErrorMessage } from "@/lib/api-client";
import { LoIcon } from "@/components/ui/lo-icon";

import { ArticleBody } from "../components/ArticleBody";
import { NewsletterForm } from "../components/NewsletterForm";
import { useBlogArticle } from "../hooks";

function formaterDate(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

/** Article complet du blog (/blog/:slug). */
export function BlogArticlePage({ slug }: { slug: string }) {
  const { data, isPending, isError, error, refetch } = useBlogArticle(slug);

  return (
    <main className="page-lo">
      <div className="container-lo">
        <nav className="fil-lo" aria-label="Fil d'Ariane">
          <a href="/">Accueil</a> / <Link to="/blog">Blog</Link>
          {data ? ` / ${data.title}` : ""}
        </nav>

        {isPending && <EtatChargement lignes={6} />}

        {isError && (
          <div className="article-introuvable">
            <h1>Article introuvable</h1>
            <p>{apiErrorMessage(error, "Cet article n'existe pas ou n'est plus publié.")}</p>
            <div className="apropos-liens">
              <Link to="/blog" className="btn-lo">
                Retour au blog
              </Link>
              <button type="button" className="btn-lo secondaire" onClick={() => void refetch()}>
                Réessayer
              </button>
            </div>
          </div>
        )}

        {data && (
          <article className="article-lo">
            <header className="article-tete">
              {data.category && <span className="art-tag">{data.category}</span>}
              <h1>{data.title}</h1>
              <p className="article-meta">
                Publié le {formaterDate(data.publishedAt)}
                {data.readingMinutes ? ` · ${data.readingMinutes} min de lecture` : ""}
              </p>
            </header>

            {data.coverUrl && (
              <div className="article-cover">
                <img src={data.coverUrl} alt="" />
              </div>
            )}

            <p className="article-chapo">{data.excerpt}</p>
            <ArticleBody html={data.bodyHtml} />

            <div className="apropos-liens">
              <Link to="/blog" className="btn-lo secondaire">
                <LoIcon name="←" size={16} aria-hidden="true" /> Tous les articles
              </Link>
            </div>
          </article>
        )}

        {!isPending && (
          <section className="news-banniere" aria-label="Inscription à la newsletter">
            <NewsletterForm compact />
          </section>
        )}
      </div>
    </main>
  );
}
