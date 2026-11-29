import { createFileRoute } from "@tanstack/react-router";
import { convertirMarque } from "@/server/erp/convertir-catalogue";
import { lireMarquesErp } from "@/server/erp/referentiels-catalogue";
import { routePublique } from "@/server/common/middlewares/routes";
import { repondre, traiter } from "@/server/erp/reponses-bff";

// BFF : GET /api/v1/brands/:slug — le contrat n'a pas de route « une marque » :
// on cherche dans la liste des marques (courte, une seule requête).
export const Route = createFileRoute("/api/v1/brands/$slug")({
  server: {
    handlers: {
      GET: routePublique(({ params }) =>
        traiter(async () => {
          const marques = await lireMarquesErp();
          const marque = marques.find((candidate) => candidate.slug === (params["slug"] ?? ""));
          if (!marque) {
            return Response.json(
              { error: { code: "MARQUE_INTROUVABLE", message: `La marque '${(params["slug"] ?? "")}' n'existe pas.` } },
              { status: 404 },
            );
          }
          return repondre(convertirMarque(marque));
        }),
      ),
    },
  },
});
