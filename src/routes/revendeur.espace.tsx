import { Outlet, createFileRoute } from "@tanstack/react-router";

import { ResellerShell } from "@/domains/reseller";

export const Route = createFileRoute("/revendeur/espace")({
  head: () => ({
    meta: [{ title: "Espace revendeur | LO Multimédia" }, { name: "robots", content: "noindex" }],
  }),
  component: EspaceRevendeur,
});

function EspaceRevendeur() {
  return (
    <ResellerShell>
      <Outlet />
    </ResellerShell>
  );
}
