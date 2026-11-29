import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routeClient } from "@/server/common/middlewares/routes";
import { validerCorps } from "@/server/common/validation/valider";
import { schemaOuvertureSession } from "@/server/modules/paiement/paiement.dto";
import { servicePaiement } from "@/server/modules/paiement/paiement.module";

// BFF : POST /api/v1/orders/:reference/payment-session { method } → session chez le prestataire
// du moyen choisi, au montant exact `montantAPayerEnLigne` relu à l'ERP (GET /ecommerce/commandes/:reference)
export const Route = createFileRoute("/api/v1/orders/$reference/payment-session")({
  server: {
    handlers: {
      POST: routeClient(async ({ request, params, idSession, requestId }) => {
        const { method } = await validerCorps(request, schemaOuvertureSession);
        return repondreSucces(
          await servicePaiement().ouvrirSession(
            idSession,
            params["reference"] ?? "",
            method,
            requestId,
          ),
          { statut: 201 },
        );
      }),
    },
  },
});
