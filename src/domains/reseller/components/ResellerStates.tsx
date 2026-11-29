import type { ReactNode } from "react";

import { apiErrorMessage } from "@/lib/api-client";

export function ResellerChargement({ lignes = 3 }: { lignes?: number }) {
  return (
    <div className="liste-lo" aria-busy="true" aria-live="polite">
      {Array.from({ length: lignes }).map((_, index) => (
        <div key={index} className="squelette" />
      ))}
      <span className="sr-only-lo">Chargement en cours…</span>
    </div>
  );
}

export function ResellerErreur({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="msg erreur" role="alert">
      {apiErrorMessage(error, "Ces informations n'ont pas pu être chargées.")}
      {onRetry && (
        <button type="button" onClick={onRetry} className="admin-lien-inline">
          Réessayer
        </button>
      )}
    </div>
  );
}

export function ResellerVide({ children }: { children: ReactNode }) {
  return <p className="vide-lo">{children}</p>;
}

export function ResellerEnTete({ titre, intro }: { titre: string; intro: string }) {
  return (
    <header className="admin-tete">
      <h1>{titre}</h1>
      <p>{intro}</p>
    </header>
  );
}
