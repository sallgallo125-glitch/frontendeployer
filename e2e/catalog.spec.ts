import { expect, test } from "@playwright/test";

test("catalogue ouvre une fiche produit", async ({ page }) => {
  await page.goto("/shop");
  await expect(page.getByRole("heading", { level: 1, name: "Boutique" })).toBeVisible();
  await page.locator(".br-details").first().click();
  await expect(page.locator("main#fiche-produit h1")).toBeVisible();
  await expect(page.getByRole("button", { name: /Ajouter au panier/ }).first()).toBeVisible();
});

test("catalogue reste contenu sur mobile", async ({ page }) => {
  await page.goto("/shop");
  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width);
});
