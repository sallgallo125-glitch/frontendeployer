import { createFileRoute } from "@tanstack/react-router";

import { AdminInventoryPage } from "@/domains/admin/pages/InventoryPage";

export const Route = createFileRoute("/admin/produits")({
  head: () => ({
    meta: [
      { title: "Produits et stock — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminInventoryPage,
});
