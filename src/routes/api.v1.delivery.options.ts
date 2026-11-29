import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routePublique } from "@/server/common/middlewares/routes";
import { serviceLivraison } from "@/server/modules/livraison/livraison.service";

// BFF : GET /api/v1/delivery/options → ERP GET /ecommerce/livraison/options
export const Route = createFileRoute("/api/v1/delivery/options")({
  server: {
    handlers: {
      GET: routePublique(async ({ requestId }) =>
        repondreSucces(await serviceLivraison().lireOptions(requestId)),
      ),
    },
  },
});
