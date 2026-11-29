import { createFileRoute } from "@tanstack/react-router";

import { AdminBrandPagesPage } from "@/domains/admin/pages/BrandPagesPage";

export const Route = createFileRoute("/admin/marques")({
  head: () => ({
    meta: [
      { title: "Pages marques — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminBrandPagesPage,
});
