import { Link } from "@tanstack/react-router";

import { apiErrorMessage } from "@/lib/api-client";
import { LoIcon } from "@/components/ui/lo-icon";

import { ResellerApplicationForm } from "../components/ResellerApplicationForm";
import { useResellerProgram } from "../hooks";

/** Page « Devenir revendeur » (/revendeur) : candidature + programme partenaire. */
export function ResellerPage() {
  const programme = useResellerProgram();

  return (
    <main className="page-lo">
      <div className="container-lo">
        <nav className="fil-lo" aria-label="Fil d'Ariane">
          <Link to="/">Accueil</Link> / Devenir revendeur
        </nav>

        <header className="tete-lo">
          <h1>Devenir revendeur partenaire</h1>
          <p>
            Rejoignez le réseau LO Multimédia : grille tarifaire dédiée, stock prioritaire, support
            technique et accompagnement commercial.
          </p>
        </header>

        <div className="revendeur-layout">
          <ResellerApplicationForm />

          <aside className="revendeur-aside" aria-label="Programme revendeur">
            <div className="carte-lo revendeur-carte">
              <h3>
                <LoIcon name="⭐" size={20} weight="duotone" /> Avantages revendeur
              </h3>

              {programme.isPending && (
                <div aria-busy="true" aria-live="polite">
                  <div className="squelette" />
                  <div className="squelette" />
                  <div className="squelette" />
                  <span className="sr-only-lo">Chargement du programme revendeur…</span>
                </div>
              )}

              {programme.isError && (
                <p className="msg erreur" role="alert">
                  {apiErrorMessage(programme.error, "Le programme n'a pas pu être chargé.")}
                  <button
                    type="button"
                    className="auth-lien"
                    style={{ marginLeft: 8, color: "inherit", textDecoration: "underline" }}
                    onClick={() => void programme.refetch()}
                  >
                    Réessayer
                  </button>
                </p>
              )}

              {programme.data?.benefits.map((avantage) => (
                <div key={avantage.id} className="contact-carte revendeur-avantage">
                  <span className="ic" aria-hidden="true">
                    <LoIcon name={avantage.icon} size={24} weight="duotone" />
                  </span>
                  <div>
                    <b>{avantage.title}</b>
                    <span>{avantage.description}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="carte-lo revendeur-carte">
              <h3>
                <LoIcon name="📊" size={20} weight="duotone" /> Grille de remise
              </h3>
              {programme.isPending && <div className="squelette" />}
              {programme.data && (
                <table className="tbl-lo">
                  <thead>
                    <tr>
                      <th>Volume mensuel</th>
                      <th>Remise</th>
                      <th>Paiement</th>
                    </tr>
                  </thead>
                  <tbody>
                    {programme.data.tiers.map((palier) => (
                      <tr key={palier.id}>
                        <td>{palier.volume}</td>
                        <td>
                          <b>{palier.discount}</b>
                        </td>
                        <td>{palier.payment}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
