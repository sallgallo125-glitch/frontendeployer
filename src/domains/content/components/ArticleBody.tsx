import { useMemo } from "react";

import { sanitizeHtml } from "../sanitize-html";

/**
 * Rendu du corps d'un article. Le HTML est assaini (liste blanche de balises et
 * d'attributs, suppression des scripts, handlers `on*` et URLs `javascript:`)
 * avant toute injection : c'est le seul point d'entrée autorisé pour du HTML
 * éditorial dans le domaine content.
 */
export function ArticleBody({ html }: { html: string }) {
  const propre = useMemo(() => sanitizeHtml(html), [html]);
  return <div className="article-corps" dangerouslySetInnerHTML={{ __html: propre }} />;
}
