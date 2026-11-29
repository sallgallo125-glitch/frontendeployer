import { createFileRoute } from "@tanstack/react-router";
import { appelerCatalogueErp, type ProduitResumeErp } from "@/server/erp/erp-catalogue";
import { demandeFiltresMultiples, rechercherProduitsMultiples } from "@/server/erp/catalogue-multiple";
import { convertirMeta, convertirProduitResume, convertirRechercheProduits } from "@/server/erp/convertir-catalogue";
import { routePublique } from "@/server/common/middlewares/routes";
import { repondre, traiter } from "@/server/erp/reponses-bff";

// BFF : GET /api/v1/products → ERP GET /ecommerce/catalogue/produits
// Plusieurs catégories ou marques (`category=a,b`) : un appel ERP par combinaison, fusionnés ici.
export const Route = createFileRoute("/api/v1/products")({
  server: {
    handlers: {
      GET: routePublique(({ request }) =>
        traiter(async () => {
          const parametres = convertirRechercheProduits(new URL(request.url).searchParams);
          const reponse = demandeFiltresMultiples(parametres)
            ? await rechercherProduitsMultiples(parametres)
            : await appelerCatalogueErp<ProduitResumeErp[]>("/produits", parametres);
          return repondre(reponse.data.map(convertirProduitResume), convertirMeta(reponse.meta));
        }),
      ),
    },
  },
});
