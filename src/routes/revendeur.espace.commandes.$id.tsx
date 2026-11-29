import { createFileRoute } from "@tanstack/react-router";

import { ResellerOrderDetailPage } from "@/domains/reseller/pages/ResellerOrderDetailPage";

export const Route = createFileRoute("/revendeur/espace/commandes/$id")({
  head: () => ({
    meta: [
      { title: "Détail de commande revendeur | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DetailCommande,
});

function DetailCommande() {
  const { id } = Route.useParams();
  return <ResellerOrderDetailPage id={id} />;
}
