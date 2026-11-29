import { createFileRoute, redirect } from "@tanstack/react-router";

/** Ancienne page « Fidélité » : remplacée par le back-office LO+. */
export const Route = createFileRoute("/admin/fidelite")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/lo-plus", replace: true });
  },
});
