import { createFileRoute } from "@tanstack/react-router";

import { B2bPage } from "@/domains/b2b/pages/B2bPage";

const TITRE = "Entreprises et organisations | LO Multimédia";
const DESCRIPTION =
  "Équipez votre entreprise avec LO Multimédia : devis sous 48 h, commande sur bon de commande, facturation entreprise, livraison et SAV prioritaires au Sénégal.";

export const Route = createFileRoute("/entreprise/")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: B2bPage,
});
