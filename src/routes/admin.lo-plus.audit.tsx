import { createFileRoute } from "@tanstack/react-router";

import { AuditPage } from "@/domains/lo-plus-admin/pages/AuditPage";

export const Route = createFileRoute("/admin/lo-plus/audit")({
  head: () => ({ meta: [{ title: "Journal d'audit chaîné · Back-office LO+ | LO Multimédia" }] }),
  component: AuditPage,
});
