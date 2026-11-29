import { createFileRoute } from "@tanstack/react-router";

import { erreurBff } from "@/server/common/errors/erreur-api";
import { repondreSucces } from "@/server/common/http/reponses";
import { routePublique } from "@/server/common/middlewares/routes";
import { validerCorps } from "@/server/common/validation/valider";
import { schemaConclusionDemo } from "@/server/modules/paiement/paiement.dto";
import { prestataireDemo } from "@/server/modules/paiement/paiement.module";

/** N'existe que si un moyen est encaissé par le prestataire de démonstration. */
function demoActive() {
  const demo = prestataireDemo();
  if (!demo) throw erreurBff("PRESTATAIRE_INCONNU");
  return demo;
}

// Prestataire de DÉMONSTRATION : lecture de la session (page simulée) et
// conclusion par le « client » (envoi du webhook signé au site).
export const Route = createFileRoute("/api/v1/payments/demo/$sessionId")({
  server: {
    handlers: {
      GET: routePublique(async ({ params }) => {
        const session = demoActive().lireSession(params["sessionId"] ?? "");
        if (!session) throw erreurBff("SESSION_PAIEMENT_INTROUVABLE");
        return repondreSucces({
          orderReference: session.referenceCommande,
          method: session.moyen,
          amountXof: session.montant,
          expiresAt: session.expireA,
          status: session.statut,
        });
      }),
      POST: routePublique(async ({ request, params }) => {
        const { outcome, amountXof } = await validerCorps(request, schemaConclusionDemo);
        const resultat = await demoActive().conclure(
          params["sessionId"] ?? "",
          outcome === "PAID" ? "PAYEE" : "ECHOUEE",
          amountXof === undefined ? {} : { montant: amountXof },
        );
        return repondreSucces({
          returnUrl: resultat.urlRetour,
          webhookStatus: resultat.statutWebhook,
          webhookResponse: resultat.reponseWebhook,
        });
      }),
    },
  },
});
