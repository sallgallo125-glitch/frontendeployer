import { createFileRoute } from "@tanstack/react-router";

import { AdminCustomersPage } from "@/domains/admin/pages/CustomersPage";

export const Route = createFileRoute("/admin/clients/")({
  head: () => ({
    meta: [
      { title: "Clients — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminCustomersPage,
});
