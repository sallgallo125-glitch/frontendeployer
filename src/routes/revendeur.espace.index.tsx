import { createFileRoute } from "@tanstack/react-router";

import { ResellerDashboardPage } from "@/domains/reseller/pages/ResellerDashboardPage";

export const Route = createFileRoute("/revendeur/espace/")({
  head: () => ({
    meta: [
      { title: "Tableau de bord revendeur | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResellerDashboardPage,
});
