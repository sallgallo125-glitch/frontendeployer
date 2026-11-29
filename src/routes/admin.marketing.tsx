import { createFileRoute } from "@tanstack/react-router";

import { AdminMarketingPage } from "@/domains/admin/pages/MarketingPage";

export const Route = createFileRoute("/admin/marketing")({
  head: () => ({
    meta: [
      { title: "Marketing — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminMarketingPage,
});
