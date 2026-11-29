import { createFileRoute } from "@tanstack/react-router";

import { AdminContentPage } from "@/domains/admin/pages/ContentPage";

export const Route = createFileRoute("/admin/contenu")({
  head: () => ({
    meta: [
      { title: "Contenu — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminContentPage,
});
