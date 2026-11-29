import { Outlet, createFileRoute } from "@tanstack/react-router";

import { SiteChrome } from "@/components/layout/SiteChrome";

export const Route = createFileRoute("/entreprise")({
  component: EntrepriseLayout,
});

function EntrepriseLayout() {
  return (
    <SiteChrome>
      <Outlet />
    </SiteChrome>
  );
}
