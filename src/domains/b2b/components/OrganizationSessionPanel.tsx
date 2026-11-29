import { LoIcon } from "@/components/ui/lo-icon";

import { useOrganizationSession } from "../organization-session";

const DEMO = { id: "ORG-DEMO", name: "Sénégal Digital Services SARL", status: "APPROVED" };

/**
 * Ouverture / fermeture de la session entreprise SIMULÉE.
 * Les contrats ne définissent ni credentials entreprise, ni connexion liée à
 * une organisation : ce panneau l'indique explicitement à l'écran.
 */
export function OrganizationSessionPanel() {
  const { organization, accountType, openOrganizationSession, closeOrganizationSession } =
    useOrganizationSession();

  return (
    <div className="carte-lo b2b-session">
      <h3>
        <LoIcon name="🔐" size={20} weight="duotone" /> Session entreprise
      </h3>

      <p className="b2b-simulation" role="note">
        <LoIcon name="ℹ️" size={16} aria-hidden="true" /> Simulation de démonstration. Aucun
        identifiant entreprise n'est créé : la validation d'une organisation et la connexion
        entreprise ne sont pas encore couvertes par les contrats d'API.
      </p>

      {organization ? (
        <>
          <dl className="b2b-session-infos">
            <div>
              <dt>Organisation</dt>
              <dd>{organization.name}</dd>
            </div>
            <div>
              <dt>Identifiant</dt>
              <dd>
                <code>{organization.id}</code>
              </dd>
            </div>
            <div>
              <dt>Statut</dt>
              <dd>
                <span className={`b2b-statut s-${organization.status.toLowerCase()}`}>
                  {organization.status}
                </span>
              </dd>
            </div>
            <div>
              <dt>Type de compte</dt>
              <dd>{accountType === "ORGANIZATION" ? "Entreprise" : "Particulier"}</dd>
            </div>
          </dl>
          <button type="button" className="btn-lo secondaire" onClick={closeOrganizationSession}>
            <LoIcon name="⎋" size={16} aria-hidden="true" /> Fermer la session entreprise
          </button>
        </>
      ) : (
        <>
          <p>
            Ouvrez une session de démonstration pour parcourir l'espace entreprise et le suivi des
            devis.
          </p>
          <button type="button" className="btn-lo" onClick={() => openOrganizationSession(DEMO)}>
            <LoIcon name="🏢" size={16} aria-hidden="true" /> Ouvrir la session de démonstration
          </button>
        </>
      )}
    </div>
  );
}
