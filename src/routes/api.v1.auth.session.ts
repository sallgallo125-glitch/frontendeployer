import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routePublique } from "@/server/common/middlewares/routes";
import { cookieSessionEfface } from "@/server/core/session/cookie-session";
import { serviceComptes } from "@/server/modules/comptes/comptes.service";

// BFF : GET /api/v1/auth/session → ERP GET /ecommerce/clients/moi
// Publique : le front l'appelle au chargement pour savoir s'il est connecté
// (`user: null` sinon, sans 401).
export const Route = createFileRoute("/api/v1/auth/session")({
  server: {
    handlers: {
      GET: routePublique(async ({ idSession, requestId }) => {
        const profil = await serviceComptes().lireSession(idSession, requestId);
        const sessionPerdue = idSession !== null && profil === null;
        return repondreSucces(
          { user: profil },
          sessionPerdue ? { entetes: { "Set-Cookie": cookieSessionEfface() } } : {},
        );
      }),
    },
  },
});
