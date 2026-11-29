import { apiErrorMessage } from "@/lib/api-client";

export function EtatChargement({ lignes = 3 }: { lignes?: number }) {
  return (
    <div className="liste-lo" aria-busy="true" aria-live="polite">
      {Array.from({ length: lignes }).map((_, index) => (
        <div key={index} className="squelette" />
      ))}
      <span className="sr-only-lo">Chargement en cours…</span>
    </div>
  );
}

export function EtatErreur({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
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

export function EtatVide({ children }: { children: React.ReactNode }) {
  return <p className="vide-lo">{children}</p>;
}
