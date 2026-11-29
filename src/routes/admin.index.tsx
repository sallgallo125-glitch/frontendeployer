import { createFileRoute } from "@tanstack/react-router";

import { AdminDashboardPage } from "@/domains/admin/pages/DashboardPage";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Tableau de bord — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminDashboardPage,
});
