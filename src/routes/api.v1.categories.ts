import { createFileRoute } from "@tanstack/react-router";
import { convertirCategorie } from "@/server/erp/convertir-catalogue";
import { lireCategoriesErp } from "@/server/erp/referentiels-catalogue";
import { routePublique } from "@/server/common/middlewares/routes";
import { repondre, traiter } from "@/server/erp/reponses-bff";

// BFF : GET /api/v1/categories → ERP GET /ecommerce/catalogue/categories (cache court, V2.2)
export const Route = createFileRoute("/api/v1/categories")({
  server: {
    handlers: {
      GET: routePublique(() =>
        traiter(async () => {
          const categories = await lireCategoriesErp();
          return repondre(categories.map((categorie, index) => convertirCategorie(categorie, null, index + 1)));
        }),
      ),
    },
  },
});
