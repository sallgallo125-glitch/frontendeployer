import {
  ResellerChargement,
  ResellerEnTete,
  ResellerErreur,
  ResellerVide,
} from "../components/ResellerStates";
import { formatDate, formatXof } from "../format";
import { useResellerInvoices } from "../hooks";
import { RESELLER_INVOICE_STATUS_LABELS } from "../types";

/** Factures revendeur (liste simulée, aucun PDF généré). */
export function ResellerInvoicesPage() {
  const factures = useResellerInvoices();

  return (
    <div className="admin-pile">
      <ResellerEnTete
        titre="Factures"
        intro="Suivi de vos factures revendeur et de leurs échéances de paiement."
      />

      {factures.isPending && <ResellerChargement />}
      {factures.isError && (
        <ResellerErreur error={factures.error} onRetry={() => void factures.refetch()} />
      )}
      {factures.isSuccess &&
        (factures.data.length === 0 ? (
          <ResellerVide>Aucune facture pour le moment.</ResellerVide>
        ) : (
          <section className="carte-lo admin-pile">
            <div className="admin-tbl-wrap">
              <table className="tbl-lo">
                <thead>
                  <tr>
                    <th>Facture</th>
                    <th>Commande</th>
                    <th>Émise le</th>
                    <th>Échéance</th>
                    <th>Montant</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {factures.data.map((facture) => (
                    <tr key={facture.id}>
                      <td>{facture.invoiceNumber}</td>
                      <td>{facture.orderNumber}</td>
                      <td>{formatDate(facture.issuedAt)}</td>
                      <td>{formatDate(facture.dueAt)}</td>
                      <td>{formatXof(facture.amountXof)}</td>
                      <td>{RESELLER_INVOICE_STATUS_LABELS[facture.status] ?? facture.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="admin-note">
              Le téléchargement PDF n'est pas disponible en phase simulée.
            </p>
          </section>
        ))}
    </div>
  );
}
