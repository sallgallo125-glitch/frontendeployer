import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routePublique } from "@/server/common/middlewares/routes";
import { validerCorps } from "@/server/common/validation/valider";
import { cookiePanier, lireIdPanier } from "@/server/modules/panier/cookie-panier";
import { schemaAjoutPanier } from "@/server/modules/panier/panier.dto";
import { servicePanier } from "@/server/modules/panier/panier.service";

// BFF : POST /api/v1/cart/items → ajout d'une ligne, validée par l'ERP
export const Route = createFileRoute("/api/v1/cart/items")({
  server: {
    handlers: {
      POST: routePublique(async ({ request, requestId }) => {
        const demande = await validerCorps(request, schemaAjoutPanier);
        const { idPanier, panier } = await servicePanier().ajouter(
          lireIdPanier(request),
          demande,
          requestId,
        );
        return repondreSucces(panier, { entetes: { "Set-Cookie": cookiePanier(idPanier) } });
      }),
    },
  },
});
