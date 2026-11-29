import { createFileRoute } from "@tanstack/react-router";

import { SiteChrome } from "@/components/layout/SiteChrome";
import { GiftCardPage } from "@/domains/giftcard/pages/GiftCardPage";

const TITRE = "Carte cadeau — de 25 000 à 500 000 FCFA | LO Multimédia";
const DESCRIPTION =
  "Offrez une carte cadeau LO Multimédia : montant libre ou prédéfini, format numérique ou physique, valable 12 mois en ligne et dans nos showrooms de Dakar.";

export const Route = createFileRoute("/carte-cadeau")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: GiftCardRoutePage,
});

function GiftCardRoutePage() {
  return (
    <SiteChrome>
      <GiftCardPage />
    </SiteChrome>
  );
}
