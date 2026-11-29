import { useState } from "react";

import { apiErrorMessage } from "@/lib/api-client";

import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import { formatDate } from "../format";
import { SAV_STATUS_LABELS, SAV_STATUS_TONES } from "../format-ops";
import { useAdminSavTickets, useUpdateSavStatus } from "../hooks-ops";
import { ADMIN_SAV_STATUSES } from "../schemas-ops";

/** Tickets du service après-vente : appareil, panne, garantie et avancement de la réparation. */
export function AdminSavPage() {
  const [statut, setStatut] = useState("");
  const tickets = useAdminSavTickets(statut);
  const majStatut = useUpdateSavStatus();
  const meta = tickets.data?.meta;

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Tickets SAV"
        intro="Réparations en atelier : appareil déposé, panne constatée, garantie et technicien affecté."
      />

      {meta && (
        <div className="admin-kpis">
          <article className="admin-kpi">
            <small>Tickets ouverts</small>
            <b>{meta.open}</b>
          </article>
          <article className="admin-kpi">
            <small>Sous garantie</small>
            <b>{meta.underWarranty}</b>
          </article>
          <article className="admin-kpi">
            <small>Prêts à restituer</small>
            <b>{meta.ready}</b>
          </article>
          <article className="admin-kpi">
            <small>Total affiché</small>
            <b>{meta.total}</b>
          </article>
        </div>
      )}

      <section className="carte-lo">
        <div className="admin-filtres">
          <div className="champ">
            <label htmlFor="sav-statut">Étape</label>
            <select
              id="sav-statut"
              value={statut}
              onChange={(event) => setStatut(event.target.value)}
            >
              <option value="">Toutes les étapes</option>
              {ADMIN_SAV_STATUSES.map((code) => (
                <option key={code} value={code}>
                  {SAV_STATUS_LABELS[code]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {tickets.isPending && <AdminChargement lignes={4} />}
        {tickets.isError && (
          <AdminErreur error={tickets.error} onRetry={() => void tickets.refetch()} />
        )}
        {tickets.isSuccess && tickets.data.data.length === 0 && (
          <AdminVide>Aucun ticket pour cette étape.</AdminVide>
        )}

        {majStatut.isError && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(majStatut.error, "Le changement d’étape a échoué.")}
          </p>
        )}

        {tickets.isSuccess && tickets.data.data.length > 0 && (
          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Client</th>
                  <th>Appareil</th>
                  <th>Panne</th>
                  <th>Garantie</th>
                  <th>Technicien</th>
                  <th>Étape</th>
                </tr>
              </thead>
              <tbody>
                {tickets.data.data.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>
                      <b>{ticket.reference}</b>
                      <br />
                      <small>{formatDate(ticket.openedAt)}</small>
                    </td>
                    <td>{ticket.customerName}</td>
                    <td>{ticket.device}</td>
                    <td>{ticket.issue}</td>
                    <td>
                      {ticket.underWarranty ? (
                        <span className="pill ok">Sous garantie</span>
                      ) : (
                        <span className="pill att">Hors garantie</span>
                      )}
                    </td>
                    <td>{ticket.technician}</td>
                    <td>
                      <span className={`pill ${SAV_STATUS_TONES[ticket.status]}`}>
                        {SAV_STATUS_LABELS[ticket.status]}
                      </span>
                      <label className="sr-only-lo" htmlFor={`sav-${ticket.id}`}>
                        Étape du ticket {ticket.reference}
                      </label>
                      <select
                        id={`sav-${ticket.id}`}
                        value={ticket.status}
                        disabled={majStatut.isPending}
                        onChange={(event) =>
                          majStatut.mutate({ id: ticket.id, status: event.target.value })
                        }
                      >
                        {ADMIN_SAV_STATUSES.map((code) => (
                          <option key={code} value={code}>
                            {SAV_STATUS_LABELS[code]}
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
