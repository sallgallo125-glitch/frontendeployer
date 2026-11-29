import { AdminChargement, AdminEnTete, AdminErreur } from "../components/AdminStates";
import { formatXof } from "../format";
import { formatPercent, TREND_LABELS } from "../format-ops";
import { useAdminPerformance } from "../hooks-ops";

/** Performance commerciale : chiffre d'affaires mensuel, objectifs, canaux et marges. */
export function AdminPerformancePage() {
  const performance = useAdminPerformance();
  const resume = performance.data?.meta.summary;
  const mois = performance.data?.data.months ?? [];
  const maxCa = Math.max(1, ...mois.map((ligne) => ligne.revenueXof));

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Performance"
        intro="Chiffre d’affaires des douze derniers mois, atteinte des objectifs, canaux de vente et marges."
      />

      {performance.isPending && <AdminChargement lignes={5} />}
      {performance.isError && (
        <AdminErreur error={performance.error} onRetry={() => void performance.refetch()} />
      )}

      {resume && (
        <div className="admin-kpis">
          <article className="admin-kpi">
            <small>Chiffre d’affaires 12 mois</small>
            <b>{formatXof(resume.revenueXof)}</b>
          </article>
          <article className="admin-kpi">
            <small>Commandes</small>
            <b>{resume.orders.toLocaleString("fr-FR")}</b>
          </article>
          <article className="admin-kpi">
            <small>Panier moyen</small>
            <b>{formatXof(resume.averageBasketXof)}</b>
          </article>
          <article className="admin-kpi">
            <small>Taux de marge</small>
            <b>{formatPercent(resume.marginRate)}</b>
          </article>
          <article className="admin-kpi">
            <small>Écart à l’objectif</small>
            <b>
              {resume.targetGapPercent >= 0 ? "+" : ""}
              {formatPercent(resume.targetGapPercent)}
            </b>
          </article>
        </div>
      )}

      {performance.isSuccess && mois.length > 0 && (
        <section className="carte-lo">
          <h2 className="admin-sous-titre">Chiffre d’affaires par mois</h2>
          <div
            className="mini-graph"
            role="img"
            aria-label="Histogramme du chiffre d’affaires mensuel"
          >
            {mois.map((ligne) => (
              <div
                key={ligne.month}
                className="bar"
                style={{ height: `${Math.round((ligne.revenueXof / maxCa) * 100)}%` }}
                title={`${ligne.month} : ${formatXof(ligne.revenueXof)}`}
              >
                <span>{ligne.month}</span>
              </div>
            ))}
          </div>

          <div className="admin-tbl-wrap" style={{ marginTop: "32px" }}>
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Mois</th>
                  <th>Chiffre d’affaires</th>
                  <th>Commandes</th>
                  <th>Panier moyen</th>
                  <th>Marge</th>
                  <th>Objectif</th>
                  <th>Écart</th>
                </tr>
              </thead>
              <tbody>
                {mois.map((ligne) => (
                  <tr key={ligne.month}>
                    <td>
                      <b>{ligne.month}</b>
                    </td>
                    <td>{formatXof(ligne.revenueXof)}</td>
                    <td>{ligne.orders}</td>
                    <td>{formatXof(ligne.averageBasketXof)}</td>
                    <td>{formatPercent(ligne.marginRate)}</td>
                    <td>{formatXof(ligne.targetXof)}</td>
                    <td>
                      <span className={`pill ${ligne.gapPercent >= 0 ? "ok" : "ko"}`}>
                        {ligne.gapPercent >= 0 ? "+" : ""}
                        {formatPercent(ligne.gapPercent)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {performance.isSuccess && (
        <section className="carte-lo">
          <h2 className="admin-sous-titre">Canaux de vente</h2>
          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Canal</th>
                  <th>Chiffre d’affaires</th>
                  <th>Part</th>
                  <th>Tendance</th>
                </tr>
              </thead>
              <tbody>
                {performance.data.data.channels.map((canal) => (
                  <tr key={canal.channel}>
                    <td>
                      <b>{canal.channel}</b>
                    </td>
                    <td>{formatXof(canal.revenueXof)}</td>
                    <td>{formatPercent(canal.share)}</td>
                    <td>{TREND_LABELS[canal.trend] ?? canal.trend}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {performance.isSuccess && (
        <section className="carte-lo">
          <h2 className="admin-sous-titre">Marge par catégorie</h2>
          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Catégorie</th>
                  <th>Chiffre d’affaires</th>
                  <th>Taux de marge</th>
                  <th>Tendance</th>
                </tr>
              </thead>
              <tbody>
                {performance.data.data.categories.map((categorie) => (
                  <tr key={categorie.category}>
                    <td>
                      <b>{categorie.category}</b>
                    </td>
                    <td>{formatXof(categorie.revenueXof)}</td>
                    <td>{formatPercent(categorie.marginRate)}</td>
                    <td>{TREND_LABELS[categorie.trend] ?? categorie.trend}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
