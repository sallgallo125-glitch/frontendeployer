/**
 * Configuration du BFF, lue depuis les variables d'environnement du serveur.
 * Jamais importée par le front : la clé du canal ne doit pas atteindre le bundle.
 */
import { z } from "zod";

import { erreurBff } from "../../common/errors/erreur-api";

const schemaConfig = z.object({
  ERP_API_URL: z.string().url().default("http://localhost:3000"),
  ERP_CLE_CANAL: z.string().min(32, "ERP_CLE_CANAL doit compter au moins 32 caractères"),
});

export interface ConfigServeur {
  erp: { urlBase: string; cleCanal: string };
}

export function lireEnvironnement(): Record<string, string | undefined> {
  const processus = (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process;
  return processus?.env ?? {};
}

let configEnCache: ConfigServeur | undefined;

/**
 * Lit et valide la configuration au premier appel, puis la garde en mémoire.
 * Une configuration incomplète est une panne du BFF (503), pas une erreur du client.
 */
export function configServeur(): ConfigServeur {
  if (configEnCache) return configEnCache;
  const resultat = schemaConfig.safeParse(lireEnvironnement());
  if (!resultat.success) {
    const problemes = resultat.error.issues.map(
      (probleme) => `${probleme.path.join(".")} : ${probleme.message}`,
    );
    throw erreurBff("BFF_NON_CONFIGURE", {
      message: `Configuration du BFF invalide — ${problemes.join(" ; ")}`,
    });
  }
  configEnCache = {
    erp: {
      urlBase: resultat.data.ERP_API_URL.replace(/\/$/, ""),
      cleCanal: resultat.data.ERP_CLE_CANAL,
    },
  };
  return configEnCache;
}
