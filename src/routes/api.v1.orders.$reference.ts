import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routeClient } from "@/server/common/middlewares/routes";
import { serviceCommandes } from "@/server/modules/commandes/commandes.service";

// BFF : GET /api/v1/orders/:reference → ERP GET /ecommerce/commandes/:reference (détail + historique)
export const Route = createFileRoute("/api/v1/orders/$reference")({
  server: {
    handlers: {
      GET: routeClient(async ({ params, idSession, requestId }) =>
        repondreSucces(
          await serviceCommandes().obtenir(idSession, params["reference"] ?? "", requestId),
        ),
      ),
    },
  },
});
