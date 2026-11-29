import { Outlet, createFileRoute } from "@tanstack/react-router";

import { SiteChrome } from "@/components/layout/SiteChrome";

/** Route parente `/revendeur` : la page publique vit dans `revendeur.index.tsx`. */
export const Route = createFileRoute("/revendeur")({
  component: RevendeurLayout,
});

function RevendeurLayout() {
  return (
    <SiteChrome>
      <Outlet />
    </SiteChrome>
  );
}
