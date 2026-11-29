import { Outlet, createFileRoute } from "@tanstack/react-router";

import { LoPlusShell } from "@/domains/lo-plus-admin/components/LoPlusShell";

export const Route = createFileRoute("/admin/lo-plus")({
  head: () => ({
    meta: [{ title: "Back-office LO+ | LO Multimédia" }, { name: "robots", content: "noindex" }],
  }),
  component: () => (
    <LoPlusShell>
      <Outlet />
    </LoPlusShell>
  ),
});
