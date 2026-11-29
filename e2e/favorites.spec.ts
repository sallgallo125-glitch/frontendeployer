import { expect, test } from "@playwright/test";

test("ajoute un produit aux favoris puis le retrouve dans la page favoris", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("lo_cart_id", "playwright-favorites-session");
  });

  await page.goto("/products/macbook-air-m2-13-2023");

  const favoriteResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/api/v1/favorites") &&
      response.request().method() === "POST"
  );

  await page.getByRole("button", { name: /Ajouter aux favoris|Dans mes favoris/i }).click();
  await favoriteResponse;

  await page.goto("/favoris");

  await expect(page.getByRole("heading", { name: /Mes favoris/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Apple MacBook Air 13/ }).first()).toBeVisible();
});

test("supprime un favori et le retire de la liste", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("lo_cart_id", "playwright-favorites-remove-session");
  });

  await page.goto("/products/macbook-air-m2-13-2023");

  const favoriteButton = page.getByRole("button", { name: /Ajouter aux favoris|Dans mes favoris/i });
  await favoriteButton.click();
  await page.waitForResponse(
    (response) =>
      response.url().includes("/api/v1/favorites") &&
      response.request().method() === "POST"
  );

  await expect(favoriteButton).toHaveText(/Dans mes favoris/i);
  await favoriteButton.click();
  await page.waitForResponse(
    (response) =>
      response.url().includes("/api/v1/favorites") &&
      response.request().method() === "DELETE"
  );

  await expect(favoriteButton).toHaveText(/Ajouter aux favoris/i);

  await page.goto("/favoris");
  await expect(page.getByText(/Aucun favori pour le moment/i)).toBeVisible();
});

test("conserve un favori après reload et permet la navigation depuis la page favoris", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("lo_cart_id", "playwright-favorites-reload-session");
  });

  await page.goto("/products/macbook-air-m2-13-2023");
  const favoriteButton = page.getByRole("button", { name: /Ajouter aux favoris|Dans mes favoris/i });

  await favoriteButton.click();
  await page.waitForResponse(
    (response) =>
      response.url().includes("/api/v1/favorites") &&
      response.request().method() === "POST"
  );

  await page.reload();
  await expect(page.getByRole("button", { name: /Dans mes favoris/i })).toBeVisible();

  await page.goto("/favoris");
  const favoriteLink = page.getByRole("link", { name: /Apple MacBook Air 13/ }).first();
  await expect(favoriteLink).toBeVisible();
  await favoriteLink.click();

  await expect(page.getByRole("heading", { name: /Apple MacBook Air 13/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /Dans mes favoris/i })).toBeVisible();
});
