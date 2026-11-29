import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routeClient } from "@/server/common/middlewares/routes";
import { validerCorps } from "@/server/common/validation/valider";
import { schemaModificationAdresse } from "@/server/modules/comptes/comptes.dto";
import { serviceAdresses } from "@/server/modules/comptes/adresses.service";

// BFF : PATCH / DELETE /api/v1/customer/addresses/:addressId → ERP …/clients/moi/adresses/:adresseId
export const Route = createFileRoute("/api/v1/customer/addresses/$addressId")({
  server: {
    handlers: {
      PATCH: routeClient(async ({ request, params, idSession, requestId }) => {
        const demande = await validerCorps(request, schemaModificationAdresse);
        return repondreSucces(
          await serviceAdresses().modifier(
            idSession,
            params["addressId"] ?? "",
            demande,
            requestId,
          ),
        );
      }),
      DELETE: routeClient(async ({ params, idSession, requestId }) => {
        await serviceAdresses().supprimer(idSession, params["addressId"] ?? "", requestId);
        return repondreSucces({ status: "DELETED" });
      }),
    },
  },
});
