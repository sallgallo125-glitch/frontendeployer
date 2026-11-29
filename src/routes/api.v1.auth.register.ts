import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routePublique } from "@/server/common/middlewares/routes";
import { validerCorps } from "@/server/common/validation/valider";
import { cookieSession } from "@/server/core/session/cookie-session";
import { schemaInscription } from "@/server/modules/comptes/comptes.dto";
import { serviceComptes } from "@/server/modules/comptes/comptes.service";

// BFF : POST /api/v1/auth/register → ERP POST /ecommerce/clients/inscription
export const Route = createFileRoute("/api/v1/auth/register")({
  server: {
    handlers: {
      POST: routePublique(async ({ request, requestId }) => {
        const demande = await validerCorps(request, schemaInscription);
        const { idSession, profil } = await serviceComptes().inscrire(demande, requestId);
        return repondreSucces(
          { user: profil },
          { statut: 201, entetes: { "Set-Cookie": cookieSession(idSession) } },
        );
      }),
    },
  },
});
