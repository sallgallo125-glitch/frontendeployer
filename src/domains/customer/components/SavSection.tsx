import { formatDate } from "../format";
import { useSupportTickets } from "../hooks";
import type { SupportTicket } from "../types";
import { EtatChargement, EtatErreur, EtatVide } from "./EtatsRequete";

const STATUTS: Record<SupportTicket["status"], { label: string; ton: string }> = {
  OPEN: { label: "Ouvert", ton: "or" },
  IN_PROGRESS: { label: "En cours", ton: "bleu" },
  RESOLVED: { label: "Résolu", ton: "vert" },
  CLOSED: { label: "Clôturé", ton: "gris" },
};

export function SavSection() {
  const dossiers = useSupportTickets();

  return (
    <div className="carte-lo">
      <h1 className="compte-titre">Mes dossiers SAV</h1>
      <p className="compte-intro">
        Suivi de vos demandes de service après-vente auprès de l'atelier agréé.
      </p>

      {dossiers.isPending && <EtatChargement />}
      {dossiers.isError && (
        <EtatErreur error={dossiers.error} onRetry={() => void dossiers.refetch()} />
      )}
      {dossiers.isSuccess && dossiers.data.length === 0 && (
        <EtatVide>Aucun dossier SAV en cours.</EtatVide>
      )}

      {dossiers.isSuccess && dossiers.data.length > 0 && (
        <div className="liste-lo">
          {dossiers.data.map((dossier) => {
            const statut = STATUTS[dossier.status];
            return (
              <article key={dossier.id} className="ligne-lo">
                <div className="principal">
                  <b>
                    {dossier.reference} — {dossier.subject}
                  </b>
                  <small>
                    {dossier.productName} · ouvert le {formatDate(dossier.createdAt)} · mis à jour
                    le {formatDate(dossier.updatedAt)}
                  </small>
                </div>
                <span className={`etiquette ${statut.ton}`}>{statut.label}</span>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
