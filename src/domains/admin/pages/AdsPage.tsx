import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import {
  CAMPAIGN_STATUS_LABELS,
  CAMPAIGN_STATUS_TONES,
  formatCount,
  formatPercent,
} from "../format-ops";
import { useAdminAds } from "../hooks-ops";

/** Emplacements publicitaires du site et pop-ups programmées. */
export function AdminAdsPage() {
  const pub = useAdminAds();
  const meta = pub.data?.meta;

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Publicité et pop-ups"
        intro="Bannières affichées sur le site, pop-ups déclenchées par événement et résultats de chaque emplacement."
      />

      {meta && (
        <div className="admin-kpis">
          <article className="admin-kpi">
            <small>Campagnes diffusées</small>
            <b>{meta.running}</b>
          </article>
          <article className="admin-kpi">
            <small>Impressions</small>
            <b>{formatCount(meta.impressions)}</b>
          </article>
          <article className="admin-kpi">
            <small>Clics</small>
            <b>{formatCount(meta.clicks)}</b>
          </article>
          <article className="admin-kpi">
            <small>Taux de clic</small>
            <b>{formatPercent(meta.clickRate, 2)}</b>
          </article>
          <article className="admin-kpi">
            <small>Pop-ups programmées</small>
            <b>{meta.popupsScheduled}</b>
          </article>
        </div>
      )}

      {pub.isPending && <AdminChargement lignes={5} />}
      {pub.isError && <AdminErreur error={pub.error} onRetry={() => void pub.refetch()} />}

      {pub.isSuccess && (
        <>
          <section className="carte-lo">
            <h2 className="admin-sous-titre">Emplacements publicitaires</h2>
            {pub.data.data.ads.length === 0 ? (
              <AdminVide>Aucune campagne enregistrée.</AdminVide>
            ) : (
              <div className="admin-tbl-wrap">
                <table className="tbl-lo">
                  <thead>
                    <tr>
                      <th>Campagne</th>
                      <th>Emplacement</th>
                      <th>Format</th>
                      <th>Période</th>
                      <th>Impressions</th>
                      <th>Clics</th>
                      <th>Taux de clic</th>
                      <th>Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pub.data.data.ads.map((campagne) => (
                      <tr key={campagne.id}>
                        <td>
                          <b>{campagne.name}</b>
                        </td>
                        <td>{campagne.placement}</td>
                        <td>{campagne.format}</td>
                        <td>{campagne.period}</td>
                        <td>{formatCount(campagne.impressions)}</td>
                        <td>{formatCount(campagne.clicks)}</td>
                        <td>
                          {campagne.impressions === 0
                            ? "—"
                            : formatPercent((campagne.clicks / campagne.impressions) * 100, 2)}
                        </td>
                        <td>
                          <span className={`pill ${CAMPAIGN_STATUS_TONES[campagne.status]}`}>
                            {CAMPAIGN_STATUS_LABELS[campagne.status]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="carte-lo">
            <h2 className="admin-sous-titre">Pop-ups</h2>
            {pub.data.data.popups.length === 0 ? (
              <AdminVide>Aucune pop-up programmée.</AdminVide>
            ) : (
              <div className="admin-tbl-wrap">
                <table className="tbl-lo">
                  <thead>
                    <tr>
                      <th>Pop-up</th>
                      <th>Événement</th>
                      <th>Déclencheur</th>
                      <th>Pages</th>
                      <th>Période</th>
                      <th>Affichages</th>
                      <th>Conversion</th>
                      <th>Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pub.data.data.popups.map((popup) => (
                      <tr key={popup.id}>
                        <td>
                          <b>{popup.name}</b>
                        </td>
                        <td>{popup.event}</td>
                        <td>{popup.trigger}</td>
                        <td>{popup.pages}</td>
                        <td>{popup.period}</td>
                        <td>{formatCount(popup.views)}</td>
                        <td>{formatPercent(popup.conversionRate, 2)}</td>
                        <td>
                          <span className={`pill ${CAMPAIGN_STATUS_TONES[popup.status]}`}>
                            {CAMPAIGN_STATUS_LABELS[popup.status]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
