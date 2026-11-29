import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routePublique } from "@/server/common/middlewares/routes";
import { validerCorps } from "@/server/common/validation/valider";
import { cookieSession } from "@/server/core/session/cookie-session";
import { schemaConnexion } from "@/server/modules/comptes/comptes.dto";
import { serviceComptes } from "@/server/modules/comptes/comptes.service";

// BFF : POST /api/v1/auth/login → ERP POST /ecommerce/clients/connexion
export const Route = createFileRoute("/api/v1/auth/login")({
  server: {
    handlers: {
      POST: routePublique(async ({ request, requestId }) => {
        const demande = await validerCorps(request, schemaConnexion);
        const { idSession, profil } = await serviceComptes().connecter(demande, requestId);
        return repondreSucces(
          { user: profil },
          { entetes: { "Set-Cookie": cookieSession(idSession) } },
        );
      }),
    },
  },
});
