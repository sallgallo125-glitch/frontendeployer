import { createFileRoute } from "@tanstack/react-router";

import { repondreSucces } from "@/server/common/http/reponses";
import { routePublique } from "@/server/common/middlewares/routes";
import { servicePaiement } from "@/server/modules/paiement/paiement.module";

// Webhook du prestataire → déclaration ERP POST /ecommerce/commandes/:reference/paiement-en-ligne.
// Publique (appel de serveur à serveur) : la signature du prestataire, vérifiée sur le
// corps BRUT (ou l'URL signée, Orange Money) avant toute lecture, tient lieu
// d'authentification (REGLES §7).
export const Route = createFileRoute("/api/v1/payments/webhook/$provider")({
  server: {
    handlers: {
      POST: routePublique(async ({ request, params, requestId }) => {
        const corpsBrut = await request.text();
        const { traitement, rejoue } = await servicePaiement().traiterWebhook(
          params["provider"] ?? "",
          corpsBrut,
          request.headers,
          requestId,
          new URL(request.url),
        );
        return repondreSucces({
          received: true,
          result: traitement.resultat,
          // Code de refus de l'ERP (remboursement) : utile au diagnostic, rien de sensible.
          erpCode: traitement.codeErp,
          replayed: rejoue,
        });
      }),
    },
  },
});
