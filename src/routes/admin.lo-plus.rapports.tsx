import { createFileRoute } from "@tanstack/react-router";

import { RapportsPage } from "@/domains/lo-plus-admin/pages/RapportsPage";

export const Route = createFileRoute("/admin/lo-plus/rapports")({
  head: () => ({ meta: [{ title: "Rapports et passif financier · Back-office LO+ | LO Multimédia" }] }),
  component: RapportsPage,
});
