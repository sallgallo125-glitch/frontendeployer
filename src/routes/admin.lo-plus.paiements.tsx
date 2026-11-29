import { createFileRoute } from "@tanstack/react-router";

import { PaiementsPage } from "@/domains/lo-plus-admin/pages/PaiementsPage";

export const Route = createFileRoute("/admin/lo-plus/paiements")({
  head: () => ({ meta: [{ title: "Paiements en ligne & Rapprochement · Back-office LO+ | LO Multimédia" }] }),
  component: PaiementsPage,
});
