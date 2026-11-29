import { Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";

import { AdminShell } from "@/domains/admin/components/AdminShell";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex" }],
  }),
  component: AdminLayout,
});

/**
 * Le back-office n'utilise pas l'habillage du site public : il a sa propre
 * barre supérieure. Le back-office LO+ (/admin/lo-plus) reprend l'habillage
 * complet du prototype LMIH et gère lui-même sa garde d'accès.
 */
function AdminLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  if (pathname === "/admin/lo-plus" || pathname.startsWith("/admin/lo-plus/")) return <Outlet />;
  return (
    <AdminShell>
      <Outlet />
    </AdminShell>
  );
}
