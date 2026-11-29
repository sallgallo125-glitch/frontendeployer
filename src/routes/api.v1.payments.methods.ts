import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routePublique } from "@/server/common/middlewares/routes";
import { servicePaiement } from "@/server/modules/paiement/paiement.module";

// BFF : GET /api/v1/payments/methods → moyens de paiement en ligne que le site sait encaisser
// (prestataire configuré), pour relancer le paiement d'une commande EN_LIGNE.
export const Route = createFileRoute("/api/v1/payments/methods")({
  server: {
    handlers: {
      GET: routePublique(async () => repondreSucces({ methods: servicePaiement().moyens() })),
    },
  },
});
