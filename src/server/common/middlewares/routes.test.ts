import { describe, expect, it } from "vitest";

import { ErreurApi } from "../errors/erreur-api";
import { repondreSucces } from "../http/reponses";
import { routeClient, routePublique } from "./routes";

const URL_API = "http://site.test/api/v1/essai";

function requete(init: RequestInit & { entetes?: Record<string, string> } = {}) {
  return new Request(URL_API, {
    ...init,
    headers: { Host: "site.test", ...init.entetes },
  });
}

describe("routePublique / routeClient", () => {
  it("renvoie l'enveloppe de succès et le X-Request-Id reçu", async () => {
    const route = routePublique(async () => repondreSucces({ ok: true }));
    const reponse = await route({
      request: requete({ entetes: { "X-Request-Id": "req-du-front-1" } }),
    });
    expect(reponse.status).toBe(200);
    expect(reponse.headers.get("X-Request-Id")).toBe("req-du-front-1");
    expect(await reponse.json()).toEqual({ success: true, data: { ok: true }, meta: null });
  });

  it("routeClient refuse une requête sans cookie de session", async () => {
    const route = routeClient(async () => repondreSucces({}));
    const reponse = await route({ request: requete() });
    expect(reponse.status).toBe(401);
    expect((await reponse.json()).error.code).toBe("CLIENT_NON_AUTHENTIFIE");
  });

  it("routeClient transmet l'identifiant de session lu dans le cookie", async () => {
    const route = routeClient(async ({ idSession }) => repondreSucces({ idSession }));
    const reponse = await route({
      request: requete({ entetes: { Cookie: "autre=1; lo_session=abc123" } }),
    });
    expect((await reponse.json()).data).toEqual({ idSession: "abc123" });
  });

  it("relaie une erreur métier de l'ERP telle quelle", async () => {
    const route = routePublique(async () => {
      throw new ErreurApi(409, "TOTAL_MODIFIE", "Le total a changé", { totalActuel: 1200 });
    });
    const reponse = await route({ request: requete() });
    expect(reponse.status).toBe(409);
    expect(await reponse.json()).toEqual({
      success: false,
      error: {
        code: "TOTAL_MODIFIE",
        message: "Le total a changé",
        details: { totalActuel: 1200 },
      },
    });
  });

  it("masque une erreur inattendue en 500 ERREUR_INTERNE", async () => {
    const route = routePublique(async () => {
      throw new Error("détail technique");
    });
    const reponse = await route({ request: requete() });
    const corps = await reponse.json();
    expect(reponse.status).toBe(500);
    expect(corps.error.code).toBe("ERREUR_INTERNE");
    expect(JSON.stringify(corps)).not.toContain("détail technique");
  });

  it("présente un refus du canal ERP comme une panne du BFF, pas comme un 401", async () => {
    const route = routePublique(async () => {
      throw new ErreurApi(401, "CANAL_NON_AUTHENTIFIE", "Clé invalide");
    });
    const reponse = await route({ request: requete() });
    expect(reponse.status).toBe(503);
    expect((await reponse.json()).error.code).toBe("BFF_NON_CONFIGURE");
  });

  it("efface le cookie quand la session est perdue", async () => {
    const route = routeClient(async () => {
      throw new ErreurApi(401, "SESSION_INVALIDE", "Session expirée");
    });
    const reponse = await route({ request: requete({ entetes: { Cookie: "lo_session=abc" } }) });
    expect(reponse.headers.get("Set-Cookie")).toContain("lo_session=;");
    expect(reponse.headers.get("Set-Cookie")).toContain("Max-Age=0");
  });

  it.each([
    [{ "Sec-Fetch-Site": "cross-site" }, 403],
    [{ "Sec-Fetch-Site": "same-site" }, 403],
    [{ Origin: "https://pirate.test" }, 403],
    [{ "Sec-Fetch-Site": "same-origin" }, 200],
    [{ Origin: "http://site.test" }, 200],
    [{}, 200],
  ])("écriture avec %o → %i", async (entetes, statut) => {
    const route = routePublique(async () => repondreSucces({}));
    const reponse = await route({ request: requete({ method: "POST", entetes }) });
    expect(reponse.status).toBe(statut);
  });

  it("laisse passer les lectures quelle que soit l'origine", async () => {
    const route = routePublique(async () => repondreSucces({}));
    const reponse = await route({
      request: requete({ entetes: { "Sec-Fetch-Site": "cross-site" } }),
    });
    expect(reponse.status).toBe(200);
  });
});
