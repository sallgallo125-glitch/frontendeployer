import { createFileRoute } from "@tanstack/react-router";

import { AdminOrdersPage } from "@/domains/admin/pages/OrdersPage";

export const Route = createFileRoute("/admin/commandes")({
  head: () => ({
    meta: [
      { title: "Commandes — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminOrdersPage,
});
