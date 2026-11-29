import { createFileRoute } from "@tanstack/react-router";
import { appelerCatalogueErp, type ProduitResumeErp } from "@/server/erp/erp-catalogue";
import { convertirMeta, convertirProduitResume } from "@/server/erp/convertir-catalogue";
import { routePublique } from "@/server/common/middlewares/routes";
import { repondre, traiter } from "@/server/erp/reponses-bff";

// BFF : GET /api/v1/search?q=&page=&pageSize= → ERP GET /ecommerce/catalogue/produits?recherche=
export const Route = createFileRoute("/api/v1/search")({
  server: {
    handlers: {
      GET: routePublique(({ request }) =>
        traiter(async () => {
          const parametres = new URL(request.url).searchParams;
          const q = (parametres.get("q") ?? "").trim();
          const reponse = await appelerCatalogueErp<ProduitResumeErp[]>("/produits", {
            recherche: q || undefined,
            page: parametres.get("page") ? Number(parametres.get("page")) : undefined,
            limit: parametres.get("pageSize") ? Number(parametres.get("pageSize")) : undefined,
          });
          return repondre(reponse.data.map(convertirProduitResume), { q, ...convertirMeta(reponse.meta) });
        }),
      ),
    },
  },
});
