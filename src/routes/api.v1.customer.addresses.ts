import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routeClient } from "@/server/common/middlewares/routes";
import { validerCorps } from "@/server/common/validation/valider";
import { schemaAjoutAdresse } from "@/server/modules/comptes/comptes.dto";
import { serviceAdresses } from "@/server/modules/comptes/adresses.service";

// BFF : GET / POST /api/v1/customer/addresses → ERP GET / POST /ecommerce/clients/moi/adresses
export const Route = createFileRoute("/api/v1/customer/addresses")({
  server: {
    handlers: {
      GET: routeClient(async ({ idSession, requestId }) =>
        repondreSucces(await serviceAdresses().lister(idSession, requestId)),
      ),
      POST: routeClient(async ({ request, idSession, requestId }) => {
        const demande = await validerCorps(request, schemaAjoutAdresse);
        return repondreSucces(await serviceAdresses().ajouter(idSession, demande, requestId), {
          statut: 201,
        });
      }),
    },
  },
});
