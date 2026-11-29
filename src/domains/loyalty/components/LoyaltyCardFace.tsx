import type { LoyaltyCardStatus, LoyaltyTierCode } from "../types";

const TIER_PILLS: Record<LoyaltyTierCode, { src: string; alt: string }> = {
  BLEU: { src: "/lo-plus/palier-bleu.png", alt: "Bleu" },
  SILVER: { src: "/lo-plus/palier-silver.png", alt: "Silver" },
  GOLD: { src: "/lo-plus/palier-gold.png", alt: "Gold" },
  PLATINUM: { src: "/lo-plus/palier-platinium.png", alt: "Platinium" },
};

const nombre = new Intl.NumberFormat("fr-FR");

interface Props {
  cardNumber: string;
  memberName: string;
  points: number | null;
  tierCode: LoyaltyTierCode;
  status?: LoyaltyCardStatus;
  /** `fill` : occupe toute la largeur disponible (écran d'accueil). */
  size?: "fill" | "big" | "sm";
}

/**
 * Carte de fidélité LO+ — maquette fournie par LO Multimédia, reprise à
 * l'identique du prototype (fond, logo et pastille de palier).
 */
export function LoyaltyCardFace({
  cardNumber,
  memberName,
  points,
  tierCode,
  status = "ACTIVE",
  size,
}: Props) {
  const pill = TIER_PILLS[tierCode];
  return (
    <div className={`lc-wrap${size ? ` lc-${size}` : ""}`}>
      <div
        className={`lc${status !== "ACTIVE" ? " lc-off" : ""}`}
        style={{ backgroundImage: "url(/lo-plus/fond-carte-fidelite.jpg)" }}
        role="img"
        aria-label={`Carte de fidélité LO+ ${pill.alt} n° ${cardNumber}, ${memberName}${points === null ? "" : `, ${nombre.format(points)} points`}`}
      >
        <img className="lc-logo" src="/lo-plus/logo-lo-plus.png" alt="" />
        <img className="lc-pill" src={pill.src} alt="" />
        <div className="lc-title">CARTE DE FIDÉLITÉ</div>
        <div className="lc-num">{cardNumber}</div>
        <div className="lc-lab lc-mem">MEMBRE :</div>
        <div className="lc-name">{memberName}</div>
        <div className="lc-lab lc-pts">POINTS :</div>
        <div className="lc-val">{points === null ? "—" : nombre.format(points)}</div>
        {status !== "ACTIVE" && <div className="lc-stamp">CARTE BLOQUÉE</div>}
      </div>
    </div>
  );
}
