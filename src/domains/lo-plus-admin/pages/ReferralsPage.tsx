import { useState } from "react";

import { ClientLink } from "../components/shared";
import { EmptyState, ErrorBox, Kpi, Loading, Pill, ViewHead } from "../components/ui";
import { F, N, fmtDate } from "../format";
import { useLoPlusReferrals } from "../hooks";

/** Parrainage (prototype : renderParrainage). */
export function ReferralsPage() {
  const referrals = useLoPlusReferrals();
  const [status, setStatus] = useState<"" | "ACTIVE" | "REGISTERED">("");
  if (referrals.isPending) return <Loading />;
  if (referrals.isError)
    return <ErrorBox error={referrals.error} onRetry={() => void referrals.refetch()} />;
  const r = referrals.data;
  const rows = status ? r.rows.filter((x) => x.status === status) : r.rows;

  return (
    <>
      <ViewHead
        title="Parrainage"
        sub="Un client en recommande un autre : chacun est récompensé quand le filleul fait un premier achat significatif."
      />
      <div className="grid grid-4">
        <Kpi
          label="Parrainages actifs"
          value={String(r.kpis.active)}
          foot={`premier achat de ${F(r.rules.minPurchaseXof)} atteint`}
          icon="heart"
          tone="good"
          onClick={() => setStatus("ACTIVE")}
        />
        <Kpi
          label="En attente"
          value={String(r.kpis.registered)}
          foot="inscrits, pas encore actifs"
          icon="clock"
          tone={r.kpis.registered ? "warn" : ""}
          onClick={() => setStatus("REGISTERED")}
        />
        <Kpi
          label="Points distribués"
          value={
            <>
              {N(r.kpis.pointsGiven)} <small>pts</small>
            </>
          }
          foot="parrains et filleuls"
          icon="coins"
        />
        <Kpi
          label="Parrains"
          value={String(r.kpis.referrers)}
          foot={`${r.rules.referrerPoints} pts au parrain, ${r.rules.refereePoints} pts au filleul`}
          icon="users"
        />
      </div>
      <div className="card">
        <div className="card-title">
          <div>
            <h3>Tous les parrainages</h3>
            <span className="sub">
              {N(rows.length)} sur {N(r.rows.length)} · +{r.rules.sharePoints} pts par partage du
              code, une fois par réseau et par mois
            </span>
          </div>
        </div>
        <div className="toolbar">
          <div className="seg">
            {(
              [
                ["", "Tous"],
                ["ACTIVE", "Actifs"],
                ["REGISTERED", "En attente"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={status === key ? "active" : ""}
                onClick={() => setStatus(key)}
              >
                {label}
                {key && <span className="c">{r.rows.filter((x) => x.status === key).length}</span>}
              </button>
            ))}
          </div>
        </div>
        {rows.length ? (
          <div className="table-wrap mt-12">
            <table>
              <thead>
                <tr>
                  <th>Parrain</th>
                  <th>Filleul</th>
                  <th>Date</th>
                  <th>Statut</th>
                  <th className="num">Points</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((x) => (
                  <tr key={x.id}>
                    <td>
                      <ClientLink id={x.referrerId} name={x.referrerName} />
                      <div className="cell-sub mono">{x.referrerCode}</div>
                    </td>
                    <td className="cell-main">{x.refereeName}</td>
                    <td>{fmtDate(x.date)}</td>
                    <td>
                      {x.status === "ACTIVE" ? (
                        <Pill tone="good">Actif</Pill>
                      ) : (
                        <Pill tone="warning">Inscrit</Pill>
                      )}
                    </td>
                    <td className="num">
                      {x.status === "ACTIVE" ? (
                        `+${x.points} / +${r.rules.refereePoints}`
                      ) : (
                        <span className="muted">
                          +{r.rules.referrerPoints} / +{r.rules.refereePoints} à venir
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Aucun parrainage ne correspond" sub="Modifiez le statut." />
        )}
      </div>
    </>
  );
}
