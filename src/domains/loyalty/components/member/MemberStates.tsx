import type { ReactNode } from "react";

import { apiErrorMessage } from "@/lib/api-client";

/** États de requête de l'espace membre (mêmes classes que l'espace client). */
export function MemberLoading({ lines = 3 }: { lines?: number }) {
  return (
    <div className="liste-lo" aria-busy="true" aria-live="polite">
      {Array.from({ length: lines }).map((_, index) => (
        <div key={index} className="squelette" />
      ))}
      <span className="sr-only-lo">Chargement en cours…</span>
    </div>
  );
}

export function MemberError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="msg erreur" role="alert">
      {apiErrorMessage(error, "Ces informations n'ont pas pu être chargées.")}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="auth-lien"
          style={{ marginLeft: 8, color: "inherit", textDecoration: "underline" }}
        >
          Réessayer
        </button>
      )}
    </div>
  );
}

export function MemberEmpty({ children }: { children: ReactNode }) {
  return <p className="lp-empty">{children}</p>;
}
