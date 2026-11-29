import { createFileRoute } from "@tanstack/react-router";

import { DashboardPage } from "@/domains/lo-plus-admin/pages/DashboardPage";

export const Route = createFileRoute("/admin/lo-plus/")({
  head: () => ({ meta: [{ title: "Tableau de bord · Back-office LO+ | LO Multimédia" }] }),
  component: DashboardPage,
});
