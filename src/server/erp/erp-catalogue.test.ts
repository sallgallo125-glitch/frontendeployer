import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  appelerCatalogueErp,
  ErreurErp,
  lireDelaiLectureMs,
  oublierReglagesErp,
} from "./erp-catalogue";

const ok = (data: unknown) =>
  new Response(JSON.stringify({ success: true, data }), { status: 200 });
const erreur = (statut: number, code: string, requestId?: string) =>
  new Response(JSON.stringify({ success: false, error: { code, message: code, requestId } }), {
    status: statut,
  });

/** `fetch` qui ne répond qu'après `ms` (ou jamais), et s'arrête si la requête est annulée. */
const lent = (ms: number, reponse: () => Response) => (_: unknown, init?: RequestInit) =>
  new Promise<Response>((resolve, reject) => {
    const minuterie = setTimeout(() => resolve(reponse()), ms);
    init?.signal?.addEventListener("abort", () => {
      clearTimeout(minuterie);
      reject(new DOMException("annulé", "AbortError"));
    });
  });

describe("appelerCanalErp — ERP lent ou injoignable (V2)", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("ERP_CLE_CANAL", "cle-de-test");
    vi.stubEnv("ERP_DELAI_LECTURE_MS", "");
    oublierReglagesErp();
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("transmet un X-Request-Id, identique pour l'essai et le réessai (V2.3)", async () => {
    fetchMock.mockResolvedValueOnce(erreur(502, "ERREUR")).mockResolvedValueOnce(ok([]));
    const appel = appelerCatalogueErp("/categories");
    await vi.advanceTimersByTimeAsync(300);
    await appel;

    const ids = fetchMock.mock.calls.map(([, init]) =>
      new Headers(init?.headers).get("X-Request-Id"),
    );
    expect(ids[0]).toMatch(/^[A-Za-z0-9._:-]{8,64}$/);
    expect(ids[1]).toBe(ids[0]);
  });

  it("une lecture de plus de 5 s est rejouée une fois, puis échoue proprement (503 ERP_INDISPONIBLE)", async () => {
    fetchMock.mockImplementation(lent(6_000, () => ok([])));
    const appel = appelerCatalogueErp("/produits").catch((e: unknown) => e);
    // 5 s, attente de 300 ms, puis 5 s.
    await vi.advanceTimersByTimeAsync(10_300);

    const resultat = await appel;
    expect(resultat).toBeInstanceOf(ErreurErp);
    expect(resultat).toMatchObject({ statut: 503, code: "ERP_INDISPONIBLE" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("une lecture lente puis rapide réussit au réessai", async () => {
    fetchMock
      .mockImplementationOnce(lent(6_000, () => ok(["lent"])))
      .mockResolvedValueOnce(ok(["rapide"]));
    const appel = appelerCatalogueErp<string[]>("/produits");
    await vi.advanceTimersByTimeAsync(5_300);

    await expect(appel).resolves.toMatchObject({ data: ["rapide"] });
  });

  it("un 404 PRODUIT_INTROUVABLE n'est jamais rejoué", async () => {
    fetchMock.mockImplementation(async () => erreur(404, "PRODUIT_INTROUVABLE"));

    await expect(appelerCatalogueErp("/produits/inconnu")).rejects.toMatchObject({
      statut: 404,
      code: "PRODUIT_INTROUVABLE",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("un 5xx est rejoué une fois et garde le requestId renvoyé par l'ERP", async () => {
    fetchMock.mockImplementation(async () => erreur(500, "ERREUR_INTERNE", "erp-req-42"));
    const appel = appelerCatalogueErp("/marques").catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(300);

    expect(await appel).toMatchObject({ statut: 500, requestId: "erp-req-42" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("ERP injoignable (erreur réseau) : rejoué une fois puis 503", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    const appel = appelerCatalogueErp("/categories").catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(300);

    expect(await appel).toMatchObject({ statut: 503, code: "ERP_INDISPONIBLE" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("lit le délai réglé, et refuse une valeur illisible en nommant la variable", () => {
    vi.stubEnv("ERP_DELAI_LECTURE_MS", "2000");
    oublierReglagesErp();
    expect(lireDelaiLectureMs()).toBe(2_000);

    vi.stubEnv("ERP_DELAI_LECTURE_MS", "5s");
    oublierReglagesErp();
    expect(() => lireDelaiLectureMs()).toThrow("ERP_DELAI_LECTURE_MS");
  });

  it.todo(
    "503 CATALOGUE_INDISPONIBLE → message « réessayez » — attend le code côté ERP (R2.4, Fadel)",
  );
});
