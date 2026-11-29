import { createFileRoute } from "@tanstack/react-router";

import { ReferralsPage } from "@/domains/lo-plus-admin/pages/ReferralsPage";

export const Route = createFileRoute("/admin/lo-plus/parrainage")({
  head: () => ({ meta: [{ title: "Parrainage · Back-office LO+ | LO Multimédia" }] }),
  component: ReferralsPage,
});
