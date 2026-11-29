import { useId, useState } from "react";

import { GIFT_CARD_CONDITIONS } from "../data";
import { LoIcon } from "@/components/ui/lo-icon";
import { ChevronDown } from "@/components/ui/icon";

/** Accordéon des conditions d'utilisation de la carte cadeau. */
export function GiftCardConditions() {
  const [ouvert, setOuvert] = useState<string | null>(GIFT_CARD_CONDITIONS[0]?.id ?? null);
  const baseId = useId();

  return (
    <div className="carte-lo">
      <h3 className="fid-carte-titre">
        <LoIcon name="❓" size={20} weight="duotone" /> Conditions d'utilisation
      </h3>
      <div className="faq-liste">
        {GIFT_CARD_CONDITIONS.map((item) => {
          const actif = ouvert === item.id;
          const boutonId = `${baseId}-q-${item.id}`;
          const panneauId = `${baseId}-r-${item.id}`;
          return (
            <div key={item.id} className={`faq-item${actif ? " on" : ""}`}>
              <button
                type="button"
                id={boutonId}
                className="faq-q"
                aria-expanded={actif}
                aria-controls={panneauId}
                onClick={() => setOuvert(actif ? null : item.id)}
              >
                <span>{item.question}</span>
                <span className="chev" aria-hidden="true">
                  <ChevronDown size={18} aria-hidden="true" />
                </span>
              </button>
              <div id={panneauId} role="region" aria-labelledby={boutonId} className="faq-r">
                <p>{item.answer}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
