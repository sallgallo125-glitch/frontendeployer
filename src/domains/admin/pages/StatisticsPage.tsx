import { AdminChargement, AdminEnTete, AdminErreur } from "../components/AdminStates";
import { formatXof } from "../format";
import { formatCount, formatPercent, TREND_LABELS } from "../format-ops";
import { useAdminStatistics } from "../hooks-ops";

/** Statistiques du site : ventes par catégorie, moyens de paiement, sources de trafic, best-sellers. */
export function AdminStatisticsPage() {
  const stats = useAdminStatistics();
  const maxCategorie = Math.max(1, ...(stats.data?.categorySales.map((l) => l.revenueXof) ?? [1]));

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Statistiques"
        intro="Ce que les chiffres du site racontent : catégories qui vendent, paiements choisis, origine des visiteurs."
      />

      {stats.isPending && <AdminChargement lignes={5} />}
      {stats.isError && <AdminErreur error={stats.error} onRetry={() => void stats.refetch()} />}

      {stats.isSuccess && (
        <>
          <section className="carte-lo">
            <h2 className="admin-sous-titre">Ventes par catégorie</h2>
            <div className="mini-graph" role="img" aria-label="Ventes par catégorie">
              {stats.data.categorySales.map((ligne) => (
                <div
                  key={ligne.category}
                  className="bar"
                  style={{ height: `${Math.round((ligne.revenueXof / maxCategorie) * 100)}%` }}
                  title={`${ligne.category} : ${formatXof(ligne.revenueXof)}`}
                >
                  <span>{ligne.category}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="carte-lo">
            <h2 className="admin-sous-titre">Moyens de paiement</h2>
            <div className="admin-tbl-wrap">
              <table className="tbl-lo">
                <thead>
                  <tr>
                    <th>Moyen de paiement</th>
                    <th>Part des commandes</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.data.payments.map((ligne) => (
                    <tr key={ligne.method}>
                      <td>
                        <b>{ligne.method}</b>
                      </td>
                      <td>
                        <span className="stock-jauge" style={{ width: "160px" }}>
                          <i className="ok" style={{ width: `${ligne.share}%` }} />
                        </span>
                        {formatPercent(ligne.share)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="carte-lo">
            <h2 className="admin-sous-titre">Sources de trafic</h2>
            <div className="admin-tbl-wrap">
              <table className="tbl-lo">
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Part des visites</th>
                    <th>Tendance</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.data.traffic.map((ligne) => (
                    <tr key={ligne.source}>
                      <td>
                        <b>{ligne.source}</b>
                      </td>
                      <td>{formatPercent(ligne.share)}</td>
                      <td>{TREND_LABELS[ligne.trend] ?? ligne.trend}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="carte-lo">
            <h2 className="admin-sous-titre">Produits les plus vendus</h2>
            <div className="admin-tbl-wrap">
              <table className="tbl-lo">
                <thead>
                  <tr>
                    <th>Rang</th>
                    <th>Produit</th>
                    <th>Unités</th>
                    <th>Chiffre d’affaires</th>
                    <th>Marge</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.data.topProducts.map((ligne) => (
                    <tr key={ligne.rank}>
                      <td>{ligne.rank}</td>
                      <td>
                        <b>{ligne.name}</b>
                      </td>
                      <td>{formatCount(ligne.units)}</td>
                      <td>{formatXof(ligne.revenueXof)}</td>
                      <td>{formatPercent(ligne.marginRate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
