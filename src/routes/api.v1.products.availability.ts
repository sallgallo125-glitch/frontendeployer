import { createFileRoute } from "@tanstack/react-router";
import type { AvailabilityRequestItem } from "@/types/catalog";
import { appelerCatalogueErp, type DisponibiliteProduitErp } from "@/server/erp/erp-catalogue";
import { convertirDemandesDisponibilite, convertirDisponibiliteProduit } from "@/server/erp/convertir-catalogue";
import { routePublique } from "@/server/common/middlewares/routes";
import { repondre, traiter } from "@/server/erp/reponses-bff";

// BFF : POST /api/v1/products/availability → ERP POST /ecommerce/catalogue/disponibilites
// Corps : { items: [{ productId, variantId? }] } — 1 à 100 demandes, contrôlées par l'ERP.
// Réponse : une disponibilité par demande, dans le même ordre.
export const Route = createFileRoute("/api/v1/products/availability")({
  server: {
    handlers: {
      POST: routePublique(({ request }) =>
        traiter(async () => {
          const corps = (await request.json().catch(() => null)) as { items?: unknown } | null;
          if (!corps || !Array.isArray(corps.items)) {
            return Response.json(
              { error: { code: "VALIDATION_INVALIDE", message: "Le corps doit contenir une liste « items »." } },
              { status: 400 },
            );
          }
          const reponse = await appelerCatalogueErp<DisponibiliteProduitErp[]>("/disponibilites", undefined, {
            produits: convertirDemandesDisponibilite(corps.items as AvailabilityRequestItem[]),
          });
          return repondre(reponse.data.map(convertirDisponibiliteProduit));
        }),
      ),
    },
  },
});
