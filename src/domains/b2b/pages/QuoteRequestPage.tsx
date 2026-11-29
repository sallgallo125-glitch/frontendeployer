import { Link } from "@tanstack/react-router";

import { LoIcon } from "@/components/ui/lo-icon";

import { OrganizationSessionPanel } from "../components/OrganizationSessionPanel";
import { QuoteRequestForm } from "../components/QuoteRequestForm";

/** Page « Demande de devis » (/entreprise/devis). */
export function QuoteRequestPage() {
  return (
    <main className="page-lo">
      <div className="container-lo">
        <nav className="fil-lo" aria-label="Fil d'Ariane">
          <Link to="/">Accueil</Link> / <Link to="/entreprise">Entreprises</Link> / Demande de devis
        </nav>

        <header className="tete-lo">
          <h1>Demander un devis entreprise</h1>
          <p>
            Décrivez votre besoin : quantités, modèles, délais et lieu de livraison. Un chargé
            d'affaires vous répond sous 48 h ouvrées.
          </p>
        </header>

        <div className="b2b-layout">
          <QuoteRequestForm />

          <aside className="b2b-aside" aria-label="Informations">
            <OrganizationSessionPanel />

            <div className="carte-lo">
              <h3>
                <LoIcon name="ℹ️" size={20} weight="duotone" /> Pas encore inscrit ?
              </h3>
              <p>
                L'identifiant d'organisation est délivré à l'inscription entreprise. Déposez d'abord
                votre demande d'inscription.
              </p>
              <Link to="/entreprise" className="btn-lo secondaire">
                <LoIcon name="🏢" size={16} aria-hidden="true" /> Inscrire mon entreprise
              </Link>
            </div>

            <div className="carte-lo">
              <h3>
                <LoIcon name="📞" size={20} weight="duotone" /> Contact grands comptes
              </h3>
              <div className="contact-li">
                <LoIcon name="📱" size={18} aria-hidden="true" />
                <span>+221 77 998 04 04 — Appel et WhatsApp</span>
              </div>
              <div className="contact-li">
                <LoIcon name="✉️" size={18} aria-hidden="true" />
                <span>modou@lomultimedia.com</span>
              </div>
              <div className="contact-li">
                <LoIcon name="🕒" size={18} aria-hidden="true" />
                <span>Lundi – samedi, 9 h – 19 h</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
