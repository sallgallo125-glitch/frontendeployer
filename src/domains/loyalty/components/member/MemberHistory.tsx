import { formatDate, formatNumber } from "../../format";
import { useLoyaltyHistory } from "../../hooks";
import type { LoyaltyMovementType } from "../../types";
import { MemberEmpty, MemberError, MemberLoading } from "./MemberStates";

const MOVEMENT_LABELS: Record<LoyaltyMovementType, string> = {
  CREDIT: "Gain de points",
  DEBIT: "Utilisation",
  CONVERSION: "Échange",
  EXPIRATION: "Points expirés",
  ADJUSTMENT: "Ajustement",
  REGULARIZATION: "Régularisation",
};

const signed = (n: number) => `${n > 0 ? "+" : ""}${formatNumber(n)}`;

/** Écran « Historique des points » (prototype : cnxScrHisto). */
export function MemberHistory() {
  const historique = useLoyaltyHistory();

  return (
    <>
      <h3 className="lp-h">Historique des points</h3>

      {historique.isPending && <MemberLoading lines={4} />}
      {historique.isError && (
        <MemberError error={historique.error} onRetry={() => void historique.refetch()} />
      )}

      {historique.data && (
        <div>
          {historique.data.pending.map((credit) => (
            <div key={credit.id} className="lp-mv wait">
              <div>
                <b>{credit.label}</b>
                <small>Crédit prévu le {formatDate(credit.creditOn)}</small>
              </div>
              <span className="lp-pts wait">+{formatNumber(credit.points)} en attente</span>
            </div>
          ))}

          {historique.data.movements.length === 0 ? (
            <MemberEmpty>Aucun mouvement pour le moment.</MemberEmpty>
          ) : (
            historique.data.movements.map((mouvement) => (
              <div key={mouvement.id} className="lp-mv">
                <div>
                  <b>{mouvement.label}</b>
                  <small>
                    {formatDate(mouvement.date)} · {MOVEMENT_LABELS[mouvement.type]} · solde{" "}
                    {formatNumber(mouvement.balanceAfter)}
                  </small>
                </div>
                <span className={`lp-pts ${mouvement.points < 0 ? "neg" : "pos"}`}>
                  {signed(mouvement.points)}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </>
  );
}
