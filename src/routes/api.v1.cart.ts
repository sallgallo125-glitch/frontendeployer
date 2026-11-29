import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routePublique } from "@/server/common/middlewares/routes";
import { lireIdPanier } from "@/server/modules/panier/cookie-panier";
import { servicePanier } from "@/server/modules/panier/panier.service";

// BFF : GET /api/v1/cart → lignes du panier + ERP POST /ecommerce/commandes/validation
export const Route = createFileRoute("/api/v1/cart")({
  server: {
    handlers: {
      GET: routePublique(async ({ request, requestId }) =>
        repondreSucces(await servicePanier().lire(lireIdPanier(request), requestId)),
      ),
    },
  },
});
