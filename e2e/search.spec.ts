import { expect, test } from "@playwright/test";

test("recherche un produit puis affiche des résultats pertinents", async ({ page }) => {
  await page.goto("/search?q=macbook");

  await expect(page.getByRole("heading", { name: /Recherche/i })).toBeVisible();
  await expect(page.getByText(/Résultats pour "macbook"/i)).toBeVisible();
  await expect(page.getByRole("link", { name: /Apple MacBook Air 13/i }).first()).toBeVisible();
});
