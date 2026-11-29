import { createFileRoute } from "@tanstack/react-router";

import { ResellerInvoicesPage } from "@/domains/reseller/pages/ResellerInvoicesPage";

export const Route = createFileRoute("/revendeur/espace/factures")({
  head: () => ({
    meta: [{ title: "Factures revendeur | LO Multimédia" }, { name: "robots", content: "noindex" }],
  }),
  component: ResellerInvoicesPage,
});
