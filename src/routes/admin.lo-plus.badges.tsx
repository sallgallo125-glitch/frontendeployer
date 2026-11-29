import { createFileRoute } from "@tanstack/react-router";

import { GamificationPage } from "@/domains/lo-plus-admin/pages/GamificationPage";

export const Route = createFileRoute("/admin/lo-plus/badges")({
  head: () => ({ meta: [{ title: "Badges et défis · Back-office LO+ | LO Multimédia" }] }),
  component: GamificationPage,
});
