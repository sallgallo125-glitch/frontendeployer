import { createFileRoute } from "@tanstack/react-router";

import { LivraisonsPage } from "@/domains/lo-plus-admin/pages/LivraisonsPage";

export const Route = createFileRoute("/admin/lo-plus/livraisons")({
  head: () => ({ meta: [{ title: "Livraisons et crédit différé · Back-office LO+ | LO Multimédia" }] }),
  component: LivraisonsPage,
});
