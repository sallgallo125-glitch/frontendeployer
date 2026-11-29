import { createFileRoute } from "@tanstack/react-router";

import { MobileSimPage } from "@/domains/lo-plus-admin/pages/MobileSimPage";

export const Route = createFileRoute("/admin/lo-plus/mobile")({
  head: () => ({ meta: [{ title: "Simulation mobile client · Back-office LO+ | LO Multimédia" }] }),
  component: MobileSimPage,
});
