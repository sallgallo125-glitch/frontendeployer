import { createFileRoute } from "@tanstack/react-router";

import { AdminCustomerDetailPage } from "@/domains/admin/pages/CustomerDetailPage";

export const Route = createFileRoute("/admin/clients/$id")({
  head: () => ({
    meta: [
      { title: "Fiche client — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FicheClient,
});

function FicheClient() {
  const { id } = Route.useParams();
  return <AdminCustomerDetailPage id={id} />;
}
