import { Link } from "@tanstack/react-router";

import {
  ResellerChargement,
  ResellerEnTete,
  ResellerErreur,
  ResellerVide,
} from "../components/ResellerStates";
import { formatDate, formatXof } from "../format";
import { useResellerOrders } from "../hooks";
import { RESELLER_ORDER_STATUS_LABELS } from "../types";

/** Liste des commandes revendeur simulées. */
export function ResellerOrdersPage() {
  const commandes = useResellerOrders();

  return (
    <div className="admin-pile">
      <ResellerEnTete
        titre="Commandes revendeur"
        intro="Historique de vos commandes B2B, avec leurs conditions de paiement."
      />

      {commandes.isPending && <ResellerChargement />}
      {commandes.isError && (
        <ResellerErreur error={commandes.error} onRetry={() => void commandes.refetch()} />
      )}
      {commandes.isSuccess &&
        (commandes.data.length === 0 ? (
          <ResellerVide>Aucune commande revendeur pour le moment.</ResellerVide>
        ) : (
          <section className="carte-lo">
            <div className="admin-tbl-wrap">
              <table className="tbl-lo">
                <thead>
                  <tr>
                    <th>Numéro</th>
                    <th>Date</th>
                    <th>Articles</th>
                    <th>Statut</th>
                    <th>Paiement</th>
                    <th>Total</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {commandes.data.map((commande) => (
                    <tr key={commande.id}>
                      <td>{commande.orderNumber}</td>
                      <td>{formatDate(commande.createdAt)}</td>
                      <td>{commande.items.length}</td>
                      <td>{RESELLER_ORDER_STATUS_LABELS[commande.status] ?? commande.status}</td>
                      <td>{commande.paymentTermsDays} jours</td>
                      <td>{formatXof(commande.totalXof)}</td>
                      <td>
                        <Link
                          to="/revendeur/espace/commandes/$id"
                          params={{ id: commande.id }}
                          className="admin-lien-inline"
                        >
                          Détail
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
    </div>
  );
}
