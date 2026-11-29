import { expect, test } from "@playwright/test";

test("liste les marques et ouvre la page d'une marque", async ({ page }) => {
  await page.goto("/marques");

  await expect(page.getByRole("heading", { name: "Nos marques partenaires", level: 1 })).toBeVisible();

  const carteHp = page.getByRole("link", { name: /^HP/ }).first();
  await expect(carteHp).toBeVisible();
  await carteHp.click();

  await expect(page).toHaveURL(/\/marque\/hp$/);
  await expect(page.getByRole("heading", { name: "HP", level: 1 })).toBeVisible();
  await expect(page.getByText("Partenaire Gold")).toBeVisible();
  await expect(page.getByRole("link", { name: /HP Pavilion/ }).first()).toBeVisible();
});

test("propose de commander quand la marque n'a aucun produit en ligne", async ({ page }) => {
  await page.goto("/marque/tenda");

  await expect(page.getByRole("heading", { name: "Tenda", level: 1 })).toBeVisible();
  await expect(page.getByText(/Aucun produit Tenda n'est encore en ligne/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Demander sur WhatsApp/ })).toBeVisible();
});

test("affiche un message clair pour une marque inexistante", async ({ page }) => {
  await page.goto("/marque/marque-qui-nexiste-pas");

  await expect(page.getByRole("heading", { name: "Marque introuvable", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /Voir toutes nos marques/ })).toBeVisible();
});

test("redirige l'ancienne adresse /marques?brand=… vers la page de la marque", async ({ page }) => {
  await page.goto("/marques?brand=apple");

  await expect(page).toHaveURL(/\/marque\/apple$/);
  await expect(page.getByRole("heading", { name: "Apple", level: 1 })).toBeVisible();
});
