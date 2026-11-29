import { expect, test } from "@playwright/test";

/**
 * Bord gauche du contenu de chaque bloc de page, en pixels écran.
 *
 * La marge est lue en pixels CSS : sur les grands écrans la page est mise à
 * l'échelle, il faut donc la convertir avant de l'ajouter à une position déjà
 * exprimée en pixels écran.
 */
async function bordsGauches(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const echelle = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    const compte: Record<number, number> = {};
    for (const bloc of document.querySelectorAll(".container, .container-lo")) {
      const boite = bloc.getBoundingClientRect();
      const marge = parseFloat(getComputedStyle(bloc).paddingLeft) * echelle;
      const bord = Math.round(boite.left + marge);
      compte[bord] = (compte[bord] ?? 0) + 1;
    }
    return compte;
  });
}

test.describe("alignement vertical des blocs de page", () => {
  // La gouttière vient d'une seule variable, --espace-page. Tant qu'aucune
  // valeur en dur ne revient, tous les blocs partagent le même bord.
  for (const largeur of [320, 360, 390, 480, 620, 768, 1024]) {
    test(`à ${largeur} px, tous les blocs démarrent au même endroit`, async ({ page }) => {
      await page.setViewportSize({ width: largeur, height: 800 });
      await page.goto("/");
      await page.waitForSelector("#prodsAccueil .prod");

      const bords = await bordsGauches(page);
      expect(Object.keys(bords)).toHaveLength(1);
    });
  }

  // Au-delà de 1080 px, les rails publicitaires occupent les côtés : la section
  // « Meilleures ventes » est alors en retrait par construction. Elle est le
  // seul écart toléré.
  for (const largeur of [1280, 1440, 1920]) {
    test(`à ${largeur} px, seule la section à rails est en retrait`, async ({ page }) => {
      await page.setViewportSize({ width: largeur, height: 900 });
      await page.goto("/");
      await page.waitForSelector("#prodsAccueil .prod");

      const bords = await bordsGauches(page);
      const groupes = Object.entries(bords).sort((a, b) => b[1] - a[1]);
      expect(groupes).toHaveLength(2);

      const [, nombreAlignes] = groupes[0];
      const [, nombreEnRetrait] = groupes[1];
      expect(nombreEnRetrait).toBe(1);
      expect(nombreAlignes).toBeGreaterThanOrEqual(15);
    });
  }
});
