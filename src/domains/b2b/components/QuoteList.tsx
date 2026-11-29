import { Link } from "@tanstack/react-router";

import { LoIcon } from "@/components/ui/lo-icon";
import { formatDate, formatXof } from "@/domains/customer/format";
import { apiErrorMessage } from "@/lib/api-client";

import { useOrganizationQuotes } from "../hooks";
import { QUOTE_STATUS_LABELS, type QuoteSummary } from "../types";

interface QuoteListProps {
  organizationId: string;
  selectedQuoteId: string | null;
  onSelect: (quote: QuoteSummary) => void;
}

/** Liste des devis d'une organisation — GET /v1/organizations/:id/quotes. */
export function QuoteList({ organizationId, selectedQuoteId, onSelect }: QuoteListProps) {
  const devis = useOrganizationQuotes(organizationId);

  return (
    <div className="carte-lo b2b-liste">
      <h3>
        <LoIcon name="📜" size={20} weight="duotone" /> Mes devis
      </h3>

      {devis.isPending && (
        <div aria-busy="true" aria-live="polite">
          <div className="squelette" />
          <div className="squelette" />
          <div className="squelette" />
          <span className="sr-only-lo">Chargement des devis…</span>
        </div>
      )}

      {devis.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(devis.error, "Les devis n'ont pas pu être chargés.")}{" "}
          <button type="button" className="auth-lien" onClick={() => void devis.refetch()}>
            Réessayer
          </button>
        </p>
      )}

      {devis.data?.length === 0 && (
        <div className="b2b-vide">
          <LoIcon name="📦" size={32} weight="duotone" aria-hidden="true" />
          <p>
            Aucun devis pour cette organisation. Envoyez une demande et elle apparaîtra ici dès
            qu'un chargé d'affaires l'aura chiffrée.
          </p>
          <Link to="/entreprise/devis" className="btn-lo">
            <LoIcon name="📝" size={16} aria-hidden="true" /> Demander un devis
          </Link>
        </div>
      )}

      {devis.data && devis.data.length > 0 && (
        <div className="admin-tbl-wrap">
          <table className="tbl-lo">
            <thead>
              <tr>
                <th>Numéro</th>
                <th>Statut</th>
                <th>Montant</th>
                <th>Valable jusqu'au</th>
                <th aria-label="Action" />
              </tr>
            </thead>
            <tbody>
              {devis.data.map((quote) => (
                <tr key={quote.id} aria-selected={quote.id === selectedQuoteId}>
                  <td>
                    <b>{quote.quoteNumber}</b>
                  </td>
                  <td>
                    <span className={`b2b-statut s-${quote.status.toLowerCase()}`}>
                      {QUOTE_STATUS_LABELS[quote.status] ?? quote.status}
                    </span>
                  </td>
                  <td>{formatXof(quote.totalXof)}</td>
                  <td>{formatDate(quote.validUntil)}</td>
                  <td>
                    <button
                      type="button"
                      className="btn-lo secondaire petit"
                      onClick={() => onSelect(quote)}
                    >
                      Voir le détail
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
