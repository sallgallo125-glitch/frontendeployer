import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routePublique } from "@/server/common/middlewares/routes";
import { validerCorps } from "@/server/common/validation/valider";
import { cookiePanier, lireIdPanier } from "@/server/modules/panier/cookie-panier";
import { schemaQuantitePanier } from "@/server/modules/panier/panier.dto";
import { servicePanier } from "@/server/modules/panier/panier.service";

// BFF : PATCH / DELETE /api/v1/cart/items/:itemId → quantité ou retrait, revalidés par l'ERP
export const Route = createFileRoute("/api/v1/cart/items/$itemId")({
  server: {
    handlers: {
      PATCH: routePublique(async ({ request, params, requestId }) => {
        const { quantity } = await validerCorps(request, schemaQuantitePanier);
        const { idPanier, panier } = await servicePanier().modifierQuantite(
          lireIdPanier(request),
          params["itemId"] ?? "",
          quantity,
          requestId,
        );
        return repondreSucces(panier, { entetes: { "Set-Cookie": cookiePanier(idPanier) } });
      }),
      DELETE: routePublique(async ({ request, params, requestId }) => {
        const { idPanier, panier } = await servicePanier().retirer(
          lireIdPanier(request),
          params["itemId"] ?? "",
          requestId,
        );
        return repondreSucces(panier, { entetes: { "Set-Cookie": cookiePanier(idPanier) } });
      }),
    },
  },
});
