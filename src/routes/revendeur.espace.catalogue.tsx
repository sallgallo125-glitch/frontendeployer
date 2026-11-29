import { createFileRoute } from "@tanstack/react-router";

import { ResellerCataloguePage } from "@/domains/reseller/pages/ResellerCataloguePage";

export const Route = createFileRoute("/revendeur/espace/catalogue")({
  head: () => ({
    meta: [
      { title: "Catalogue remisé | Espace revendeur LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResellerCataloguePage,
});
