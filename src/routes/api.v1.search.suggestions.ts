import { createFileRoute } from "@tanstack/react-router";
import { appelerCatalogueErp, type ProduitResumeErp } from "@/server/erp/erp-catalogue";
import { construireSuggestions } from "@/server/erp/convertir-catalogue";
import { lireCategoriesErp } from "@/server/erp/referentiels-catalogue";
import { routePublique } from "@/server/common/middlewares/routes";
import { repondre, traiter } from "@/server/erp/reponses-bff";

// BFF : GET /api/v1/search/suggestions?q= → 5 produits (ERP, recherche) + catégories correspondantes.
export const Route = createFileRoute("/api/v1/search/suggestions")({
  server: {
    handlers: {
      GET: routePublique(({ request }) =>
        traiter(async () => {
          const q = (new URL(request.url).searchParams.get("q") ?? "").trim();
          if (!q) return repondre({ products: [], categories: [] });
          const [produits, categories] = await Promise.all([
            appelerCatalogueErp<ProduitResumeErp[]>("/produits", { recherche: q, limit: 5 }),
            lireCategoriesErp(),
          ]);
          return repondre(construireSuggestions(q, produits.data, categories));
        }),
      ),
    },
  },
});
