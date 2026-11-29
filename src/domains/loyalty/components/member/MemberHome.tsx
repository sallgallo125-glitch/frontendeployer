import { LoIcon } from "@/components/ui/lo-icon";

import { formatDate, formatMultiplier, formatNumber, formatPoints, formatXof } from "../../format";
import type { LoyaltyMember } from "../../types";
import { LoyaltyCardFace } from "../LoyaltyCardFace";
import type { MemberScreen } from "./screens";

/** Écran « Accueil » de l'espace LO+ (prototype : cnxScrAccueil). */
export function MemberHome({
  member,
  onNavigate,
}: {
  member: LoyaltyMember;
  onNavigate: (s: MemberScreen) => void;
}) {
  const { tier, progress } = member;
  const blocked = member.cardStatus !== "ACTIVE";

  return (
    <>
      <div className="lp-hello">
        <small>Bonjour</small>
        <b>{member.firstName}</b>
      </div>

      {blocked && (
        <div className="lp-warn" role="alert">
          <LoIcon name="🔐" size={16} /> Votre carte est bloquée. Rendez-vous dans un point de vente
          LO Multimédia.
        </div>
      )}

      <LoyaltyCardFace
        cardNumber={member.cardNumber}
        memberName={member.memberName}
        points={member.points}
        tierCode={tier.code}
        status={member.cardStatus}
        size="fill"
      />

      <div className="lp-solde">
        <small>Votre solde</small>
        <b>
          {formatNumber(member.points)} <span>pts</span>
        </b>
        <em>{formatXof(member.pointsValueXof)} à dépenser</em>
      </div>

      <div className="lp-prog">
        <div className="lp-between">
          <span>
            Niveau <b>{tier.name}</b>
          </span>
          <span>{progress.nextTierName ?? "Niveau maximum"}</span>
        </div>
        <div
          className="lp-bar"
          role="progressbar"
          aria-label={`Progression vers le niveau ${progress.nextTierName ?? tier.name}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
        >
          <span style={{ width: `${progress.percent}%` }} />
        </div>
        <small>
          {progress.nextTierName
            ? `Encore ${formatXof(progress.remainingXof)} d'achats sur 12 mois pour passer ${progress.nextTierName}.`
            : "Vous avez atteint le niveau le plus élevé."}
        </small>
      </div>

      {member.expiringPoints > 0 && member.expiringOn && (
        <div className="lp-alert warn">
          <LoIcon name="🕒" size={16} />
          <div>
            <b>{formatPoints(member.expiringPoints)} expirent bientôt</b>
            <small>Dès le {formatDate(member.expiringOn)}. Échangez-les avant cette date.</small>
          </div>
        </div>
      )}

      {member.pendingPoints > 0 && (
        <div className="lp-alert info">
          <LoIcon name="⭐" size={16} />
          <div>
            <b>{formatPoints(member.pendingPoints)} en attente</b>
            <small>Crédités 24 h après la livraison et le paiement.</small>
          </div>
        </div>
      )}

      {member.debtPoints > 0 && (
        <div className="lp-alert warn">
          <LoIcon name="ℹ️" size={16} />
          <div>
            <b>{formatPoints(member.debtPoints)} à régulariser</b>
            <small>Ils seront déduits de vos prochains gains.</small>
          </div>
        </div>
      )}

      <div className="lp-perks">
        <b>Vos avantages {tier.name}</b>
        <ul>
          {tier.birthdayVoucherXof > 0 && (
            <li>Bon d'anniversaire de {formatXof(tier.birthdayVoucherXof)}</li>
          )}
          <li>Multiplicateur de points {formatMultiplier(tier.multiplier)}</li>
          <li>Points valables {tier.pointsValidityMonths} mois</li>
          <li>Livraison : {tier.shipping}</li>
          <li>SAV : {tier.sav}</li>
        </ul>
      </div>

      <div className="lp-actions">
        <button
          type="button"
          className="lp-btn primaire"
          onClick={() => onNavigate("qr")}
          disabled={blocked}
        >
          <LoIcon name="📱" size={16} /> Mon QR
        </button>
        <button type="button" className="lp-btn" onClick={() => onNavigate("echanger")}>
          <LoIcon name="🎁" size={16} /> Échanger
        </button>
      </div>

      <p className="lp-empty">
        Carte {member.cardNumber.slice(-4)} · membre depuis le {formatDate(member.memberSince)}
      </p>
    </>
  );
}
