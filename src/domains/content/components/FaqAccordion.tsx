import { useId, useState } from "react";

import { CaretDown } from "@phosphor-icons/react";
import type { Faq } from "../types";

/** Accordéon FAQ accessible : un seul panneau ouvert, aria-expanded + chevron animé. */
export function FaqAccordion({ faqs }: { faqs: Faq[] }) {
  const [ouvert, setOuvert] = useState<string | null>(faqs[0]?.id ?? null);
  const baseId = useId();

  return (
    <div className="faq-liste">
      {faqs.map((faq) => {
        const actif = ouvert === faq.id;
        const boutonId = `${baseId}-q-${faq.id}`;
        const panneauId = `${baseId}-r-${faq.id}`;
        return (
          <div key={faq.id} className={`faq-item${actif ? " on" : ""}`}>
            <button
              type="button"
              id={boutonId}
              className="faq-q"
              aria-expanded={actif}
              aria-controls={panneauId}
              onClick={() => setOuvert(actif ? null : faq.id)}
            >
              <span>
                {faq.question}
                <small className="faq-cat">{faq.category}</small>
              </span>
              <span className="chev" aria-hidden="true">
                <CaretDown size={18} aria-hidden="true" />
              </span>
            </button>
            <div id={panneauId} role="region" aria-labelledby={boutonId} className="faq-r">
              <p>{faq.answer}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
