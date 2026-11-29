import { createFileRoute } from "@tanstack/react-router";

import { AdminStatisticsPage } from "@/domains/admin/pages/StatisticsPage";

export const Route = createFileRoute("/admin/statistiques")({
  head: () => ({
    meta: [
      { title: "Statistiques — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminStatisticsPage,
});
