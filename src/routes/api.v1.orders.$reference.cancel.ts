import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routeClient } from "@/server/common/middlewares/routes";
import { validerCorps } from "@/server/common/validation/valider";
import { schemaAnnulation } from "@/server/modules/commandes/commandes.dto";
import { serviceCommandes } from "@/server/modules/commandes/commandes.service";

// BFF : POST /api/v1/orders/:reference/cancel → ERP POST /ecommerce/commandes/:reference/annulation
export const Route = createFileRoute("/api/v1/orders/$reference/cancel")({
  server: {
    handlers: {
      POST: routeClient(async ({ request, params, idSession, requestId }) => {
        const { reason } = await validerCorps(request, schemaAnnulation);
        return repondreSucces(
          await serviceCommandes().annuler(idSession, params["reference"] ?? "", reason, requestId),
        );
      }),
    },
  },
});
