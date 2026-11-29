import { createFileRoute } from "@tanstack/react-router";

import { AdminResellersPage } from "@/domains/admin/pages/ResellersPage";

export const Route = createFileRoute("/admin/revendeurs")({
  head: () => ({
    meta: [
      { title: "Candidatures revendeurs — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminResellersPage,
});
