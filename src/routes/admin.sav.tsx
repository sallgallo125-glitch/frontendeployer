import { createFileRoute } from "@tanstack/react-router";

import { AdminSavPage } from "@/domains/admin/pages/SavPage";

export const Route = createFileRoute("/admin/sav")({
  head: () => ({
    meta: [
      { title: "Tickets SAV — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminSavPage,
});
