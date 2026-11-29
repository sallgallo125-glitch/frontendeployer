import { createFileRoute } from "@tanstack/react-router";
import { appelerCatalogueErp, type ProduitDetailErp } from "@/server/erp/erp-catalogue";
import { convertirProduitDetail } from "@/server/erp/convertir-catalogue";
import { routePublique } from "@/server/common/middlewares/routes";
import { repondre, traiter } from "@/server/erp/reponses-bff";

// BFF : GET /api/v1/products/:slug → ERP GET /ecommerce/catalogue/produits/:slug
// Accepte un ancien slug ou le code article : la réponse porte toujours le slug
// canonique, que la page produit utilise pour rediriger si besoin.
export const Route = createFileRoute("/api/v1/products/$slug")({
  server: {
    handlers: {
      GET: routePublique(({ params }) =>
        traiter(async () => {
          const reponse = await appelerCatalogueErp<ProduitDetailErp>(`/produits/${encodeURIComponent((params["slug"] ?? ""))}`);
          return repondre(convertirProduitDetail(reponse.data));
        }),
      ),
    },
  },
});
