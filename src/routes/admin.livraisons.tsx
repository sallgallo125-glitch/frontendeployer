import { createFileRoute } from "@tanstack/react-router";

import { AdminDeliveryPage } from "@/domains/admin/pages/DeliveryPage";

export const Route = createFileRoute("/admin/livraisons")({
  head: () => ({
    meta: [
      { title: "Livraisons — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminDeliveryPage,
});
