import { Link } from "@tanstack/react-router";

import type { BlogArticleCard } from "../types";
import { LoIcon } from "@/components/ui/lo-icon";

/** Carte éditoriale du prototype : visuel, tag catégorie, titre, résumé, méta. */
export function BlogCard({ article }: { article: BlogArticleCard }) {
  return (
    <Link to="/blog/$slug" params={{ slug: article.slug }} className="art">
      <div className="art-img">
        <img src={article.coverUrl} alt="" loading="lazy" />
      </div>
      <div className="art-corps">
        {article.category && <span className="art-tag">{article.category}</span>}
        <h3>{article.title}</h3>
        <p>{article.excerpt}</p>
        <div className="art-meta">
          <span>
            {article.readingMinutes ? `${article.readingMinutes} min de lecture` : "Article"}
          </span>
          <b>
            Lire <LoIcon name="arrow-right" size={14} aria-hidden="true" />
          </b>
        </div>
      </div>
    </Link>
  );
}
