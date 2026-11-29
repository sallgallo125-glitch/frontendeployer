import { useMemo } from "react";

import type { LegalDocument } from "../types";
import { sanitizeHtml } from "../sanitize-html";

function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

/** Rendu sécurisé d'un document légal issu du back-office. */
export function LegalDocumentView({ doc }: { doc: LegalDocument }) {
  const contenu = useMemo(() => sanitizeHtml(doc.bodyHtml), [doc.bodyHtml]);

  return (
    <article className="legal-doc on">
      <h1>{doc.title}</h1>
      <p className="maj">Dernière mise à jour : {formatDate(doc.updatedAt)}</p>
      <div dangerouslySetInnerHTML={{ __html: contenu }} />
    </article>
  );
}
