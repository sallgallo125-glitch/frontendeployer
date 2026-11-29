import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { LoIcon } from "@/components/ui/lo-icon";

import { OrganizationSessionPanel } from "../components/OrganizationSessionPanel";
import { QuoteDetailCard } from "../components/QuoteDetailCard";
import { QuoteList } from "../components/QuoteList";
import { useOrganizationSession } from "../organization-session";

/**
 * Espace entreprise — suivi des devis (/entreprise/espace/devis).
 * L'accès dépend d'une session entreprise ; en phase frontend-only cette
 * session est explicitement simulée (aucun contrat de connexion entreprise).
 */
export function B2bQuotesSpacePage() {
  const { organization } = useOrganizationSession();
  const [devisSelectionne, setDevisSelectionne] = useState<string | null>(null);

  return (
    <main className="page-lo">
      <div className="container-lo">
        <nav className="fil-lo" aria-label="Fil d'Ariane">
          <Link to="/">Accueil</Link> / <Link to="/entreprise">Entreprises</Link> / Espace
          entreprise
        </nav>

        <header className="tete-lo">
          <h1>Espace entreprise — suivi des devis</h1>
          <p>
            Retrouvez vos devis, leurs montants, leurs conditions de paiement et leur date de
            validité.
          </p>
        </header>

        {!organization && (
          <div className="b2b-layout">
            <div className="carte-lo b2b-vide">
              <LoIcon name="🔐" size={36} weight="duotone" aria-hidden="true" />
              <h2>Session entreprise requise</h2>
              <p>
                L'espace entreprise s'ouvre avec le compte de votre organisation, sur ce même site
                et avec la même connexion que les comptes particuliers. La connexion entreprise
                n'est pas encore couverte par les contrats d'API : utilisez la session de
                démonstration pour parcourir l'espace.
              </p>
              <div className="b2b-actions">
                <Link to="/entreprise" className="btn-lo secondaire">
                  <LoIcon name="🏢" size={16} aria-hidden="true" /> Inscrire mon entreprise
                </Link>
              </div>
            </div>
            <aside className="b2b-aside" aria-label="Session entreprise">
              <OrganizationSessionPanel />
            </aside>
          </div>
        )}

        {organization && (
          <>
            {organization.status === "PENDING" ? (
              <div className="b2b-layout">
                <div className="carte-lo b2b-vide">
                  <LoIcon name="🕒" size={36} weight="duotone" aria-hidden="true" />
                  <h2>Demande en cours d'examen — statut PENDING</h2>
                  <p>
                    L'organisation « {organization.name} » ({organization.id}) attend la validation
                    de LO Multimédia. Le suivi des devis s'affichera ici une fois votre organisation
                    validée et vos accès transmis.
                  </p>
                  <div className="b2b-actions">
                    <Link to="/entreprise/devis" className="btn-lo">
                      <LoIcon name="📝" size={16} aria-hidden="true" /> Demander un devis
                    </Link>
                  </div>
                </div>
                <aside className="b2b-aside" aria-label="Session entreprise">
                  <OrganizationSessionPanel />
                </aside>
              </div>
            ) : (
              <div className="b2b-espace">
                <div className="b2b-espace-principal">
                  <QuoteList
                    organizationId={organization.id}
                    selectedQuoteId={devisSelectionne}
                    onSelect={(devis) => setDevisSelectionne(devis.id)}
                  />
                  <QuoteDetailCard quoteId={devisSelectionne} />
                </div>
                <aside className="b2b-aside" aria-label="Session entreprise">
                  <OrganizationSessionPanel />
                  <div className="carte-lo">
                    <h3>
                      <LoIcon name="📝" size={20} weight="duotone" /> Nouveau besoin
                    </h3>
                    <p>Chaque nouvelle demande donne lieu à un devis chiffré par nos équipes.</p>
                    <Link to="/entreprise/devis" className="btn-lo">
                      Demander un devis
                    </Link>
                  </div>
                </aside>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
