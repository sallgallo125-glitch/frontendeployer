import { LoIcon } from "@/components/ui/lo-icon";

import { formatDate } from "../../format";
import { useLoyaltyChallenges } from "../../hooks";
import { MemberError, MemberLoading } from "./MemberStates";

/** Écran « Défis et badges » (prototype : cnxScrDefis). */
export function MemberChallenges() {
  const defis = useLoyaltyChallenges();

  if (defis.isPending) return <MemberLoading lines={4} />;
  if (defis.isError)
    return <MemberError error={defis.error} onRetry={() => void defis.refetch()} />;

  const { challenges, badges } = defis.data;
  const obtenus = badges.filter((badge) => badge.earnedOn).length;

  return (
    <>
      <h3 className="lp-h">Défis</h3>
      <div className="lp-liste">
        {challenges.map((defi) => (
          <div key={defi.code} className={`lp-defi${defi.done ? " ok" : ""}`}>
            <div className="lp-between">
              <b>{defi.label}</b>
              {defi.done ? (
                <span className="etiquette vert">Réussi</span>
              ) : (
                <span className="etiquette gris">
                  {defi.frequency === "MONTHLY" ? "Ce mois-ci" : "Une fois"}
                </span>
              )}
            </div>
            <div
              className="lp-bar"
              role="progressbar"
              aria-label={defi.label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={defi.percent}
            >
              <span style={{ width: `${defi.percent}%` }} />
            </div>
            <small>
              {defi.progressLabel} · {defi.reward}
            </small>
          </div>
        ))}
      </div>

      <h3 className="lp-h">
        Mes badges ({obtenus} sur {badges.length})
      </h3>
      <div className="lp-badges">
        {badges.map((badge) => (
          <div
            key={badge.code}
            className={`lp-badge${badge.earnedOn ? " on" : ""}`}
            title={badge.condition}
          >
            <span aria-hidden="true">
              <LoIcon name={badge.icon} size={20} />
            </span>
            <b>{badge.label}</b>
            <small>{badge.earnedOn ? formatDate(badge.earnedOn) : badge.condition}</small>
          </div>
        ))}
      </div>
    </>
  );
}
