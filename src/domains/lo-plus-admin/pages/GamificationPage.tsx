import { useState } from "react";

import { ErrorBox, Icon, Kpi, Loading, Pill, ViewHead } from "../components/ui";
import { N } from "../format";
import { useLoPlusGamification } from "../hooks";

/** Icônes du prototype pour chaque badge (BADGES[].ico). */
const BADGE_ICONS: Record<string, string> = {
  PREMIER_ACHAT: "star",
  PROMO_SILVER: "medal",
  PROMO_GOLD: "medal",
  PROMO_PLATINUM: "crown",
  PARRAIN_5: "users",
  PARRAIN_10: "users",
  STREAK_3: "zap",
  STREAK_6: "zap",
  STREAK_12: "zap",
  AVIS_5: "star",
  LMCARE: "shield",
  ANNIVERSAIRE: "gift",
};

/** Badges et défis (prototype : renderGamif). */
export function GamificationPage() {
  const gamification = useLoPlusGamification();
  const [tab, setTab] = useState<"badges" | "defis">("badges");
  if (gamification.isPending) return <Loading />;
  if (gamification.isError)
    return <ErrorBox error={gamification.error} onRetry={() => void gamification.refetch()} />;
  const g = gamification.data;
  const pct = (n: number) => (g.clients ? Math.round((100 * n) / g.clients) : 0);
  const awarded = g.badges.reduce((t, b) => t + b.holders, 0);

  return (
    <>
      <ViewHead
        title="Badges et défis"
        sub="Des récompenses qui donnent envie de revenir : badges et défis du mois."
      />
      <div className="grid grid-4">
        <Kpi
          label="Badges attribués"
          value={N(awarded)}
          foot={`${g.badges.length} badges différents`}
          icon="medal"
          onClick={() => setTab("badges")}
        />
        <Kpi
          label="Défis réussis"
          value={N(g.challenges.reduce((t, c) => t + c.completed, 0))}
          foot={`${g.challenges.length} défis proposés`}
          icon="target"
          tone="good"
          onClick={() => setTab("defis")}
        />
        <Kpi
          label="Clients suivis"
          value={N(g.clients)}
          foot="Progression calculée à chaque événement"
          icon="users"
        />
        <Kpi
          label="Points bonus possibles"
          value={
            <>
              {N(g.badges.reduce((t, b) => t + b.points, 0))} <small>pts</small>
            </>
          }
          foot="En obtenant tous les badges"
          icon="coins"
        />
      </div>
      <div className="tabbar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "badges"}
          className={`tabbtn${tab === "badges" ? " active" : ""}`}
          onClick={() => setTab("badges")}
        >
          <Icon name="medal" size={14} /> Badges
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "defis"}
          className={`tabbtn${tab === "defis" ? " active" : ""}`}
          onClick={() => setTab("defis")}
        >
          <Icon name="target" size={14} /> Défis
        </button>
      </div>
      {tab === "badges" ? (
        <div className="gmf-grid">
          {g.badges.map((b) => (
            <div key={b.code} className="card gmf-badge">
              <div className="gmf-b-top">
                <span className={`gmf-medal${b.holders ? "" : " off"}`}>
                  <Icon name={BADGE_ICONS[b.code] ?? "medal"} size={22} />
                </span>
                {b.points ? <Pill tone="info">+{b.points} pts</Pill> : <Pill>Sans point</Pill>}
              </div>
              <h3>{b.label}</h3>
              <p className="gmf-cond">{b.condition}</p>
              <div className="gmf-h">
                <b>{b.holders}</b> détenteur{b.holders > 1 ? "s" : ""}{" "}
                <span className="muted">· {pct(b.holders)} % des clients</span>
              </div>
              <div className="bar">
                <span style={{ width: `${pct(b.holders)}%` }} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Défi</th>
                  <th>Fréquence</th>
                  <th>Cible</th>
                  <th>Récompense</th>
                  <th className="num">Réussi par</th>
                </tr>
              </thead>
              <tbody>
                {g.challenges.map((c) => (
                  <tr key={c.code}>
                    <td className="cell-main">{c.label}</td>
                    <td>
                      {c.frequency === "MONTHLY" ? (
                        <Pill tone="info">Mensuel</Pill>
                      ) : (
                        <Pill>Ponctuel</Pill>
                      )}
                    </td>
                    <td>
                      {N(c.target)} {c.unit}
                    </td>
                    <td>{c.reward}</td>
                    <td className="num">
                      <b>{c.completed}</b> <span className="muted">client(s)</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
