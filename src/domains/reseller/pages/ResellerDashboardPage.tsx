import { Link } from "@tanstack/react-router";

import {
  ResellerChargement,
  ResellerEnTete,
  ResellerErreur,
  ResellerVide,
} from "../components/ResellerStates";
import { formatDate, formatXof } from "../format";
import {
  useResellerCart,
  useResellerCreditLine,
  useResellerInvoices,
  useResellerOrders,
} from "../hooks";
import {
  CREDIT_LINE_STATUS_LABELS,
  RESELLER_INVOICE_STATUS_LABELS,
  RESELLER_ORDER_STATUS_LABELS,
} from "../types";

/** Tableau de bord de l'espace revendeur : synthèse des données simulées. */
export function ResellerDashboardPage() {
  const commandes = useResellerOrders();
  const factures = useResellerInvoices();
  const credit = useResellerCreditLine();
  const panier = useResellerCart();

  return (
    <div className="admin-pile">
      <ResellerEnTete
        titre="Tableau de bord revendeur"
        intro="Vue d'ensemble de votre activité B2B : commandes, factures et ligne de crédit."
      />

      <div className="admin-kpis">
        <div className="admin-kpi">
          <span>Commandes</span>
          <b>{commandes.isSuccess ? commandes.data.length : "—"}</b>
        </div>
        <div className="admin-kpi">
          <span>Factures à échoir</span>
          <b>
            {factures.isSuccess
              ? factures.data.filter((facture) => facture.status !== "PAID").length
              : "—"}
          </b>
        </div>
        <div className="admin-kpi">
          <span>Ligne de crédit</span>
          <b>{credit.isSuccess ? formatXof(credit.data.approvedLimitXof) : "—"}</b>
        </div>
        <div className="admin-kpi">
          <span>Panier en cours</span>
          <b>{panier.isSuccess ? `${panier.data.itemCount} article(s)` : "—"}</b>
        </div>
      </div>

      <section className="carte-lo admin-pile">
        <h2 className="admin-sous-titre">Dernières commandes</h2>
        {commandes.isPending && <ResellerChargement />}
        {commandes.isError && (
          <ResellerErreur error={commandes.error} onRetry={() => void commandes.refetch()} />
        )}
        {commandes.isSuccess &&
          (commandes.data.length === 0 ? (
            <ResellerVide>Aucune commande revendeur pour le moment.</ResellerVide>
          ) : (
            <div className="admin-tbl-wrap">
              <table className="tbl-lo">
                <thead>
                  <tr>
                    <th>Numéro</th>
                    <th>Date</th>
                    <th>Statut</th>
                    <th>Total</th>
                    <th>Détail</th>
                  </tr>
                </thead>
                <tbody>
                  {commandes.data.slice(0, 5).map((commande) => (
                    <tr key={commande.id}>
                      <td>{commande.orderNumber}</td>
                      <td>{formatDate(commande.createdAt)}</td>
                      <td>{RESELLER_ORDER_STATUS_LABELS[commande.status] ?? commande.status}</td>
                      <td>{formatXof(commande.totalXof)}</td>
                      <td>
                        <Link
                          to="/revendeur/espace/commandes/$id"
                          params={{ id: commande.id }}
                          className="admin-lien-inline"
                        >
                          Voir
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
      </section>

      <div className="admin-duo">
        <section className="carte-lo admin-pile">
          <h2 className="admin-sous-titre">Factures récentes</h2>
          {factures.isPending && <ResellerChargement lignes={2} />}
          {factures.isError && (
            <ResellerErreur error={factures.error} onRetry={() => void factures.refetch()} />
          )}
          {factures.isSuccess &&
            (factures.data.length === 0 ? (
              <ResellerVide>Aucune facture disponible.</ResellerVide>
            ) : (
              <ul className="liste-lo">
                {factures.data.slice(0, 4).map((facture) => (
                  <li key={facture.id}>
                    <b>{facture.invoiceNumber}</b> · {formatXof(facture.amountXof)} ·{" "}
                    {RESELLER_INVOICE_STATUS_LABELS[facture.status] ?? facture.status} · échéance{" "}
                    {formatDate(facture.dueAt)}
                  </li>
                ))}
              </ul>
            ))}
          <Link to="/revendeur/espace/factures" className="admin-lien-inline">
            Toutes les factures
          </Link>
        </section>

        <section className="carte-lo admin-pile">
          <h2 className="admin-sous-titre">Ligne de crédit</h2>
          {credit.isPending && <ResellerChargement lignes={2} />}
          {credit.isError && (
            <ResellerErreur error={credit.error} onRetry={() => void credit.refetch()} />
          )}
          {credit.isSuccess && (
            <p>
              Statut : <b>{CREDIT_LINE_STATUS_LABELS[credit.data.status] ?? credit.data.status}</b>
              <br />
              Plafond approuvé : <b>{formatXof(credit.data.approvedLimitXof)}</b>
              <br />
              Délai de paiement : <b>{credit.data.paymentTermDays} jours</b>
            </p>
          )}
          <Link to="/revendeur/espace/credit" className="admin-lien-inline">
            Gérer la ligne de crédit
          </Link>
        </section>
      </div>
    </div>
  );
}
