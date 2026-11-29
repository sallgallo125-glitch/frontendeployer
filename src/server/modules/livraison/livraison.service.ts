/**
 * Options de livraison (modes, 14 régions, zones, boutiques de retrait).
 * Pas de cache côté BFF : elles portent des frais, relus à l'ERP à chaque fois.
 */
import type { DeliveryOptions } from "@/types/delivery";

import { clientErp, type ClientErp } from "../../core/erp/client-erp";
import { convertirOptionsLivraison, type OptionsLivraisonErp } from "./convertir-livraison";

export function creerServiceLivraison(dependances: { client: ClientErp }) {
  return {
    async lireOptions(requestId: string): Promise<DeliveryOptions> {
      const reponse = await dependances.client.appeler<OptionsLivraisonErp>({
        chemin: "/livraison/options",
        requestId,
      });
      return convertirOptionsLivraison(reponse.data);
    },
  };
}

export type ServiceLivraison = ReturnType<typeof creerServiceLivraison>;

let serviceParDefaut: ServiceLivraison | undefined;

export function serviceLivraison(): ServiceLivraison {
  serviceParDefaut ??= creerServiceLivraison({ client: clientErp() });
  return serviceParDefaut;
}
