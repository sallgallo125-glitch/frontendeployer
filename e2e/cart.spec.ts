import { expect, test } from "@playwright/test";

test("ajoute un produit au panier puis affiche le panier", async ({ page }) => {
  await page.goto("/shop");

  const postCartResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/api/v1/cart/") &&
      response.request().method() === "POST"
  );

  await page.getByRole("button", { name: /Ajouter au panier/i }).first().click();
  await postCartResponse;

  await page.goto("/cart");

  await expect(page.getByRole("heading", { name: /Mon panier/i })).toBeVisible();
  await expect(page.getByText(/article|articles/i)).toBeVisible();
});
