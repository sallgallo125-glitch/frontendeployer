import { createFileRoute } from "@tanstack/react-router";
import { convertirDevisesAffichage } from "@/server/erp/convertir-catalogue";
import { appelerCanalErp, type DeviseAffichageErp } from "@/server/erp/erp-catalogue";
import { routePublique } from "@/server/common/middlewares/routes";
import { repondre } from "@/server/erp/reponses-bff";
import type { DisplayCurrency } from "@/types/catalog";

/** La configuration du canal est relue au plus toutes les 5 minutes (directive multi-devises). */
const DUREE_CACHE_MS = 5 * 60 * 1000;
let cache: { devises: DisplayCurrency[]; jusqua: number } | undefined;

/**
 * Devises d'affichage lues dans `GET /ecommerce/configuration`, jamais dans
 * `GET /devises/taux-actifs` (route du personnel) ni dans le code du site.
 * ERP injoignable ou liste vide : `[]` — le site n'affiche alors que le XOF.
 */
async function lireDevisesAffichage(): Promise<DisplayCurrency[]> {
  if (cache && cache.jusqua > Date.now()) return cache.devises;
  try {
    const reponse = await appelerCanalErp<{ devisesAffichage?: DeviseAffichageErp[] }>("/configuration");
    const devises = convertirDevisesAffichage(reponse.data.devisesAffichage);
    cache = { devises, jusqua: Date.now() + DUREE_CACHE_MS };
    return devises;
  } catch (erreur) {
    console.error("[BFF devises]", erreur);
    return cache?.devises ?? [];
  }
}

// BFF : GET /api/v1/devises-affichage → ERP GET /ecommerce/configuration (devisesAffichage)
export const Route = createFileRoute("/api/v1/devises-affichage")({
  server: {
    handlers: {
      // Publique : équivalents d'affichage, aucune donnée de compte.
      GET: routePublique(async () => repondre(await lireDevisesAffichage())),
    },
  },
});
