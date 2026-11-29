import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { LoyaltyPage } from "@/domains/loyalty/pages/LoyaltyPage";

const TITRE = "Fidélité LO+ — cumulez des points et payez avec | LO Multimédia";
const DESCRIPTION =
  "Adhérez gratuitement au programme LO+ de LO Multimédia : 1 point par tranche de 10 000 FCFA, 1 point = 100 FCFA, paliers Bleu à Platinium, paiement de vos commandes en points et bons d'anniversaire.";

export const Route = createFileRoute("/fidelite")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: LoyaltyRoutePage,
});

function LoyaltyRoutePage() {
  return (
    <SiteChrome>
      <LoyaltyPage />
    </SiteChrome>
  );
}
