import { useState } from "react";

import { apiErrorMessage } from "@/lib/api-client";

import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import { RESELLER_STATUS_LABELS, formatDate, formatXof } from "../format";
import { useAdminResellerApplications, useUpdateResellerApplication } from "../hooks";
import { ADMIN_RESELLER_STATUSES } from "../schemas";

export function AdminResellersPage() {
  const [statut, setStatut] = useState("");
  const candidatures = useAdminResellerApplications(statut);
  const maj = useUpdateResellerApplication();

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Candidatures revendeurs"
        intro="Demandes reçues via la page « Devenir revendeur » : approbation ou refus."
      />

      <section className="carte-lo">
        <div className="admin-filtres">
          <div className="champ">
            <label htmlFor="rv-statut">Statut</label>
            <select
              id="rv-statut"
              value={statut}
              onChange={(event) => setStatut(event.target.value)}
            >
              <option value="">Tous les statuts</option>
              {ADMIN_RESELLER_STATUSES.map((code) => (
                <option key={code} value={code}>
                  {RESELLER_STATUS_LABELS[code]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {candidatures.isPending && <AdminChargement lignes={4} />}
        {candidatures.isError && (
          <AdminErreur error={candidatures.error} onRetry={() => void candidatures.refetch()} />
        )}
        {candidatures.isSuccess && candidatures.data.length === 0 && (
          <AdminVide>Aucune candidature pour ce statut.</AdminVide>
        )}
        {maj.isError && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(maj.error, "La mise à jour a échoué.")}
          </p>
        )}

        {candidatures.isSuccess && candidatures.data.length > 0 && (
          <div className="liste-lo">
            {candidatures.data.map((candidature) => (
              <article key={candidature.id} className="ligne-lo">
                <div className="principal">
                  <b>{candidature.companyName}</b>
                  <small>
                    {candidature.contactName} · {candidature.city} · {candidature.phone} ·{" "}
                    {candidature.email}
                  </small>
                  <small>
                    {candidature.targetCategory} · volume estimé{" "}
                    {formatXof(candidature.estimatedMonthlyVolumeXof)} / mois · reçue le{" "}
                    {formatDate(candidature.createdAt)}
                  </small>
                </div>
                <span
                  className={`etiquette ${
                    candidature.status === "APPROVED"
                      ? "vert"
                      : candidature.status === "REJECTED"
                        ? "rouge"
                        : "or"
                  }`}
                >
                  {RESELLER_STATUS_LABELS[candidature.status]}
                </span>
                {candidature.status === "PENDING" && (
                  <span className="admin-actions">
                    <button
                      type="button"
                      className="btn-lo btn-lo-mini"
                      disabled={maj.isPending}
                      onClick={() => maj.mutate({ id: candidature.id, status: "APPROVED" })}
                    >
                      Approuver
                    </button>
                    <button
                      type="button"
                      className="admin-lien-inline"
                      disabled={maj.isPending}
                      onClick={() => maj.mutate({ id: candidature.id, status: "REJECTED" })}
                    >
                      Refuser
                    </button>
                  </span>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
