import { createFileRoute } from "@tanstack/react-router";

import { ResellerPage } from "@/domains/marketing/pages/ResellerPage";

const TITRE = "Devenir revendeur partenaire | LO Multimédia";
const DESCRIPTION =
  "Rejoignez le réseau revendeur LO Multimédia au Sénégal : remises par palier, stock prioritaire, paiement à 30 jours et SAV accéléré. Candidature en ligne.";

export const Route = createFileRoute("/revendeur/")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResellerPage,
});
