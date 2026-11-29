import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import { formatXof } from "../format";
import { formatPercent } from "../format-ops";
import { useAdminDeliveryZones } from "../hooks-ops";

/** Zones de livraison : délais annoncés, frais standard et express, seuil de gratuité. */
export function AdminDeliveryPage() {
  const zones = useAdminDeliveryZones();
  const meta = zones.data?.meta;

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Livraisons"
        intro="Zones desservies, délais annoncés au client, frais appliqués et seuil de livraison offerte."
      />

      {meta && (
        <div className="admin-kpis">
          <article className="admin-kpi">
            <small>Livraisons du jour</small>
            <b>{meta.todayDeliveries}</b>
          </article>
          <article className="admin-kpi">
            <small>Livrées dans les délais</small>
            <b>{formatPercent(meta.onTimeRate)}</b>
          </article>
          <article className="admin-kpi">
            <small>Retraits en showroom</small>
            <b>{meta.pickups}</b>
          </article>
          <article className="admin-kpi">
            <small>Frais encaissés</small>
            <b>{formatXof(meta.collectedFeesXof)}</b>
          </article>
        </div>
      )}

      <section className="carte-lo">
        <h2 className="admin-sous-titre">Zones et tarifs</h2>

        {zones.isPending && <AdminChargement lignes={4} />}
        {zones.isError && <AdminErreur error={zones.error} onRetry={() => void zones.refetch()} />}
        {zones.isSuccess && zones.data.data.length === 0 && (
          <AdminVide>Aucune zone de livraison enregistrée.</AdminVide>
        )}

        {zones.isSuccess && zones.data.data.length > 0 && (
          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Région</th>
                  <th>Zone</th>
                  <th>Délai annoncé</th>
                  <th>Frais standard</th>
                  <th>Express</th>
                  <th>Livraison offerte dès</th>
                </tr>
              </thead>
              <tbody>
                {zones.data.data.map((zone) => (
                  <tr key={zone.id}>
                    <td>
                      <b>{zone.region}</b>
                    </td>
                    <td>{zone.zoneLabel}</td>
                    <td>{zone.etaText}</td>
                    <td>{formatXof(zone.standardFeeXof)}</td>
                    <td>
                      {zone.expressAvailable ? (
                        formatXof(zone.expressFeeXof)
                      ) : (
                        <span className="pill ko">Non desservi</span>
                      )}
                    </td>
                    <td>{formatXof(zone.freeShippingThresholdXof)}</td>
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
