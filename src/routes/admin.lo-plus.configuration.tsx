import { createFileRoute } from "@tanstack/react-router";

import { ConfigPage } from "@/domains/lo-plus-admin/pages/ConfigPage";

export const Route = createFileRoute("/admin/lo-plus/configuration")({
  head: () => ({ meta: [{ title: "Configuration · Back-office LO+ | LO Multimédia" }] }),
  component: ConfigPage,
});
