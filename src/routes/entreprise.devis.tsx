import { createFileRoute } from "@tanstack/react-router";

import { QuoteRequestPage } from "@/domains/b2b/pages/QuoteRequestPage";

const TITRE = "Demander un devis entreprise | LO Multimédia";
const DESCRIPTION =
  "Demandez un devis entreprise à LO Multimédia : équipement informatique, réseau, sécurité, impression. Réponse d'un chargé d'affaires sous 48 h ouvrées.";

export const Route = createFileRoute("/entreprise/devis")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: QuoteRequestPage,
});
