import { Link } from "@tanstack/react-router";

import { LoIcon } from "@/components/ui/lo-icon";

import { OrganizationRegistrationForm } from "../components/OrganizationRegistrationForm";

const AVANTAGES = [
  {
    id: "devis",
    icon: "📝",
    title: "Devis chiffrés sous 48 h",
    description: "Un chargé d'affaires dédié pour vos appels d'offres et vos projets d'équipement.",
  },
  {
    id: "bon-commande",
    icon: "📄",
    title: "Commande sur bon de commande",
    description: "Facturation entreprise, conditions de paiement négociées selon votre volume.",
  },
  {
    id: "parc",
    icon: "💼",
    title: "Équipement de parc complet",
    description:
      "Postes de travail, réseau, impression, sécurité et téléphonie en un seul contrat.",
  },
  {
    id: "sav",
    icon: "🛠️",
    title: "SAV prioritaire",
    description: "Interventions accélérées et matériel de prêt pendant la réparation.",
  },
];

const ETAPES = [
  {
    id: "e1",
    title: "Vous déposez votre demande",
    description: "Raison sociale, NINEA, registre de commerce et contact professionnel.",
  },
  {
    id: "e2",
    title: "Votre dossier passe en statut PENDING",
    description: "Vous recevez l'identifiant de votre organisation dès l'envoi du formulaire.",
  },
  {
    id: "e3",
    title: "LO Multimédia valide l'organisation",
    description:
      "La validation est faite par notre équipe grands comptes, puis vos accès entreprise vous sont transmis.",
  },
  {
    id: "e4",
    title: "Vous accédez à votre espace entreprise",
    description: "Même site, même connexion : votre espace affiche le suivi de vos devis.",
  },
];

/** Page « Entreprises » (/entreprise) : présentation + inscription organisation. */
export function B2bPage() {
  return (
    <main className="page-lo">
      <div className="container-lo">
        <nav className="fil-lo" aria-label="Fil d'Ariane">
          <Link to="/">Accueil</Link> / Entreprises
        </nav>

        <header className="tete-lo">
          <h1>Entreprises et organisations</h1>
          <p>
            LO Multimédia équipe les entreprises, administrations et ONG au Sénégal : devis sur
            mesure, facturation entreprise, livraison et SAV prioritaires.
          </p>
        </header>

        <div className="b2b-layout">
          <OrganizationRegistrationForm />

          <aside className="b2b-aside" aria-label="Offre entreprise">
            <div className="carte-lo">
              <h3>
                <LoIcon name="⭐" size={20} weight="duotone" /> Ce que comprend le compte entreprise
              </h3>
              {AVANTAGES.map((avantage) => (
                <div key={avantage.id} className="contact-carte">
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

            <div className="carte-lo">
              <h3>
                <LoIcon name="🎯" size={20} weight="duotone" /> Comment ça se passe
              </h3>
              <ol className="b2b-etapes">
                {ETAPES.map((etape) => (
                  <li key={etape.id}>
                    <b>{etape.title}</b>
                    <span>{etape.description}</span>
                  </li>
                ))}
              </ol>
              <div className="b2b-actions">
                <Link to="/entreprise/devis" className="btn-lo">
                  <LoIcon name="📝" size={16} aria-hidden="true" /> Demander un devis
                </Link>
                <Link to="/entreprise/espace/devis" className="btn-lo secondaire">
                  <LoIcon name="🔐" size={16} aria-hidden="true" /> Espace entreprise
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
