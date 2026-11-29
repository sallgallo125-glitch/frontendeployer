import { useState } from "react";

import { apiErrorMessage } from "@/lib/api-client";

import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import { formatDate } from "../format";
import { USER_ROLE_LABELS, USER_STATUS_LABELS, USER_STATUS_TONES } from "../format-ops";
import { useAdminActivity, useAdminUsers, useUpdateUserStatus } from "../hooks-ops";
import { ADMIN_USER_ROLES, ADMIN_USER_STATUSES } from "../schemas-ops";

/** Comptes de l'équipe : rôle, site de rattachement, double authentification et journal d'activité. */
export function AdminUsersPage() {
  const [recherche, setRecherche] = useState("");
  const [role, setRole] = useState("");
  const utilisateurs = useAdminUsers(recherche, role);
  const majStatut = useUpdateUserStatus();
  const journal = useAdminActivity();
  const meta = utilisateurs.data?.meta;

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Utilisateurs"
        intro="Les comptes de l’équipe, leur rôle, leur site de rattachement et leurs dernières actions."
      />

      {meta && (
        <div className="admin-kpis">
          <article className="admin-kpi">
            <small>Comptes actifs</small>
            <b>{meta.active}</b>
          </article>
          <article className="admin-kpi">
            <small>Administrateurs</small>
            <b>{meta.admins}</b>
          </article>
          <article className="admin-kpi">
            <small>Double authentification</small>
            <b>{meta.twoFactor}</b>
          </article>
          <article className="admin-kpi">
            <small>Comptes suspendus</small>
            <b>{meta.suspended}</b>
          </article>
        </div>
      )}

      <section className="carte-lo">
        <div className="admin-filtres">
          <div className="champ">
            <label htmlFor="usr-q">Rechercher</label>
            <input
              id="usr-q"
              type="search"
              value={recherche}
              placeholder="Nom ou adresse e-mail"
              onChange={(event) => setRecherche(event.target.value)}
            />
          </div>
          <div className="champ">
            <label htmlFor="usr-role">Rôle</label>
            <select id="usr-role" value={role} onChange={(event) => setRole(event.target.value)}>
              <option value="">Tous les rôles</option>
              {ADMIN_USER_ROLES.map((code) => (
                <option key={code} value={code}>
                  {USER_ROLE_LABELS[code]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {utilisateurs.isPending && <AdminChargement lignes={5} />}
        {utilisateurs.isError && (
          <AdminErreur error={utilisateurs.error} onRetry={() => void utilisateurs.refetch()} />
        )}
        {utilisateurs.isSuccess && utilisateurs.data.data.length === 0 && (
          <AdminVide>Aucun compte pour ce filtre.</AdminVide>
        )}

        {majStatut.isError && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(majStatut.error, "Le changement de statut a échoué.")}
          </p>
        )}

        {utilisateurs.isSuccess && utilisateurs.data.data.length > 0 && (
          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Contact</th>
                  <th>Rôle</th>
                  <th>Site</th>
                  <th>Dernière connexion</th>
                  <th>Double authentification</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {utilisateurs.data.data.map((compte) => (
                  <tr key={compte.id}>
                    <td>
                      <b>{compte.name}</b>
                    </td>
                    <td>
                      {compte.email}
                      <br />
                      <small>{compte.phone}</small>
                    </td>
                    <td>{USER_ROLE_LABELS[compte.role]}</td>
                    <td>{compte.site}</td>
                    <td>{formatDate(compte.lastLoginAt)}</td>
                    <td>
                      {compte.twoFactor ? (
                        <span className="pill ok">Activée</span>
                      ) : (
                        <span className="pill att">Désactivée</span>
                      )}
                    </td>
                    <td>
                      <span className={`pill ${USER_STATUS_TONES[compte.status]}`}>
                        {USER_STATUS_LABELS[compte.status]}
                      </span>
                      <label className="sr-only-lo" htmlFor={`usr-${compte.id}`}>
                        Statut du compte de {compte.name}
                      </label>
                      <select
                        id={`usr-${compte.id}`}
                        value={compte.status}
                        disabled={majStatut.isPending}
                        onChange={(event) =>
                          majStatut.mutate({ id: compte.id, status: event.target.value })
                        }
                      >
                        {ADMIN_USER_STATUSES.map((code) => (
                          <option key={code} value={code}>
                            {USER_STATUS_LABELS[code]}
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

      <section className="carte-lo">
        <h2 className="admin-sous-titre">Journal d’activité</h2>

        {journal.isPending && <AdminChargement lignes={3} />}
        {journal.isError && (
          <AdminErreur error={journal.error} onRetry={() => void journal.refetch()} />
        )}
        {journal.isSuccess && journal.data.length === 0 && (
          <AdminVide>Aucune action enregistrée.</AdminVide>
        )}

        {journal.isSuccess && journal.data.length > 0 && (
          <div className="journal">
            {journal.data.map((ligne, index) => (
              <div className="journal-l" key={`${ligne.at}-${index}`}>
                <span className="jh">{ligne.at}</span>
                <span className="jt">
                  <b>{ligne.who}</b> {ligne.text}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
