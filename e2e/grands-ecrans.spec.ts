import { expect, test } from "@playwright/test";

/**
 * Mesure l'échelle appliquée et la largeur maximale du conteneur.
 */
async function mesurer(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const conteneur = document.querySelector(".container, .container-lo");
    return {
      zoom: getComputedStyle(document.documentElement).zoom,
      largeurMax: conteneur ? getComputedStyle(conteneur).maxWidth : "(aucun conteneur)",
      debordement:
        document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
}

test.describe("mise à l'échelle sur grand écran", () => {
  // La taille actuelle convient sur mobile, tablette et ordinateur portable :
  // ces trois cas doivent rester rigoureusement intacts.
  for (const largeur of [390, 1366, 1440, 1536]) {
    test(`à ${largeur} px, aucune règle grand écran ne s'applique`, async ({ page }) => {
      await page.setViewportSize({ width: largeur, height: 900 });
      await page.goto("/shop");
      await page.waitForSelector(".prods .prod");

      const { zoom, largeurMax, debordement } = await mesurer(page);
      expect(zoom).toBe("1");
      expect(largeurMax).toBe("1320px");
      expect(debordement).toBeLessThanOrEqual(0);
    });
  }

  // Note : la bande 981-1249 px déborde horizontalement, indépendamment de ces
  // règles — l en-tête ne se replie qu en dessous de 980 px (header-lo.css).

  for (const [largeur, zoomAttendu, largeurAttendue] of [
    [1600, "1.06", "1460px"],
    [1920, "1.12", "1620px"],
    [2560, "1.2", "1860px"],
  ] as const) {
    test(`à ${largeur} px, la page s'élargit et grossit`, async ({ page }) => {
      await page.setViewportSize({ width: largeur, height: 900 });
      await page.goto("/shop");
      await page.waitForSelector(".prods .prod");

      const { zoom, largeurMax, debordement } = await mesurer(page);
      expect(zoom).toBe(zoomAttendu);
      expect(largeurMax).toBe(largeurAttendue);
      // Agrandir ne doit jamais provoquer de défilement horizontal.
      expect(debordement).toBeLessThanOrEqual(0);
    });
  }
});
