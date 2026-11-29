import { createFileRoute } from "@tanstack/react-router";

import { DisputesPage } from "@/domains/lo-plus-admin/pages/DisputesPage";

export const Route = createFileRoute("/admin/lo-plus/litiges")({
  validateSearch: (search: Record<string, unknown>): { id?: string } =>
    typeof search["id"] === "string" && search["id"] ? { id: search["id"] } : {},
  head: () => ({ meta: [{ title: "Litiges et blocages · Back-office LO+ | LO Multimédia" }] }),
  component: DisputesPage,
});
