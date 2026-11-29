import { createFileRoute, redirect } from "@tanstack/react-router";

/** Ancienne page « Cartes cadeaux » : remplacée par le back-office LO+. */
export const Route = createFileRoute("/admin/cartes-cadeaux")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/lo-plus/cartes-cadeaux", replace: true });
  },
});
