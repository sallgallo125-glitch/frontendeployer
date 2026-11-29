import { describe, expect, it } from "vitest";

import { certificationApi } from "./api";
import { CERTIFICATION_DOCUMENTS } from "./documents";

/**
 * Hors développement, les mocks ne tournent pas et l'API des agréments n'existe
 * pas encore : ces tests vérifient que la section reste alimentée par le repli
 * local, sans jamais exposer l'adresse d'un fichier.
 */
describe("repli local quand l'API des agréments est absente", () => {
  it("liste les agréments sans le chemin du fichier", async () => {
    const liste = await certificationApi.list();
    expect(liste).toHaveLength(CERTIFICATION_DOCUMENTS.length);
    expect(liste[0]).toMatchObject({ brand: "HP", holder: "LO Multimédia SARL" });
    expect(Object.keys(liste[0] ?? {})).not.toContain("asset");
  });

  it("fournit un aperçu filigrané du document demandé", async () => {
    const apercu = await certificationApi.requestPreview("cert-apple");
    expect(apercu.watermark).toContain("LO Multimédia");
    expect(apercu.url).toBeTruthy();
    expect(apercu.landscape).toBe(false);
  });

  it("vérifie un numéro connu et en rejette un inconnu", async () => {
    const connu = await certificationApi.verify("hp-amp-2026-0148");
    expect(connu).toMatchObject({ found: true, brand: "HP", status: "VALID" });

    const inconnu = await certificationApi.verify("FAUX-0000");
    expect(inconnu.found).toBe(false);
    expect(inconnu.message).toMatch(/n'est pas délivré/);
  });
});
