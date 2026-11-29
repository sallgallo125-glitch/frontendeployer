import { createFileRoute } from "@tanstack/react-router";

import { AdminNotificationsPage } from "@/domains/admin/pages/NotificationsPage";

export const Route = createFileRoute("/admin/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminNotificationsPage,
});
