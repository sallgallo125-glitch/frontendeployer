import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { oublierReglagesErp } from "./erp-catalogue";
import {
  lireCategoriesErp,
  lireMarquesErp,
  viderCacheReferentiels,
} from "./referentiels-catalogue";

const ok = (data: unknown) =>
  new Response(JSON.stringify({ success: true, data }), { status: 200 });

describe("catégories et marques en cache court au BFF (V2.2)", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-10-14T10:00:00Z") });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("ERP_CLE_CANAL", "cle-de-test");
    vi.stubEnv("ERP_DUREE_CACHE_REFERENTIELS_MS", "");
    oublierReglagesErp();
    viderCacheReferentiels();
    fetchMock.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("garde les catégories 60 s, puis les relit", async () => {
    fetchMock.mockImplementation(async () => ok([{ slug: "informatique" }]));
    await lireCategoriesErp();
    await lireCategoriesErp();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.setSystemTime(new Date("2026-10-14T10:01:01Z"));
    await lireCategoriesErp();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("ERP injoignable : sert la dernière version connue des catégories", async () => {
    fetchMock.mockResolvedValueOnce(ok([{ slug: "informatique" }]));
    await lireCategoriesErp();

    vi.setSystemTime(new Date("2026-10-14T10:01:01Z"));
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    const lecture = lireCategoriesErp();
    await vi.advanceTimersByTimeAsync(300);

    await expect(lecture).resolves.toEqual([{ slug: "informatique" }]);
  });

  it("sans version connue, l'erreur remonte — aucune liste inventée", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    const lecture = lireMarquesErp().catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(300);

    expect(await lecture).toMatchObject({ statut: 503, code: "ERP_INDISPONIBLE" });
  });

  it("catégories et marques ont chacune leur cache", async () => {
    fetchMock.mockImplementation(async (url) =>
      ok(String(url).includes("/marques") ? [{ slug: "hp" }] : [{ slug: "informatique" }]),
    );
    expect(await lireCategoriesErp()).toEqual([{ slug: "informatique" }]);
    expect(await lireMarquesErp()).toEqual([{ slug: "hp" }]);
  });
});
