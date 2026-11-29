import { createFileRoute } from "@tanstack/react-router";

import { AdminReviewsPage } from "@/domains/admin/pages/ReviewsPage";

export const Route = createFileRoute("/admin/avis")({
  head: () => ({
    meta: [
      { title: "Avis clients — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminReviewsPage,
});
