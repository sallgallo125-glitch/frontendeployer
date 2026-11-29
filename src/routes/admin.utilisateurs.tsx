import { createFileRoute } from "@tanstack/react-router";

import { AdminUsersPage } from "@/domains/admin/pages/UsersPage";

export const Route = createFileRoute("/admin/utilisateurs")({
  head: () => ({
    meta: [
      { title: "Utilisateurs — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminUsersPage,
});
