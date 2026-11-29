import { Link } from "@tanstack/react-router";

import { LEGAL_LINKS } from "../types";

/** Navigation horizontale (scrollable sur mobile) entre les documents légaux. */
export function LegalNav({ actif }: { actif: string }) {
  return (
    <nav className="legal-nav" aria-label="Documents légaux">
      {LEGAL_LINKS.map((lien) => (
        <Link
          key={lien.slug}
          to="/legal/$slug"
          params={{ slug: lien.slug }}
          className={lien.slug === actif ? "on" : undefined}
          aria-current={lien.slug === actif ? "page" : undefined}
        >
          {lien.label}
        </Link>
      ))}
    </nav>
  );
}
