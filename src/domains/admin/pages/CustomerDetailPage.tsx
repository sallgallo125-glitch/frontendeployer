import { Link } from "@tanstack/react-router";

import { AdminChargement, AdminErreur } from "../components/AdminStates";
import { formatDate, formatXof } from "../format";
import { useAdminCustomer } from "../hooks";

export function AdminCustomerDetailPage({ id }: { id: string }) {
  const client = useAdminCustomer(id);

  return (
    <div className="admin-pile">
      <Link to="/admin/clients" className="admin-lien-inline">
        ← Retour à la liste des clients
      </Link>

      {client.isPending && <AdminChargement lignes={3} />}
      {client.isError && <AdminErreur error={client.error} onRetry={() => void client.refetch()} />}

      {client.isSuccess && (
        <>
          <header className="admin-tete">
            <h1>
              {client.data.firstName} {client.data.lastName}
            </h1>
            <p>
              Client depuis le {formatDate(client.data.createdAt)} ·{" "}
              <span className={`etiquette ${client.data.status === "ACTIVE" ? "vert" : "gris"}`}>
                {client.data.status === "ACTIVE" ? "Actif" : "Inactif"}
              </span>
            </p>
          </header>

          <div className="admin-duo">
            <section className="carte-lo">
              <h2 className="admin-sous-titre">Coordonnées</h2>
              <dl className="infos-lo">
                <div className="info-lo">
                  <dt>E-mail</dt>
                  <dd>{client.data.email}</dd>
                </div>
                <div className="info-lo">
                  <dt>Téléphone</dt>
                  <dd>{client.data.phone}</dd>
                </div>
                <div className="info-lo">
                  <dt>Ville</dt>
                  <dd>{client.data.city}</dd>
                </div>
              </dl>
            </section>

            <section className="carte-lo">
              <h2 className="admin-sous-titre">Activité</h2>
              <dl className="infos-lo">
                <div className="info-lo">
                  <dt>Commandes</dt>
                  <dd>{client.data.ordersCount}</dd>
                </div>
                <div className="info-lo">
                  <dt>Total dépensé</dt>
                  <dd>{formatXof(client.data.totalSpentXof)}</dd>
                </div>
                <div className="info-lo">
                  <dt>Fidélité Lo+</dt>
                  <dd>
                    {client.data.loyaltyTierCode} · {client.data.loyaltyPoints} points
                  </dd>
                </div>
                <div className="info-lo">
                  <dt>Dernière commande</dt>
                  <dd>{client.data.lastOrderAt ? formatDate(client.data.lastOrderAt) : "—"}</dd>
                </div>
              </dl>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
