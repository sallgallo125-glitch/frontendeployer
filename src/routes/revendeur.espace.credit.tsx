import { createFileRoute } from "@tanstack/react-router";

import { ResellerCreditPage } from "@/domains/reseller/pages/ResellerCreditPage";

export const Route = createFileRoute("/revendeur/espace/credit")({
  head: () => ({
    meta: [
      { title: "Ligne de crédit revendeur | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResellerCreditPage,
});
