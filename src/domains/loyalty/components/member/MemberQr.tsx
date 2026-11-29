import { useEffect, useRef, useState } from "react";

import { QrCode } from "@/components/codes/QrCode";
import { LoIcon } from "@/components/ui/lo-icon";
import { apiErrorMessage } from "@/lib/api-client";

import { useIssueLoyaltyQr } from "../../hooks";

/** Secondes restantes avant l'échéance fixée par le serveur. */
function secondsLeft(expiresAt: string, now: number) {
  return Math.round((Date.parse(expiresAt) - now) / 1000);
}

function countdown(rest: number) {
  const abs = Math.abs(rest);
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Écran « Mon QR Code » (prototype : cnxScrQr). Le jeton est émis par le
 * serveur à chaque ouverture ; l'écran ne fait qu'afficher son échéance.
 */
export function MemberQr() {
  const qr = useIssueLoyaltyQr();
  const [now, setNow] = useState(() => Date.now());
  const requested = useRef(false);

  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    qr.mutate();
  }, [qr]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const token = qr.data;
  const rest = token ? secondsLeft(token.expiresAt, now) : 0;
  const expired = Boolean(token) && rest <= 0;
  const total = (token?.validityMinutes ?? 5) * 60;
  const percent = Math.min(100, Math.max(0, (100 * rest) / total));

  return (
    <div className="lp-qrpage">
      <h3>Mon QR Code</h3>
      <p className="lp-lead">
        Présentez ce code en caisse pour être reconnu(e) et cumuler vos points, dans tous les points
        de vente LO Multimédia.
      </p>

      {qr.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(qr.error, "Le QR Code n'a pas pu être généré.")}
        </p>
      )}

      {qr.isPending && !token && (
        <div className="lp-qrwait" aria-live="polite">
          Génération du code…
        </div>
      )}

      {token && (
        <>
          <div className={`lp-qrwrap${expired ? " exp" : ""}`}>
            <div className="lp-qrbox">
              <QrCode value={token.token} size={206} label="QR Code de votre carte LO+" />
            </div>
            {expired && <div className="lp-qr-over">Expiré</div>}
          </div>
          <div className={`lp-cd${expired ? " bad" : ""}`} aria-live="off">
            {expired ? (
              <>
                <b>Expiré</b> depuis {countdown(rest)}
              </>
            ) : (
              <>
                Valable encore <b>{countdown(rest)}</b>
              </>
            )}
          </div>
          <div className="lp-bar lp-cdbar" aria-hidden="true">
            <span style={{ width: `${percent}%` }} />
          </div>
        </>
      )}

      <button
        type="button"
        className={`lp-btn${expired ? " primaire" : ""}`}
        onClick={() => qr.mutate()}
        disabled={qr.isPending}
      >
        <LoIcon name="⚡" size={15} /> {qr.isPending ? "Génération…" : "Renouveler le code"}
      </button>

      <div className="lp-lock">
        <LoIcon name="🔐" size={15} />
        <span>
          Code chiffré, valable {token?.validityMinutes ?? 5} minutes, à usage de la caisse. Il
          change à chaque ouverture de cette page. Ne le partagez pas.
        </span>
      </div>
    </div>
  );
}
