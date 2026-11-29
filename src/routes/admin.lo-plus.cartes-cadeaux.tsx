import { createFileRoute } from "@tanstack/react-router";

import { GiftCardsPage } from "@/domains/lo-plus-admin/pages/GiftCardsPage";

export const Route = createFileRoute("/admin/lo-plus/cartes-cadeaux")({
  validateSearch: (search: Record<string, unknown>): { id?: string } =>
    typeof search["id"] === "string" && search["id"] ? { id: search["id"] } : {},
  head: () => ({ meta: [{ title: "Cartes cadeaux · Back-office LO+ | LO Multimédia" }] }),
  component: GiftCardsPage,
});
