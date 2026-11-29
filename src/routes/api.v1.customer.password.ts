import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routeClient } from "@/server/common/middlewares/routes";
import { validerCorps } from "@/server/common/validation/valider";
import { schemaChangementMotDePasse } from "@/server/modules/comptes/comptes.dto";
import { serviceComptes } from "@/server/modules/comptes/comptes.service";

// BFF : PATCH /api/v1/customer/password → ERP PATCH /ecommerce/clients/moi/mot-de-passe
export const Route = createFileRoute("/api/v1/customer/password")({
  server: {
    handlers: {
      PATCH: routeClient(async ({ request, idSession, requestId }) => {
        const demande = await validerCorps(request, schemaChangementMotDePasse);
        const profil = await serviceComptes().changerMotDePasse(idSession, demande, requestId);
        return repondreSucces({ user: profil });
      }),
    },
  },
});
