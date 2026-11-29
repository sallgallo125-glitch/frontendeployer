import { createFileRoute } from "@tanstack/react-router";

import { RulesPage } from "@/domains/lo-plus-admin/pages/RulesPage";

export const Route = createFileRoute("/admin/lo-plus/regles")({
  head: () => ({ meta: [{ title: "Paliers et règles · Back-office LO+ | LO Multimédia" }] }),
  component: RulesPage,
});
