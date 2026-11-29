import { useState } from "react";

import { apiErrorMessage } from "@/lib/api-client";

import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import { formatDate, formatXof } from "../format";
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONES } from "../format-ops";
import { useAdminOrders, useUpdateOrderStatus } from "../hooks-ops";
import { ADMIN_ORDER_STATUSES } from "../schemas-ops";

/** Suivi des commandes : filtres, montants et changement de statut. */
export function AdminOrdersPage() {
  const [statut, setStatut] = useState("");
  const [recherche, setRecherche] = useState("");
  const commandes = useAdminOrders(statut, recherche);
  const majStatut = useUpdateOrderStatus();
  const meta = commandes.data?.meta;

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Commandes"
        intro="Toutes les commandes du site et des showrooms : paiement, préparation, expédition, retours."
      />

      {meta && (
        <div className="admin-kpis">
          <article className="admin-kpi">
            <small>À préparer</small>
            <b>{meta.toPrepare}</b>
          </article>
          <article className="admin-kpi">
            <small>En livraison</small>
            <b>{meta.shipping}</b>
          </article>
          <article className="admin-kpi">
            <small>Paiements en attente</small>
            <b>{meta.unpaid}</b>
          </article>
          <article className="admin-kpi">
            <small>Retours en cours</small>
            <b>{meta.returns}</b>
          </article>
        </div>
      )}

      <section className="carte-lo">
        <div className="admin-filtres">
          <div className="champ">
            <label htmlFor="cmd-q">Rechercher</label>
            <input
              id="cmd-q"
              type="search"
              value={recherche}
              placeholder="Numéro de commande ou client"
              onChange={(event) => setRecherche(event.target.value)}
            />
          </div>
          <div className="champ">
            <label htmlFor="cmd-statut">Statut</label>
            <select
              id="cmd-statut"
              value={statut}
              onChange={(event) => setStatut(event.target.value)}
            >
              <option value="">Tous les statuts</option>
              {ADMIN_ORDER_STATUSES.map((code) => (
                <option key={code} value={code}>
                  {ORDER_STATUS_LABELS[code]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {commandes.isPending && <AdminChargement lignes={5} />}
        {commandes.isError && (
          <AdminErreur error={commandes.error} onRetry={() => void commandes.refetch()} />
        )}
        {commandes.isSuccess && commandes.data.data.length === 0 && (
          <AdminVide>Aucune commande pour ce filtre.</AdminVide>
        )}

        {majStatut.isError && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(majStatut.error, "Le changement de statut a échoué.")}
          </p>
        )}

        {commandes.isSuccess && commandes.data.data.length > 0 && (
          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Commande</th>
                  <th>Client</th>
                  <th>Articles</th>
                  <th>Montant</th>
                  <th>Livraison</th>
                  <th>Paiement</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {commandes.data.data.map((commande) => (
                  <tr key={commande.id}>
                    <td>
                      <b>{commande.reference}</b>
                      <br />
                      <small>{formatDate(commande.createdAt)}</small>
                    </td>
                    <td>{commande.customerName}</td>
                    <td>{commande.itemsCount}</td>
                    <td>{formatXof(commande.totalXof)}</td>
                    <td>{commande.deliveryLabel}</td>
                    <td>{commande.paymentMethod}</td>
                    <td>
                      <span className={`pill ${ORDER_STATUS_TONES[commande.status]}`}>
                        {ORDER_STATUS_LABELS[commande.status]}
                      </span>
                      <label className="sr-only-lo" htmlFor={`cmd-${commande.id}`}>
                        Statut de la commande {commande.reference}
                      </label>
                      <select
                        id={`cmd-${commande.id}`}
                        value={commande.status}
                        disabled={majStatut.isPending}
                        onChange={(event) =>
                          majStatut.mutate({ id: commande.id, status: event.target.value })
                        }
                      >
                        {ADMIN_ORDER_STATUSES.map((code) => (
                          <option key={code} value={code}>
                            {ORDER_STATUS_LABELS[code]}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
