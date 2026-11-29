import { useState } from "react";

import { LoIcon } from "@/components/ui/lo-icon";
import { apiErrorMessage } from "@/lib/api-client";

import { formatDate, formatNumber, formatXof } from "../../format";
import { useLoyaltyReferrals, useShareReferralCode } from "../../hooks";
import { MemberEmpty, MemberError, MemberLoading } from "./MemberStates";

/** Écran « Parrainage » (prototype : cnxScrParrain). */
export function MemberReferral() {
  const parrainage = useLoyaltyReferrals();
  const partage = useShareReferralCode();
  const [copie, setCopie] = useState(false);

  if (parrainage.isPending) return <MemberLoading lines={3} />;
  if (parrainage.isError)
    return <MemberError error={parrainage.error} onRetry={() => void parrainage.refetch()} />;

  const data = parrainage.data;

  const copier = () => {
    void navigator.clipboard
      ?.writeText(data.code)
      .then(() => setCopie(true))
      .catch(() => setCopie(false));
  };

  return (
    <>
      <div className="lp-code">
        <small>Votre code de parrainage</small>
        <b>{data.code}</b>
        <button type="button" className="auth-lien" onClick={copier}>
          {copie ? "Code copié" : "Copier mon code"}
        </button>
      </div>

      <p className="lp-lead">
        Quand votre filleul fait un premier achat d'au moins {formatXof(data.minPurchaseXof)}, vous
        gagnez <b>{data.referrerPoints} points</b> et lui <b>{data.refereePoints} points</b>.
      </p>

      <div className="lp-share">
        <b>Partager mon code (+{data.sharePoints} points par réseau et par mois)</b>
        {partage.isError && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(partage.error, "Le partage n'a pas pu être enregistré.")}
          </p>
        )}
        {data.shares.map((reseau) => (
          <button
            key={reseau.network}
            type="button"
            className={`lp-btn petit${reseau.doneThisMonth ? "" : " doux"}`}
            disabled={reseau.doneThisMonth || partage.isPending}
            onClick={() => partage.mutate(reseau.network)}
          >
            <LoIcon name={reseau.network === "WhatsApp" ? "whatsapp" : "📣"} size={15} />
            {reseau.doneThisMonth
              ? `${reseau.network} : déjà fait ce mois-ci`
              : `Partager sur ${reseau.network}`}
          </button>
        ))}
      </div>

      <h3 className="lp-h">Mes filleuls ({data.referrals.length})</h3>
      {data.referrals.length === 0 ? (
        <MemberEmpty>Aucun filleul pour le moment.</MemberEmpty>
      ) : (
        data.referrals.map((filleul) => (
          <div key={filleul.id} className="lp-mv">
            <div>
              <b>{filleul.name}</b>
              <small>
                {filleul.status === "ACTIVE"
                  ? `Actif depuis le ${formatDate(filleul.date)}`
                  : "Inscrit, en attente du premier achat"}
              </small>
            </div>
            <span className={`lp-pts ${filleul.status === "ACTIVE" ? "pos" : "wait"}`}>
              {filleul.status === "ACTIVE" ? `+${formatNumber(filleul.points)}` : "en attente"}
            </span>
          </div>
        ))
      )}
      {data.referredBy && (
        <MemberEmpty>Vous avez été parrainé(e) par {data.referredBy}.</MemberEmpty>
      )}
    </>
  );
}
