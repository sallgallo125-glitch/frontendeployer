import { createFileRoute } from "@tanstack/react-router";

import { AdminSettingsPage } from "@/domains/admin/pages/SettingsPage";

export const Route = createFileRoute("/admin/parametres")({
  head: () => ({
    meta: [
      { title: "Paramètres — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminSettingsPage,
});
