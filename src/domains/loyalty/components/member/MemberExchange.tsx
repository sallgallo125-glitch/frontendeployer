import { useState } from "react";

import { Barcode } from "@/components/codes/Barcode";
import { LoIcon } from "@/components/ui/lo-icon";
import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { formatDate, formatNumber, formatPoints, formatXof } from "../../format";
import { useConvertPoints, useLoyaltyExchange } from "../../hooks";
import type { LoyaltyExchangeItem, LoyaltyVoucher } from "../../types";
import { MemberError, MemberLoading } from "./MemberStates";

/** Bon obtenu après un échange (prototype : cnxScrBon). */
function VoucherResult({ voucher, onDone }: { voucher: LoyaltyVoucher; onDone: () => void }) {
  return (
    <div className="lp-bon" role="status">
      <div className="lp-bonok" aria-hidden="true">
        <LoIcon name="✔" size={26} weight="bold" />
      </div>
      <h3>Échange réussi</h3>
      <p>
        <b>{voucher.title}</b>
      </p>
      <div className="lp-bonval">{formatXof(voucher.valueXof)}</div>
      <small>
        {formatPoints(voucher.pointsUsed)} utilisés · nouveau solde{" "}
        {formatNumber(voucher.newBalance)} pts
      </small>
      <div className="lp-bc">
        <Barcode value={voucher.code} width={230} height={54} />
        <div className="lp-mono">{voucher.code}</div>
      </div>
      <small>
        {voucher.expiresOn
          ? `Valable jusqu'au ${formatDate(voucher.expiresOn)}, dans tous les points de vente et sur le site.`
          : "À présenter à la caisse ou au service concerné."}
      </small>
      <button type="button" className="lp-btn primaire" onClick={onDone}>
        Terminer
      </button>
    </div>
  );
}

function ExchangeRow({
  item,
  balance,
  busy,
  onConvert,
}: {
  item: LoyaltyExchangeItem;
  balance: number;
  busy: boolean;
  onConvert: (item: LoyaltyExchangeItem, points?: number) => void;
}) {
  // Valeur proposée par défaut pour un bon libre : simple préremplissage.
  const [points, setPoints] = useState(() => String(Math.min(balance, Math.max(item.points, 100))));

  return (
    <div className={`lp-item${item.available ? "" : " off"}`}>
      <span className="lp-ic" aria-hidden="true">
        <LoIcon name={item.icon} size={18} />
      </span>
      <div className="lp-it">
        <b>{item.title}</b>
        <small>
          {item.freeValue
            ? `Valeur libre, dès ${formatPoints(item.points)} · ${formatXof(item.valueXof)}`
            : `${formatPoints(item.points)} · ${formatXof(item.valueXof)}`}
          {item.unavailableReason ? ` · ${item.unavailableReason}` : ""}
        </small>
        {item.freeValue && item.available && (
          <label className="lp-inline">
            <span>Points à convertir</span>
            <input
              className="lp-in"
              type="number"
              inputMode="numeric"
              min={item.points}
              max={balance}
              step={10}
              value={points}
              onChange={(event) => setPoints(event.target.value)}
            />
          </label>
        )}
      </div>
      <button
        type="button"
        className={`lp-btn petit${item.available ? " primaire" : ""}`}
        disabled={!item.available || busy}
        onClick={() => onConvert(item, item.freeValue ? Number(points) : undefined)}
      >
        Échanger
      </button>
    </div>
  );
}

/** Écran « Échanger mes points » (prototype : cnxScrEchange). */
export function MemberExchange() {
  const echange = useLoyaltyExchange();
  const conversion = useConvertPoints();
  const [bon, setBon] = useState<LoyaltyVoucher | null>(null);

  if (bon) return <VoucherResult voucher={bon} onDone={() => setBon(null)} />;

  const convertir = (item: LoyaltyExchangeItem, points?: number) => {
    conversion.mutate(
      points === undefined ? { rewardId: item.id } : { rewardId: item.id, points },
      { onSuccess: (voucher) => setBon(voucher) },
    );
  };

  const erreurChamp = apiErrorFields(conversion.error)?.["points"];

  return (
    <>
      <h3 className="lp-h">Échanger mes points</h3>

      {echange.isPending && <MemberLoading lines={4} />}
      {echange.isError && (
        <MemberError error={echange.error} onRetry={() => void echange.refetch()} />
      )}

      {echange.data && (
        <>
          <div className="lp-solde sm">
            <b>
              {formatNumber(echange.data.points)} <span>pts</span>
            </b>
            <em>1 point = {formatXof(echange.data.pointValueXof)}</em>
          </div>

          {conversion.isError && (
            <p className="msg erreur" role="alert">
              {erreurChamp ?? apiErrorMessage(conversion.error, "L'échange a échoué.")}
            </p>
          )}

          <div className="lp-liste">
            {echange.data.items.map((item) => (
              <ExchangeRow
                key={item.id}
                item={item}
                balance={echange.data.points}
                busy={conversion.isPending}
                onConvert={convertir}
              />
            ))}
          </div>
        </>
      )}
    </>
  );
}
