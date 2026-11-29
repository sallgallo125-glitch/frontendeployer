import { useState } from "react";

import { apiErrorMessage } from "@/lib/api-client";

import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import { formatDate } from "../format";
import { REVIEW_STATUS_LABELS, REVIEW_STATUS_TONES } from "../format-ops";
import { useAdminReviews, useUpdateReviewStatus } from "../hooks-ops";
import { ADMIN_REVIEW_STATUSES } from "../schemas-ops";

/** Modération des avis clients : publication, masquage et répartition des notes. */
export function AdminReviewsPage() {
  const [statut, setStatut] = useState("");
  const avis = useAdminReviews(statut);
  const majStatut = useUpdateReviewStatus();
  const meta = avis.data?.meta;
  const maxNote = Math.max(1, ...(meta?.distribution.map((ligne) => ligne.count) ?? [1]));

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Avis clients"
        intro="Les avis déposés sur les fiches produit : à modérer, publiés ou masqués."
      />

      {meta && (
        <div className="admin-kpis">
          <article className="admin-kpi">
            <small>Note moyenne</small>
            <b>{meta.average.toLocaleString("fr-FR", { minimumFractionDigits: 1 })}/5</b>
          </article>
          <article className="admin-kpi">
            <small>À modérer</small>
            <b>{meta.pending}</b>
          </article>
          <article className="admin-kpi">
            <small>Publiés</small>
            <b>{meta.published}</b>
          </article>
          <article className="admin-kpi">
            <small>Total</small>
            <b>{meta.total}</b>
          </article>
        </div>
      )}

      {meta && (
        <section className="carte-lo">
          <h2 className="admin-sous-titre">Répartition des notes</h2>
          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <caption className="sr-only-lo">Nombre d’avis par note</caption>
              <tbody>
                {meta.distribution.map((ligne) => (
                  <tr key={ligne.note}>
                    <th scope="row">{ligne.note} étoiles</th>
                    <td>
                      <span className="stock-jauge" style={{ width: "160px" }}>
                        <i className="ok" style={{ width: `${(ligne.count / maxNote) * 100}%` }} />
                      </span>
                      {ligne.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="carte-lo">
        <div className="admin-filtres">
          <div className="champ">
            <label htmlFor="avis-statut">Statut</label>
            <select
              id="avis-statut"
              value={statut}
              onChange={(event) => setStatut(event.target.value)}
            >
              <option value="">Tous les avis</option>
              {ADMIN_REVIEW_STATUSES.map((code) => (
                <option key={code} value={code}>
                  {REVIEW_STATUS_LABELS[code]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {avis.isPending && <AdminChargement lignes={4} />}
        {avis.isError && <AdminErreur error={avis.error} onRetry={() => void avis.refetch()} />}
        {avis.isSuccess && avis.data.data.length === 0 && (
          <AdminVide>Aucun avis pour ce filtre.</AdminVide>
        )}

        {majStatut.isError && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(majStatut.error, "La modération a échoué.")}
          </p>
        )}

        {avis.isSuccess && avis.data.data.length > 0 && (
          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Auteur</th>
                  <th>Produit</th>
                  <th>Note</th>
                  <th>Extrait</th>
                  <th>Date</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {avis.data.data.map((ligne) => (
                  <tr key={ligne.id}>
                    <td>{ligne.author}</td>
                    <td>{ligne.productName}</td>
                    <td>
                      <span aria-hidden="true">{"★".repeat(ligne.rating)}</span>
                      <span className="sr-only-lo">{ligne.rating} sur 5</span>
                    </td>
                    <td>{ligne.excerpt}</td>
                    <td>{formatDate(ligne.createdAt)}</td>
                    <td>
                      <span className={`pill ${REVIEW_STATUS_TONES[ligne.status]}`}>
                        {REVIEW_STATUS_LABELS[ligne.status]}
                      </span>
                      <label className="sr-only-lo" htmlFor={`avis-${ligne.id}`}>
                        Statut de l’avis de {ligne.author}
                      </label>
                      <select
                        id={`avis-${ligne.id}`}
                        value={ligne.status}
                        disabled={majStatut.isPending}
                        onChange={(event) =>
                          majStatut.mutate({ id: ligne.id, status: event.target.value })
                        }
                      >
                        {ADMIN_REVIEW_STATUSES.map((code) => (
                          <option key={code} value={code}>
                            {REVIEW_STATUS_LABELS[code]}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
