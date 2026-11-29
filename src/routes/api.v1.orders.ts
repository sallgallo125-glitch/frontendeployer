import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routeClient } from "@/server/common/middlewares/routes";
import { validerCorps, validerDonnees } from "@/server/common/validation/valider";
import { schemaCommande, schemaFiltreCommandes } from "@/server/modules/commandes/commandes.dto";
import { serviceCommandes } from "@/server/modules/commandes/commandes.service";
import { lireIdPanier } from "@/server/modules/panier/cookie-panier";

// BFF : GET /api/v1/orders → ERP GET /ecommerce/commandes
//       POST /api/v1/orders (Idempotency-Key) → ERP POST /ecommerce/commandes
export const Route = createFileRoute("/api/v1/orders")({
  server: {
    handlers: {
      GET: routeClient(async ({ request, idSession, requestId }) => {
        const { status, page, limit } = validerDonnees(
          schemaFiltreCommandes,
          Object.fromEntries(new URL(request.url).searchParams),
        );
        const { commandes, meta } = await serviceCommandes().lister(idSession, status, requestId, page, limit);
        return repondreSucces(commandes, { meta });
      }),
      POST: routeClient(async ({ request, idSession, requestId }) => {
        const demande = await validerCorps(request, schemaCommande);
        const commande = await serviceCommandes().passer(
          idSession,
          lireIdPanier(request),
          demande,
          request.headers.get("Idempotency-Key"),
          requestId,
        );
        return repondreSucces(commande, { statut: 201 });
      }),
    },
  },
});
