import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routeClient } from "@/server/common/middlewares/routes";
import { validerCorps } from "@/server/common/validation/valider";
import { schemaModificationProfil } from "@/server/modules/comptes/comptes.dto";
import { serviceComptes } from "@/server/modules/comptes/comptes.service";

// BFF : GET / PATCH /api/v1/customer/profile → ERP GET / PATCH /ecommerce/clients/moi
export const Route = createFileRoute("/api/v1/customer/profile")({
  server: {
    handlers: {
      GET: routeClient(async ({ idSession, requestId }) =>
        repondreSucces(await serviceComptes().obtenirProfil(idSession, requestId)),
      ),
      PATCH: routeClient(async ({ request, idSession, requestId }) => {
        const demande = await validerCorps(request, schemaModificationProfil);
        return repondreSucces(await serviceComptes().modifierProfil(idSession, demande, requestId));
      }),
    },
  },
});
