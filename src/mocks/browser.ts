import { bypass, http, passthrough } from "msw";
import { setupWorker } from "msw/browser";
import { commandesViaErp, comptesViaErp, panierViaErp } from "@/lib/sources";
import { catalogHandlers } from "./handlers/catalog";
import { certificationHandlers } from "./handlers/certifications";
import { searchHandlers } from "./handlers/search";
import { cartHandlers } from "./handlers/cart";
import { checkoutHandlers } from "./handlers/checkout";
import { favoritesHandlers } from "./handlers/favorites";
import { deliveryHandlers } from "./handlers/delivery";
import { authHandlers } from "./handlers/auth";
import { customerHandlers } from "./handlers/customer";
import { contentHandlers } from "./handlers/content";
import { loyaltyHandlers } from "./handlers/loyalty";
import { ordersHandlers } from "./handlers/orders";
import { giftCardHandlers } from "./handlers/giftcard";
import { marketingHandlers } from "./handlers/marketing";
import { b2bHandlers } from "./handlers/b2b";
import { adminHandlers } from "./handlers/admin";
import { adminOpsHandlers } from "./handlers/admin-ops";
import { resellerHandlers } from "./handlers/reseller";
import { loPlusAdminHandlers } from "./handlers/lo-plus-admin";

/**
 * VITE_CATALOGUE_SOURCE=erp : le catalogue public (catégories, marques, produits)
 * part vers le BFF (src/routes/api.v1.*.ts) qui interroge l'ERP. Ces routes sont
 * laissées passer explicitement, sinon le mock revendeur ("*\/v1/products") les capterait.
 */
const catalogueViaErp = import.meta.env["VITE_CATALOGUE_SOURCE"] === "erp";

/**
 * Interroge le BFF ; si l'ERP est injoignable (502/503/504 ERP_INDISPONIBLE ou réseau),
 * ne répond rien pour que MSW passe au gestionnaire fictif suivant (mode simple).
 */
async function erpSinonMock({ request }: { request: Request }) {
  try {
    const reponse = await fetch(bypass(request));
    if (![502, 503, 504].includes(reponse.status)) return reponse;
    const corps = (await reponse.clone().json().catch(() => null)) as {
      error?: { code?: string };
    } | null;
    if (corps?.error?.code && corps.error.code !== "ERP_INDISPONIBLE") return reponse;
  } catch {
    // BFF injoignable : on retombe sur les mocks.
  }
  return undefined;
}

const catalogueHandlers = catalogueViaErp
  ? [
      ...[
        "/api/v1/categories",
        "/api/v1/brands",
        "/api/v1/brands/:slug",
        "/api/v1/products",
        "/api/v1/products/:slug",
        "/api/v1/search",
        "/api/v1/search/suggestions",
      ].map((chemin) => http.get(chemin, erpSinonMock)),
      http.post("/api/v1/products/availability", erpSinonMock),
      // ERP absent : produits fictifs.
      ...catalogHandlers,
    ]
  : catalogHandlers;

/**
 * VITE_COMPTES_SOURCE=erp : connexion, inscription, session, profil, mot de passe,
 * carnet d'adresses et options de livraison partent vers le BFF
 * (src/routes/api.v1.auth.*, api.v1.customer.*, api.v1.delivery.options).
 * Placés en tête : le premier gestionnaire qui correspond l'emporte.
 */
const comptesErpPassthrough = comptesViaErp
  ? [
      ...["/api/v1/auth/login", "/api/v1/auth/register", "/api/v1/auth/logout"].map((chemin) =>
        http.post(chemin, () => passthrough()),
      ),
      http.get("/api/v1/auth/session", () => passthrough()),
      http.get("/api/v1/customer/profile", () => passthrough()),
      http.patch("/api/v1/customer/profile", () => passthrough()),
      http.patch("/api/v1/customer/password", () => passthrough()),
      // Carnet d'adresses et options de livraison (régions, zones) de l'ERP.
      http.get("/api/v1/customer/addresses", () => passthrough()),
      http.post("/api/v1/customer/addresses", () => passthrough()),
      http.patch("/api/v1/customer/addresses/:addressId", () => passthrough()),
      http.delete("/api/v1/customer/addresses/:addressId", () => passthrough()),
      http.get("/api/v1/delivery/options", () => passthrough()),
    ]
  : [];

/** Panier du BFF dès que le catalogue vient de l'ERP (voir src/lib/sources.ts). */
const panierErpPassthrough = panierViaErp
  ? [
      // ERP absent : le panier fictif (cartHandlers) prend le relais.
      http.get("/api/v1/cart", erpSinonMock),
      http.post("/api/v1/cart/items", erpSinonMock),
      http.patch("/api/v1/cart/items/:itemId", erpSinonMock),
      http.delete("/api/v1/cart/items/:itemId", erpSinonMock),
    ]
  : [];

/** Tunnel de commande et suivi du BFF dès que compte et panier viennent de l'ERP. */
const commandesErpPassthrough = commandesViaErp
  ? [
      http.post("/api/v1/checkout/summary", () => passthrough()),
      http.get("/api/v1/orders", () => passthrough()),
      http.post("/api/v1/orders", () => passthrough()),
      http.get("/api/v1/orders/:reference", () => passthrough()),
      http.post("/api/v1/orders/:reference/cancel", () => passthrough()),
      http.post("/api/v1/orders/:reference/payment-session", () => passthrough()),
      http.get("/api/v1/payments/methods", () => passthrough()),
      http.get("/api/v1/payments/demo/:sessionId", () => passthrough()),
      http.post("/api/v1/payments/demo/:sessionId", () => passthrough()),
    ]
  : [];

export const worker = setupWorker(
  ...comptesErpPassthrough,
  ...panierErpPassthrough,
  ...commandesErpPassthrough,
  ...catalogueHandlers,
  ...certificationHandlers,
  ...searchHandlers,
  ...cartHandlers,
  ...favoritesHandlers,
  ...deliveryHandlers,
  ...checkoutHandlers,
  ...authHandlers,
  ...customerHandlers,
  ...contentHandlers,
  ...loyaltyHandlers,
  ...ordersHandlers,
  ...giftCardHandlers,
  ...marketingHandlers,
  ...b2bHandlers,
  ...adminHandlers,
  ...adminOpsHandlers,
  ...resellerHandlers,
  ...loPlusAdminHandlers,
);
