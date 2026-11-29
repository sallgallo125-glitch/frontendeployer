import { createFileRoute } from "@tanstack/react-router";

import { CataloguePage } from "@/domains/lo-plus-admin/pages/CataloguePage";

export const Route = createFileRoute("/admin/lo-plus/catalogue")({
  head: () => ({ meta: [{ title: "Catalogue d'échange · Back-office LO+ | LO Multimédia" }] }),
  component: CataloguePage,
});
