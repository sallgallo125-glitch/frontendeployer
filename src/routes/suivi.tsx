import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { OrderTrackingCard } from "@/domains/delivery/components/OrderTrackingCard";

const TITRE = "Suivi de commande — où est mon colis ? | LO Multimédia";
const DESCRIPTION =
  "Suivez votre commande LO Multimédia en temps réel : saisissez votre numéro de commande et votre téléphone pour voir chaque étape jusqu'à la livraison.";

interface SuiviSearch {
  commande?: string | undefined;
  tel?: string | undefined;
}

export const Route = createFileRoute("/suivi")({
  validateSearch: (search: Record<string, unknown>): SuiviSearch => ({
    commande: typeof search["commande"] === "string" ? search["commande"] : undefined,
    tel: typeof search["tel"] === "string" ? search["tel"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: SuiviRoutePage,
});

function SuiviRoutePage() {
  const { commande, tel } = Route.useSearch();
  return (
    <SiteChrome>
      <main className="page-lo">
        <div className="container-lo">
          <nav className="fil-lo" aria-label="Fil d'Ariane">
            <Link to="/">Accueil</Link> / Suivi de commande
          </nav>
          <header className="tete-lo">
            <h1>Suivi de votre commande</h1>
            <p>
              Numéro de commande et téléphone utilisés lors de l'achat : vous voyez chaque étape,
              de la confirmation du paiement jusqu'à la remise du colis.
            </p>
          </header>
          <div style={{ maxWidth: 640, margin: "0 auto 48px" }}>
            <OrderTrackingCard variant="page" initial={{ orderNumber: commande, phone: tel }} />
          </div>
        </div>
      </main>
    </SiteChrome>
  );
}
