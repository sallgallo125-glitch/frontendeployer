import { createFileRoute } from "@tanstack/react-router";

import { AdminAdsPage } from "@/domains/admin/pages/AdsPage";

export const Route = createFileRoute("/admin/publicite")({
  head: () => ({
    meta: [
      { title: "Publicité et pop-ups — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminAdsPage,
});
