/**
 * Assainissement du HTML éditorial (corps d'article de blog).
 *
 * Le corps d'un article arrive du back-office sous forme de HTML. On ne
 * l'injecte jamais tel quel : ce module réécrit la chaîne en ne conservant
 * qu'une liste blanche de balises et d'attributs. Tout le reste (script, style,
 * iframe, object, attributs `on*`, URLs `javascript:`/`data:`) est supprimé.
 *
 * Implémentation volontairement sans dépendance : elle tourne à l'identique
 * côté serveur (SSR) et côté navigateur, contrairement à DOMPurify qui exige
 * un DOM. Le rendu passe ensuite par `ArticleBody`, seul endroit du domaine
 * autorisé à appeler dangerouslySetInnerHTML, sur une chaîne déjà assainie.
 */

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "blockquote",
  "figure",
  "figcaption",
  "img",
  "a",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "code",
  "pre",
  "hr",
  "div",
]);

/** Attributs autorisés par balise (aucun attribut ailleurs). */
const ALLOWED_ATTRS: Record<string, Set<string>> = {
  a: new Set(["href", "title"]),
  img: new Set(["src", "alt", "width", "height", "loading"]),
  div: new Set(["class"]),
};

/** Balises dont le contenu doit disparaître entièrement, pas seulement la balise. */
const STRIPPED_BLOCKS = ["script", "style", "iframe", "object", "embed", "svg", "template"];

function safeUrl(value: string): string | null {
  const url = value.trim();
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(url) && !/^\s*javascript:/i.test(url)) return url;
  return null;
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function sanitizeAttributes(tag: string, raw: string): string {
  const allowed = ALLOWED_ATTRS[tag];
  if (!allowed) return "";

  const out: string[] = [];
  const attrRe = /([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let match: RegExpExecArray | null;

  while ((match = attrRe.exec(raw)) !== null) {
    const name = match[1]!.toLowerCase();
    if (!allowed.has(name)) continue;
    const value = match[3] ?? match[4] ?? match[5] ?? "";

    if (name === "href" || name === "src") {
      const url = safeUrl(value);
      if (!url) continue;
      out.push(`${name}="${escapeAttr(url)}"`);
      continue;
    }
    out.push(`${name}="${escapeAttr(value)}"`);
  }

  if (tag === "a") out.push('rel="noopener nofollow ugc"');
  return out.length > 0 ? ` ${out.join(" ")}` : "";
}

export function sanitizeHtml(input: string): string {
  let html = input ?? "";

  // 1. Blocs entiers supprimés (balise + contenu), puis commentaires.
  for (const tag of STRIPPED_BLOCKS) {
    html = html.replace(new RegExp(`<${tag}\\b[\\s\\S]*?<\\/${tag}\\s*>`, "gi"), "");
    html = html.replace(new RegExp(`<\\/?${tag}\\b[^>]*>`, "gi"), "");
  }
  html = html.replace(/<!--[\s\S]*?-->/g, "");

  // 2. Liste blanche de balises, attributs filtrés balise par balise.
  return html.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (_full, rawTag, rawAttrs) => {
    const tag = String(rawTag).toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return "";
    const closing = /^<\//.test(String(_full));
    if (closing) return `</${tag}>`;
    const selfClosing = tag === "br" || tag === "img" || tag === "hr";
    return `<${tag}${sanitizeAttributes(tag, String(rawAttrs))}${selfClosing ? " /" : ""}>`;
  });
}
