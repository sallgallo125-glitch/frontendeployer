import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { FaqPage } from "@/domains/content/pages/FaqPage";

const TITRE = "FAQ — Questions fréquentes | LO Multimédia Dakar";
const DESCRIPTION =
  "Paiement, livraison au Sénégal, garantie, SAV et retours : toutes les réponses aux questions fréquentes de LO Multimédia.";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: FaqRoutePage,
});

function FaqRoutePage() {
  return (
    <SiteChrome>
      <FaqPage />
    </SiteChrome>
  );
}
