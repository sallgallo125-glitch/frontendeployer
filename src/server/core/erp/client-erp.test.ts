import { describe, expect, it, vi } from "vitest";

import { creerClientErp, DELAIS_ERP } from "./client-erp";
import { ErreurApi } from "../../common/errors/erreur-api";

const URL_BASE = "http://erp.test";
const CLE = "cle-de-test-de-trente-deux-caracteres";

function reponseJson(statut: number, corps: unknown, entetes: Record<string, string> = {}) {
  return new Response(JSON.stringify(corps), {
    status: statut,
    headers: { "Content-Type": "application/json", ...entetes },
  });
}

function clientAvec(fetchFactice: typeof fetch) {
  return creerClientErp({
    urlBase: URL_BASE,
    cleCanal: CLE,
    fetch: fetchFactice,
    genererId: () => "id-genere",
  });
}

async function erreurDe(promesse: Promise<unknown>): Promise<ErreurApi> {
  try {
    await promesse;
  } catch (erreur) {
    if (erreur instanceof ErreurApi) return erreur;
    throw erreur;
  }
  throw new Error("L'appel aurait dû échouer");
}

describe("client ERP — requête", () => {
  it("envoie la clé de canal, un X-Request-Id et vise /api/v1/ecommerce", async () => {
    const fetchFactice = vi.fn<typeof fetch>(async () =>
      reponseJson(200, { success: true, data: {}, meta: null }),
    );
    await clientAvec(fetchFactice).appeler({ chemin: "/configuration" });

    const [url, init] = fetchFactice.mock.calls[0]!;
    expect(url).toBe(`${URL_BASE}/api/v1/ecommerce/configuration`);
    const entetes = new Headers(init?.headers);
    expect(entetes.get("X-Cle-Canal")).toBe(CLE);
    expect(entetes.get("X-Request-Id")).toBe("id-genere");
    expect(entetes.get("Authorization")).toBeNull();
    expect(init?.method).toBe("GET");
  });

  it("transmet le X-Request-Id fourni, le jeton client, l'Idempotency-Key et le corps JSON", async () => {
    const fetchFactice = vi.fn<typeof fetch>(async () =>
      reponseJson(201, { success: true, data: {}, meta: null }),
    );
    await clientAvec(fetchFactice).appeler({
      methode: "POST",
      chemin: "/commandes",
      corps: { totalAttendu: 1000 },
      jetonClient: "jeton-awa",
      idempotencyKey: "cle-idem",
      requestId: "req-du-front",
    });

    const [, init] = fetchFactice.mock.calls[0]!;
    const entetes = new Headers(init?.headers);
    expect(entetes.get("Authorization")).toBe("Bearer jeton-awa");
    expect(entetes.get("Idempotency-Key")).toBe("cle-idem");
    expect(entetes.get("X-Request-Id")).toBe("req-du-front");
    expect(entetes.get("Content-Type")).toBe("application/json");
    expect(init?.body).toBe(JSON.stringify({ totalAttendu: 1000 }));
  });

  it("construit la query en ignorant les valeurs absentes ou vides", async () => {
    const fetchFactice = vi.fn<typeof fetch>(async () =>
      reponseJson(200, { success: true, data: [], meta: null }),
    );
    await clientAvec(fetchFactice).appeler({
      chemin: "/commandes",
      query: { page: 2, limit: 20, statut: undefined, tri: "" },
    });
    expect(fetchFactice.mock.calls[0]![0]).toBe(
      `${URL_BASE}/api/v1/ecommerce/commandes?page=2&limit=20`,
    );
  });
});

describe("client ERP — réponse", () => {
  it("déballe l'enveloppe et expose les en-têtes utiles", async () => {
    const meta = { page: 1, limit: 20, total: 1, totalPages: 1 };
    const fetchFactice = vi.fn<typeof fetch>(async () =>
      reponseJson(
        201,
        { success: true, data: { reference: "DEV-LMP-2026-000001" }, meta, champInconnu: 1 },
        { "X-Request-Id": "req-erp", "X-Version-Contrat": "1.3.0", "Idempotent-Replayed": "true" },
      ),
    );
    const reponse = await clientAvec(fetchFactice).appeler<{ reference: string }>({
      chemin: "/commandes",
    });

    expect(reponse).toEqual({
      statut: 201,
      data: { reference: "DEV-LMP-2026-000001" },
      meta,
      requestId: "req-erp",
      versionContrat: "1.3.0",
      rejeuIdempotent: true,
    });
  });

  it("lève une ErreurApi portant code, message, details et statut", async () => {
    const fetchFactice = vi.fn<typeof fetch>(async () =>
      reponseJson(
        409,
        {
          success: false,
          error: {
            code: "TOTAL_MODIFIE",
            message: "Le total a changé",
            details: { totalActuel: 1200 },
          },
        },
        { "X-Request-Id": "req-erp" },
      ),
    );
    const erreur = await erreurDe(clientAvec(fetchFactice).appeler({ chemin: "/commandes" }));

    expect(erreur.statut).toBe(409);
    expect(erreur.code).toBe("TOTAL_MODIFIE");
    expect(erreur.message).toBe("Le total a changé");
    expect(erreur.details).toEqual({ totalActuel: 1200 });
    expect(erreur.requestId).toBe("req-erp");
  });

  it("traduit une réponse non JSON en ERP_REPONSE_INVALIDE", async () => {
    const fetchFactice = vi.fn<typeof fetch>(
      async () => new Response("<html>502</html>", { status: 502 }),
    );
    const erreur = await erreurDe(clientAvec(fetchFactice).appeler({ chemin: "/configuration" }));
    expect(erreur.code).toBe("ERP_REPONSE_INVALIDE");
    expect(erreur.statut).toBe(502);
  });

  it("traduit un ERP injoignable en ERP_INDISPONIBLE, sans nouvel essai", async () => {
    const fetchFactice = vi.fn<typeof fetch>(async () => {
      throw new TypeError("fetch failed");
    });
    const erreur = await erreurDe(clientAvec(fetchFactice).appeler({ chemin: "/configuration" }));
    expect(erreur.code).toBe("ERP_INDISPONIBLE");
    expect(erreur.statut).toBe(503);
    expect(fetchFactice).toHaveBeenCalledTimes(1);
  });

  it("abandonne après le délai et lève ERP_DELAI_DEPASSE", async () => {
    const fetchFactice = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise((_resoudre, rejeter) => {
          init?.signal?.addEventListener("abort", () => rejeter(init.signal?.reason));
        }),
    );
    const erreur = await erreurDe(
      clientAvec(fetchFactice).appeler({ chemin: "/configuration", delaiMs: 10 }),
    );
    expect(erreur.code).toBe("ERP_DELAI_DEPASSE");
    expect(erreur.statut).toBe(504);
  });

  it("applique 5 s en lecture par défaut et 15 s pour la création de commande", () => {
    expect(DELAIS_ERP.lecture).toBe(5_000);
    expect(DELAIS_ERP.creationCommande).toBe(15_000);
  });
});
