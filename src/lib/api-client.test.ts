import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ApiError,
  apiErrorFields,
  apiRequest,
  setAuthToken,
  setSessionActive,
  setUnauthorizedHandler,
} from "./api-client";

const erreur = (body: unknown) => new ApiError(400, "erreur", body);

describe("apiErrorFields : erreurs par champ des mocks et du BFF", () => {
  it("lit le format des mocks ({ fields })", () => {
    expect(apiErrorFields(erreur({ error: { fields: { email: "Format invalide" } } }))).toEqual({
      email: "Format invalide",
    });
  });

  it("lit details.champs du BFF (premier message de chaque champ)", () => {
    const body = {
      error: {
        code: "VALIDATION_INVALIDE",
        message: "Certains champs sont invalides.",
        details: {
          champs: { password: ["12 caractères minimum", "autre"], city: ["Ville requise"] },
        },
      },
    };
    expect(apiErrorFields(erreur(body))).toEqual({
      password: "12 caractères minimum",
      city: "Ville requise",
    });
  });

  it("place le message sous details.champ (ex. COMPTE_CLIENT_EXISTANT)", () => {
    const body = {
      error: {
        code: "COMPTE_CLIENT_EXISTANT",
        message: "Compte existant",
        details: { champ: "phone" },
      },
    };
    expect(apiErrorFields(erreur(body))).toEqual({ phone: "Compte existant" });
  });

  it("renvoie undefined sans erreur par champ", () => {
    expect(
      apiErrorFields(erreur({ error: { code: "X", message: "m", details: null } })),
    ).toBeUndefined();
  });
});

describe("401 : déconnexion seulement si la session est réellement perdue", () => {
  const surPerte = vi.fn();

  function repondre(statut: number, corps: unknown) {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(corps, { status: statut, headers: { "Content-Type": "application/json" } }),
      ),
    );
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    surPerte.mockReset();
    setAuthToken(null);
    setSessionActive(false);
    setUnauthorizedHandler(null);
  });

  it("session BFF + CLIENT_NON_AUTHENTIFIE → déconnexion", async () => {
    setUnauthorizedHandler(surPerte);
    setSessionActive(true);
    repondre(401, { success: false, error: { code: "CLIENT_NON_AUTHENTIFIE", message: "m" } });
    await expect(apiRequest("/v1/customer/profile")).rejects.toBeInstanceOf(ApiError);
    expect(surPerte).toHaveBeenCalledOnce();
  });

  it("session BFF + 401 d'un mock pas encore branché (sans jeton) → pas de déconnexion", async () => {
    setUnauthorizedHandler(surPerte);
    setSessionActive(true);
    repondre(401, { error: { code: "UNAUTHORIZED", message: "Session expirée ou absente." } });
    await expect(apiRequest("/v1/orders")).rejects.toBeInstanceOf(ApiError);
    expect(surPerte).not.toHaveBeenCalled();
  });

  it("mode mock : 401 alors que le jeton a été envoyé → déconnexion", async () => {
    setUnauthorizedHandler(surPerte);
    setAuthToken("jeton-mock");
    setSessionActive(true);
    repondre(401, { error: { code: "UNAUTHORIZED", message: "m" } });
    await expect(apiRequest("/v1/orders")).rejects.toBeInstanceOf(ApiError);
    expect(surPerte).toHaveBeenCalledOnce();
  });

  it("visiteur non connecté → jamais de déconnexion", async () => {
    setUnauthorizedHandler(surPerte);
    repondre(401, { success: false, error: { code: "CLIENT_NON_AUTHENTIFIE", message: "m" } });
    await expect(apiRequest("/v1/customer/profile")).rejects.toBeInstanceOf(ApiError);
    expect(surPerte).not.toHaveBeenCalled();
  });
});
