import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { DeliveryPage } from "@/domains/delivery/pages/DeliveryPage";

const TITRE = "Livraison au Sénégal — zones, délais et frais | LO Multimédia";
const DESCRIPTION =
  "Livraison LO Multimédia : Dakar en 24 h, régions en 48 à 72 h, retrait gratuit en showroom. Calculez vos frais selon votre zone, votre montant et le poids du colis.";

export const Route = createFileRoute("/livraison")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: DeliveryRoutePage,
});

function DeliveryRoutePage() {
  return (
    <SiteChrome>
      <DeliveryPage />
    </SiteChrome>
  );
}
