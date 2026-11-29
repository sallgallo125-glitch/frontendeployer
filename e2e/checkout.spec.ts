import { expect, test } from "@playwright/test";

test("valide le checkout complet jusqu’à la confirmation de commande", async ({ page }) => {
  await page.goto("/shop");

  const postCartResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/api/v1/cart/") &&
      response.request().method() === "POST"
  );

  await page.getByRole("button", { name: /Ajouter au panier/i }).first().click();
  await postCartResponse;

  await page.goto("/checkout");

  await expect(page.getByRole("heading", { name: /Finaliser ma commande/i })).toBeVisible();
  await page.getByRole("button", { name: /Continuer/i }).click();

  // Adressage par libellé plutôt que par position : le champ de recherche de
  // l'en-tête est aussi un input et décalait tout le formulaire.
  await page.getByLabel("Prénom *", { exact: true }).fill("Modou");
  await page.getByLabel("Nom *", { exact: true }).fill("Diop");
  await page.getByLabel("Téléphone *", { exact: true }).fill("771234567");
  await page.getByLabel("Adresse *", { exact: true }).fill("Rue 10, Médina");
  await page.getByLabel("Ville *", { exact: true }).fill("Dakar");
  await page.getByLabel("Zone de livraison *", { exact: true }).selectOption("dakar-centre");
  await page.getByRole("button", { name: /Continuer/i }).click();

  await page.getByRole("radio", { name: /Paiement à la livraison/i }).check();
  await page.getByRole("button", { name: /Confirmer la commande/i }).click();

  await expect(page.getByText(/Commande confirmée !/i)).toBeVisible();
  await expect(page.getByText(/Numéro de commande/i)).toBeVisible();
});
