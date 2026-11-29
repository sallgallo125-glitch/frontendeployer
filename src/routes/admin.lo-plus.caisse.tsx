import { createFileRoute } from "@tanstack/react-router";

import { CaissePage } from "@/domains/lo-plus-admin/pages/CaissePage";

export const Route = createFileRoute("/admin/lo-plus/caisse")({
  head: () => ({ meta: [{ title: "Caisse et points · Back-office LO+ | LO Multimédia" }] }),
  component: CaissePage,
});
