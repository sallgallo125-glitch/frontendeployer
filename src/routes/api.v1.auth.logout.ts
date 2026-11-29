import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routePublique } from "@/server/common/middlewares/routes";
import { cookieSessionEfface } from "@/server/core/session/cookie-session";
import { serviceComptes } from "@/server/modules/comptes/comptes.service";

// BFF : POST /api/v1/auth/logout → ERP POST /ecommerce/clients/deconnexion
// Publique : se déconnecter doit marcher même avec une session déjà expirée.
export const Route = createFileRoute("/api/v1/auth/logout")({
  server: {
    handlers: {
      POST: routePublique(async ({ idSession, requestId }) => {
        await serviceComptes().deconnecter(idSession, requestId);
        return repondreSucces(
          { status: "LOGGED_OUT" },
          { entetes: { "Set-Cookie": cookieSessionEfface() } },
        );
      }),
    },
  },
});
