import { createFileRoute } from "@tanstack/react-router";

import { AdminPerformancePage } from "@/domains/admin/pages/PerformancePage";

export const Route = createFileRoute("/admin/performance")({
  head: () => ({
    meta: [
      { title: "Performance — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPerformancePage,
});
