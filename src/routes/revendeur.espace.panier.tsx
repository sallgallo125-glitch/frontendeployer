import { createFileRoute } from "@tanstack/react-router";

import { ResellerCartPage } from "@/domains/reseller/pages/ResellerCartPage";

export const Route = createFileRoute("/revendeur/espace/panier")({
  head: () => ({
    meta: [{ title: "Panier revendeur | LO Multimédia" }, { name: "robots", content: "noindex" }],
  }),
  component: ResellerCartPage,
});
