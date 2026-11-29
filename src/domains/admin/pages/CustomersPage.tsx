import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import { formatDate, formatXof } from "../format";
import { useAdminCustomers } from "../hooks";

const STATUTS = [
  { value: "", label: "Tous les statuts" },
  { value: "ACTIVE", label: "Actifs" },
  { value: "INACTIVE", label: "Inactifs" },
];

export function AdminCustomersPage() {
  const [recherche, setRecherche] = useState("");
  const [statut, setStatut] = useState("");
  const clients = useAdminCustomers(recherche, statut);

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Clients"
        intro="Recherchez un client, consultez son palier de fidélité et son chiffre d'affaires."
      />

      <section className="carte-lo">
        <div className="admin-filtres">
          <div className="champ">
            <label htmlFor="adm-q">Recherche</label>
            <input
              id="adm-q"
              type="search"
              placeholder="Nom, e-mail ou ville…"
              value={recherche}
              onChange={(event) => setRecherche(event.target.value)}
            />
          </div>
          <div className="champ">
            <label htmlFor="adm-statut">Statut</label>
            <select
              id="adm-statut"
              value={statut}
              onChange={(event) => setStatut(event.target.value)}
            >
              {STATUTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {clients.isPending && <AdminChargement lignes={4} />}
        {clients.isError && (
          <AdminErreur error={clients.error} onRetry={() => void clients.refetch()} />
        )}
        {clients.isSuccess && clients.data.length === 0 && (
          <AdminVide>Aucun client ne correspond à cette recherche.</AdminVide>
        )}

        {clients.isSuccess && clients.data.length > 0 && (
          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Ville</th>
                  <th>Palier</th>
                  <th>Commandes</th>
                  <th>Total dépensé</th>
                  <th>Inscrit le</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {clients.data.map((client) => (
                  <tr key={client.id}>
                    <td>
                      <Link
                        to="/admin/clients/$id"
                        params={{ id: client.id }}
                        className="admin-lien-inline"
                      >
                        {client.firstName} {client.lastName}
                      </Link>
                      <br />
                      <small>{client.email}</small>
                    </td>
                    <td>{client.city}</td>
                    <td>
                      {client.loyaltyTierCode} · {client.loyaltyPoints} pts
                    </td>
                    <td>{client.ordersCount}</td>
                    <td>{formatXof(client.totalSpentXof)}</td>
                    <td>{formatDate(client.createdAt)}</td>
                    <td>
                      <span className={`etiquette ${client.status === "ACTIVE" ? "vert" : "gris"}`}>
                        {client.status === "ACTIVE" ? "Actif" : "Inactif"}
                      </span>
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
