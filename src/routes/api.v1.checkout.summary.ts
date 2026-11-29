import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routeClient } from "@/server/common/middlewares/routes";
import { validerCorps } from "@/server/common/validation/valider";
import { schemaRecapitulatif } from "@/server/modules/commandes/commandes.dto";
import { serviceCommandes } from "@/server/modules/commandes/commandes.service";
import { lireIdPanier } from "@/server/modules/panier/cookie-panier";

// BFF : POST /api/v1/checkout/summary → ERP POST /ecommerce/commandes/validation (avec livraison)
export const Route = createFileRoute("/api/v1/checkout/summary")({
  server: {
    handlers: {
      POST: routeClient(async ({ request, idSession, requestId }) => {
        const destination = await validerCorps(request, schemaRecapitulatif);
        return repondreSucces(
          await serviceCommandes().recapituler(
            idSession,
            lireIdPanier(request),
            destination,
            requestId,
          ),
        );
      }),
    },
  },
});
