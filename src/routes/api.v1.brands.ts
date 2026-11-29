import { createFileRoute } from "@tanstack/react-router";
import { convertirMarque } from "@/server/erp/convertir-catalogue";
import { lireMarquesErp } from "@/server/erp/referentiels-catalogue";
import { routePublique } from "@/server/common/middlewares/routes";
import { repondre, traiter } from "@/server/erp/reponses-bff";

// BFF : GET /api/v1/brands → ERP GET /ecommerce/catalogue/marques (cache court, V2.2)
export const Route = createFileRoute("/api/v1/brands")({
  server: {
    handlers: {
      GET: routePublique(() =>
        traiter(async () => {
          const marques = await lireMarquesErp();
          return repondre(marques.map(convertirMarque));
        }),
      ),
    },
  },
});
