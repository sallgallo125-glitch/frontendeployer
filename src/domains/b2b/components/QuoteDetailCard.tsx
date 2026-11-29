import { LoIcon } from "@/components/ui/lo-icon";
import { formatDate, formatXof } from "@/domains/customer/format";
import { apiErrorMessage } from "@/lib/api-client";

import { useQuote } from "../hooks";
import { QUOTE_STATUS_LABELS } from "../types";

/** Détail d'un devis — GET /v1/quotes/:id. */
export function QuoteDetailCard({ quoteId }: { quoteId: string | null }) {
  const devis = useQuote(quoteId);

  if (!quoteId) {
    return (
      <div className="carte-lo b2b-detail">
        <h3>
          <LoIcon name="📄" size={20} weight="duotone" /> Détail du devis
        </h3>
        <p>Sélectionnez un devis dans la liste pour afficher ses lignes et ses conditions.</p>
      </div>
    );
  }

  return (
    <div className="carte-lo b2b-detail">
      <h3>
        <LoIcon name="📄" size={20} weight="duotone" /> Détail du devis
      </h3>

      {devis.isPending && (
        <div aria-busy="true" aria-live="polite">
          <div className="squelette" />
          <div className="squelette" />
          <span className="sr-only-lo">Chargement du devis…</span>
        </div>
      )}

      {devis.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(devis.error, "Ce devis n'a pas pu être chargé.")}{" "}
          <button type="button" className="auth-lien" onClick={() => void devis.refetch()}>
            Réessayer
          </button>
        </p>
      )}

      {devis.data && (
        <>
          <div className="b2b-detail-tete">
            <b>{devis.data.quoteNumber}</b>
            <span className={`b2b-statut s-${devis.data.status.toLowerCase()}`}>
              {QUOTE_STATUS_LABELS[devis.data.status] ?? devis.data.status}
            </span>
          </div>

          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Désignation</th>
                  <th>Qté</th>
                  <th>Prix unitaire</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {devis.data.items.map((item, index) => (
                  <tr key={`${item.description}-${index}`}>
                    <td>{item.description}</td>
                    <td>{item.quantity}</td>
                    <td>{formatXof(item.unitPriceXof)}</td>
                    <td>{formatXof(item.totalXof)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <dl className="b2b-totaux">
            <div>
              <dt>Sous-total</dt>
              <dd>{formatXof(devis.data.subtotalXof)}</dd>
            </div>
            <div>
              <dt>Remise</dt>
              <dd>−{formatXof(devis.data.discountXof)}</dd>
            </div>
            <div>
              <dt>TVA</dt>
              <dd>{formatXof(devis.data.taxXof)}</dd>
            </div>
            <div className="total">
              <dt>Total</dt>
              <dd>{formatXof(devis.data.totalXof)}</dd>
            </div>
            <div>
              <dt>Conditions de paiement</dt>
              <dd>
                {devis.data.paymentTermsDays > 0
                  ? `${devis.data.paymentTermsDays} jours`
                  : "Comptant"}
              </dd>
            </div>
            <div>
              <dt>Validité</dt>
              <dd>{formatDate(devis.data.validUntil)}</dd>
            </div>
          </dl>

          {devis.data.signedDocumentPath === null && (
            <p className="msg info">
              <LoIcon name="ℹ️" size={16} aria-hidden="true" /> Devis signé au format PDF : à venir.
              Le document n'est pas encore généré.
            </p>
          )}
        </>
      )}
    </div>
  );
}
