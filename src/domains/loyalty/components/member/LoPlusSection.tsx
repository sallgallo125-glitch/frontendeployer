import { useState } from "react";

import { formatNumber } from "../../format";
import { useLoyaltyMember } from "../../hooks";
import { MemberChallenges } from "./MemberChallenges";
import { MemberExchange } from "./MemberExchange";
import { MemberHistory } from "./MemberHistory";
import { MemberHome } from "./MemberHome";
import { MemberQr } from "./MemberQr";
import { MemberReferral } from "./MemberReferral";
import { MemberError, MemberLoading } from "./MemberStates";
import { MEMBER_SCREENS, type MemberScreen } from "./screens";

/**
 * Espace « Ma carte LO+ » de l'espace client : écrans de l'application
 * client du prototype LMIH (mode « Site web »), aux couleurs du site.
 */
export function LoPlusSection() {
  const membre = useLoyaltyMember();
  const [ecran, setEcran] = useState<MemberScreen>("accueil");

  return (
    <div className="carte-lo lp-site">
      <div className="lp-site-head">
        <h1 className="compte-titre">Ma carte LO+</h1>
        {membre.data && (
          <span className="lp-site-user">
            {membre.data.tier.name} · {formatNumber(membre.data.points)} pts
          </span>
        )}
      </div>

      <nav className="lp-site-nav" aria-label="Espace LO+">
        {MEMBER_SCREENS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={item.id === ecran ? "on" : undefined}
            aria-current={item.id === ecran ? "page" : undefined}
            onClick={() => setEcran(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="lp-site-body">
        {membre.isPending && <MemberLoading lines={4} />}
        {membre.isError && (
          <MemberError error={membre.error} onRetry={() => void membre.refetch()} />
        )}
        {membre.data && (
          <>
            {ecran === "accueil" && <MemberHome member={membre.data} onNavigate={setEcran} />}
            {ecran === "qr" && <MemberQr />}
            {ecran === "historique" && <MemberHistory />}
            {ecran === "echanger" && <MemberExchange />}
            {ecran === "parrainage" && <MemberReferral />}
            {ecran === "defis" && <MemberChallenges />}
          </>
        )}
      </div>
    </div>
  );
}
