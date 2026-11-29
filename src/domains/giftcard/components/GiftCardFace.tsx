const fmtSpace = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/**
 * Couleur de la carte (prototype, cadeauCls) : les quatre valeurs des
 * maquettes ont leur couleur ; un montant libre prend celle de sa tranche.
 * Aligné avec les niveaux LO+ : BLEU, SILVER, GOLD, PLATINUM
 */
function colorFor(amountXof: number) {
  if (amountXof < 50000) return "BLEU";
  if (amountXof < 100000) return "SILVER";
  if (amountXof < 500000) return "GOLD";
  return "PLATINUM";
}

function GiftIcon() {
  return (
    <svg
      className="gc-icon"
      viewBox="0 0 120 130"
      fill="none"
      stroke="currentColor"
      strokeWidth="7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="6" y="38" width="108" height="26" rx="8" />
      <path d="M14 64v62M106 64v62M60 38v88" />
      <path d="M60 38C44 36 34 26 40 16s22-2 20 22zM60 38c16-2 26-12 20-22s-22-2-20 22z" />
    </svg>
  );
}

function Swoosh() {
  return (
    <svg
      className="gc-swoosh"
      viewBox="0 0 160 100"
      preserveAspectRatio="none"
      fill="none"
      stroke="#fff"
      strokeWidth=".35"
      aria-hidden="true"
    >
      <path d="M60 100C90 70 130 40 160 10" />
      <path d="M85 100C110 75 140 60 160 50" />
      <path d="M0 100C40 92 100 70 160 45" />
      <path d="M110 100C120 80 140 40 152 0" />
    </svg>
  );
}

/** Recto d'une carte cadeau LO Multimédia — maquette reprise du prototype. */
export function GiftCardFace({
  amountXof,
  dimmed = false,
  stateLabel,
  size,
}: {
  amountXof: number;
  dimmed?: boolean;
  stateLabel?: string;
  size?: "fill" | "sm";
}) {
  return (
    <div
      className={`gc-wrap${size ? ` gc-${size}` : ""}${dimmed ? " gc-dim" : ""}`}
      role="img"
      aria-label={`Carte cadeau LO Multimédia de ${fmtSpace(amountXof)} FCFA${stateLabel ? `, ${stateLabel}` : ""}`}
    >
      <div className={`gc gc-${colorFor(amountXof)}`}>
        <Swoosh />
        <img className="gc-logo" src="/lo-plus/logo-lo-multimedia.png" alt="" />
        <div className="gc-title">CARTE CADEAU</div>
        <div className="gc-amount">
          {fmtSpace(amountXof)}
          <span>FCFA</span>
        </div>
        <div className="gc-tag">LE CADEAU QUI FAIT TOUJOURS PLAISIR !</div>
        <GiftIcon />
      </div>
      {stateLabel && <span className="gc-state">{stateLabel}</span>}
    </div>
  );
}
