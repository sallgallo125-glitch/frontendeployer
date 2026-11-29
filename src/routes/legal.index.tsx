import { createFileRoute, redirect } from "@tanstack/react-router";
import { DEFAULT_LEGAL_SLUG } from "@/domains/content/types";

export const Route = createFileRoute("/legal/")({
  beforeLoad: () => {
    throw redirect({ to: "/legal/$slug", params: { slug: DEFAULT_LEGAL_SLUG }, replace: true });
  },
});
