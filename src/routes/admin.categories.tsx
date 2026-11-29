import { createFileRoute } from "@tanstack/react-router";

import { AdminCategoriesPage } from "@/domains/admin/pages/CategoriesPage";

export const Route = createFileRoute("/admin/categories")({
  head: () => ({
    meta: [
      { title: "Catégories — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminCategoriesPage,
});
