import { createFileRoute } from "@tanstack/react-router";

import { ResellerOrdersPage } from "@/domains/reseller/pages/ResellerOrdersPage";

export const Route = createFileRoute("/revendeur/espace/commandes/")({
  head: () => ({
    meta: [
      { title: "Commandes revendeur | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResellerOrdersPage,
});
