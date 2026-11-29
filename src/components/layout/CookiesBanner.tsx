import { useState } from "react";

export function CookiesBanner() {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  return (
    <div className="cookies" id="cookies" role="dialog" aria-label="Consentement aux cookies">
      <div className="in">
        <div className="txt">
          <b>🍪 Nous respectons votre vie privée</b>
          <p>
            Nous utilisons des cookies nécessaires au fonctionnement du site,
            ainsi que des cookies de mesure d'audience et de marketing soumis à
            votre accord. Conformément à la loi n° 2008-45 du Sénégal et au RGPD,
            vous choisissez librement.
          </p>
        </div>
        <div className="btns">
          <button
            className="btn btn-ob btn-sm"
            id="ckRefus"
            onClick={() => setIsVisible(false)}
          >
            Refuser
          </button>
          <button
            className="btn btn-ob btn-sm"
            id="ckPerso"
            onClick={() => setIsVisible(false)}
          >
            Personnaliser
          </button>
          <button
            className="btn btn-r btn-sm"
            id="ckAccept"
            onClick={() => setIsVisible(false)}
          >
            Tout accepter
          </button>
        </div>
      </div>
    </div>
  );
}
