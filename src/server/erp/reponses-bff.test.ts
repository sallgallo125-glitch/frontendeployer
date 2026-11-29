import { afterEach, describe, expect, it, vi } from "vitest";
import { ErreurErp } from "./erp-catalogue";
import { repondreErreur } from "./reponses-bff";

describe("repondreErreur", () => {
  afterEach(() => vi.restoreAllMocks());

  it("relaie un 4xx métier de l'ERP avec son code et son message", async () => {
    const reponse = repondreErreur(new ErreurErp(404, "PRODUIT_INTROUVABLE", "Produit introuvable."));
    expect(reponse.status).toBe(404);
    expect(await reponse.json()).toEqual({ error: { code: "PRODUIT_INTROUVABLE", message: "Produit introuvable." } });
  });

  it.each([401, 403, 503])("cache un %i de l'ERP (clé refusée, panne) derrière un 502 sans détail interne", async (statut) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const reponse = repondreErreur(new ErreurErp(statut, "CLE_CANAL_INVALIDE", "Clé du canal invalide."));
    expect(reponse.status).toBe(502);
    expect(await reponse.json()).toEqual({
      error: { code: "ERP_INDISPONIBLE", message: "Le catalogue est momentanément indisponible." },
    });
  });
});
