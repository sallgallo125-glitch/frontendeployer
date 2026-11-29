import { Link } from "@tanstack/react-router";

import { AdminChargement, AdminEnTete, AdminErreur } from "../components/AdminStates";
import { formatDate, formatXof } from "../format";
import { useAdminDashboard } from "../hooks";

export function AdminDashboardPage() {
  const tableau = useAdminDashboard();

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Tableau de bord"
        intro="Vue d'ensemble des ventes, du contenu et des programmes LO Multimédia."
      />

      {tableau.isPending && <AdminChargement lignes={4} />}
      {tableau.isError && (
        <AdminErreur error={tableau.error} onRetry={() => void tableau.refetch()} />
      )}

      {tableau.isSuccess && (
        <>
          <div className="admin-kpis">
            <article className="admin-kpi">
              <small>Chiffre d'affaires</small>
              <b>{formatXof(tableau.data.kpis.revenueXof)}</b>
            </article>
            <article className="admin-kpi">
              <small>Commandes</small>
              <b>{tableau.data.kpis.ordersCount}</b>
            </article>
            <article className="admin-kpi">
              <small>Clients</small>
              <b>{tableau.data.kpis.customersCount}</b>
            </article>
            <article className="admin-kpi">
              <small>Panier moyen</small>
              <b>{formatXof(tableau.data.kpis.averageBasketXof)}</b>
            </article>
          </div>

          <div className="admin-duo">
            <section className="carte-lo">
              <h2 className="admin-sous-titre">Programmes</h2>
              <div className="liste-lo">
                <div className="ligne-lo">
                  <div className="principal">
                    <b>Contenu éditorial</b>
                    <small>
                      {tableau.data.content.articlesCount} articles ·{" "}
                      {tableau.data.content.faqsCount} questions FAQ
                    </small>
                  </div>
                  <Link to="/admin/contenu" className="admin-lien-inline">
                    Gérer
                  </Link>
                </div>
                <div className="ligne-lo">
                  <div className="principal">
                    <b>Fidélité Lo+</b>
                    <small>
                      {tableau.data.loyalty.tiersCount} paliers ·{" "}
                      {tableau.data.loyalty.rewardsCount} articles d'échange ·{" "}
                      {tableau.data.loyalty.referrerPoints} points par parrainage
                    </small>
                  </div>
                  <Link to="/admin/lo-plus" className="admin-lien-inline">
                    Gérer
                  </Link>
                </div>
                <div className="ligne-lo">
                  <div className="principal">
                    <b>Cartes cadeaux</b>
                    <small>
                      {tableau.data.giftCards.total} émises · {tableau.data.giftCards.pending} à
                      activer · encours {formatXof(tableau.data.giftCards.outstandingBalanceXof)}
                    </small>
                  </div>
                  <Link to="/admin/lo-plus/cartes-cadeaux" className="admin-lien-inline">
                    Gérer
                  </Link>
                </div>
                <div className="ligne-lo">
                  <div className="principal">
                    <b>Bannières marketing</b>
                    <small>
                      {tableau.data.marketing.activeBannersCount} actives sur{" "}
                      {tableau.data.marketing.bannersCount}
                    </small>
                  </div>
                  <Link to="/admin/marketing" className="admin-lien-inline">
                    Gérer
                  </Link>
                </div>
                <div className="ligne-lo">
                  <div className="principal">
                    <b>Candidatures revendeurs</b>
                    <small>
                      {tableau.data.resellers.pending} en attente sur {tableau.data.resellers.total}
                    </small>
                  </div>
                  <Link to="/admin/revendeurs" className="admin-lien-inline">
                    Gérer
                  </Link>
                </div>
              </div>
            </section>

            <section className="carte-lo">
              <h2 className="admin-sous-titre">Derniers clients</h2>
              <div className="liste-lo">
                {tableau.data.recentCustomers.map((client) => (
                  <Link
                    key={client.id}
                    to="/admin/clients/$id"
                    params={{ id: client.id }}
                    className="ligne-lo admin-ligne-lien"
                  >
                    <div className="principal">
                      <b>
                        {client.firstName} {client.lastName}
                      </b>
                      <small>
                        {client.city} · inscrit le {formatDate(client.createdAt)}
                      </small>
                    </div>
                    <span className="prix-lo">{formatXof(client.totalSpentXof)}</span>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
