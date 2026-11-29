import { createFileRoute } from "@tanstack/react-router";

import { B2bQuotesSpacePage } from "@/domains/b2b/pages/B2bQuotesSpacePage";

const TITRE = "Espace entreprise — suivi des devis | LO Multimédia";
const DESCRIPTION =
  "Suivez vos devis LO Multimédia depuis votre espace entreprise : montants, conditions de paiement et dates de validité.";

export const Route = createFileRoute("/entreprise/espace/devis")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: B2bQuotesSpacePage,
});
