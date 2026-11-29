import { createFileRoute } from "@tanstack/react-router";

import { ClientPage } from "@/domains/lo-plus-admin/pages/ClientPage";

export const Route = createFileRoute("/admin/lo-plus/clients/$id")({
  head: () => ({ meta: [{ title: "Fiche client · Back-office LO+ | LO Multimédia" }] }),
  component: ClientPage,
});
