import { describe, expect, it, vi } from "vitest";

import type { ClientErp, ReponseErp } from "./client-erp";
import { creerCacheConfiguration, type ConfigurationErp } from "./configuration-erp";
import { ErreurApi } from "../../common/errors/erreur-api";

function configuration(version: string): ConfigurationErp {
  return { versionContrat: version } as ConfigurationErp;
}

function reponse(data: ConfigurationErp): ReponseErp<ConfigurationErp> {
  return {
    statut: 200,
    data,
    meta: null,
    requestId: "r",
    versionContrat: data.versionContrat,
    rejeuIdempotent: false,
  };
}

function clientFactice(...resultats: (ConfigurationErp | Error)[]) {
  const appeler = vi.fn(async () => {
    const suivant = resultats.shift();
    if (!suivant) throw new Error("appel inattendu");
    if (suivant instanceof Error) throw suivant;
    return reponse(suivant);
  });
  return { client: { appeler } as unknown as ClientErp, appeler };
}

describe("cache de /configuration", () => {
  it("relit l'ERP seulement après la durée de vie (5 min par défaut)", async () => {
    let maintenant = 0;
    const { client, appeler } = clientFactice(configuration("1.3.0"), configuration("1.4.0"));
    const cache = creerCacheConfiguration(client, { maintenant: () => maintenant });

    expect((await cache.lire()).versionContrat).toBe("1.3.0");
    maintenant = 5 * 60_000 - 1;
    expect((await cache.lire()).versionContrat).toBe("1.3.0");
    maintenant = 5 * 60_000;
    expect((await cache.lire()).versionContrat).toBe("1.4.0");
    expect(appeler).toHaveBeenCalledTimes(2);
    expect(appeler).toHaveBeenCalledWith({ chemin: "/configuration" });
  });

  it("partage un seul appel entre des lectures simultanées", async () => {
    const { client, appeler } = clientFactice(configuration("1.3.0"));
    const cache = creerCacheConfiguration(client);
    const lues = await Promise.all([cache.lire(), cache.lire(), cache.lire()]);
    expect(lues.map((c) => c.versionContrat)).toEqual(["1.3.0", "1.3.0", "1.3.0"]);
    expect(appeler).toHaveBeenCalledTimes(1);
  });

  it("garde la dernière valeur connue si le rafraîchissement échoue", async () => {
    let maintenant = 0;
    const { client } = clientFactice(
      configuration("1.3.0"),
      new ErreurApi(503, "ERP_INDISPONIBLE", "ERP injoignable"),
    );
    const cache = creerCacheConfiguration(client, { maintenant: () => maintenant });
    await cache.lire();
    maintenant = 10 * 60_000;
    expect((await cache.lire()).versionContrat).toBe("1.3.0");
  });

  it("propage l'erreur s'il n'a encore jamais rien lu", async () => {
    const { client } = clientFactice(new ErreurApi(503, "ERP_INDISPONIBLE", "ERP injoignable"));
    await expect(creerCacheConfiguration(client).lire()).rejects.toMatchObject({
      code: "ERP_INDISPONIBLE",
    });
  });
});
