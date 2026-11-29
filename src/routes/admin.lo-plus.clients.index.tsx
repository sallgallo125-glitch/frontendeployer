import { createFileRoute } from "@tanstack/react-router";

import { ClientsPage } from "@/domains/lo-plus-admin/pages/ClientsPage";

export const Route = createFileRoute("/admin/lo-plus/clients/")({
  head: () => ({ meta: [{ title: "Clients et cartes · Back-office LO+ | LO Multimédia" }] }),
  component: ClientsPage,
});
