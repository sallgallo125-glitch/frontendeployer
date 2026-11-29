import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { certificationsFixture } from "../fixtures/certifications";
import { certificationHandlers, resetCertificationTokens } from "./certifications";

vi.mock("../latency", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../latency")>()),
  networkLatency: async () => {},
}));

/** Le fichier empaqueté n'existe pas hors navigateur : on le simule ici. */
const fichierEmpaquete = http.get("*/assets/*", () =>
  HttpResponse.arrayBuffer(new Uint8Array([137, 80, 78, 71]).buffer, {
    headers: { "Content-Type": "image/png" },
  }),
);

const server = setupServer(...certificationHandlers, fichierEmpaquete);
beforeAll(() => server.listen({ onUnhandledRequest: "bypass" }));
afterAll(() => server.close());
beforeEach(() => resetCertificationTokens());

const api = (path: string, init?: RequestInit) => fetch(`http://localhost/api/v1${path}`, init);

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- réponses JSON lues librement dans les tests
const json = (res: Response) => res.json() as Promise<{ data?: any; error?: any }>;

const demanderApercu = async (id: string) =>
  json(await api(`/certifications/${id}/preview`, { method: "POST" }));

describe("documents d'agrément : aucune adresse publique", () => {
  it("expose les métadonnées sans jamais donner le chemin du fichier", async () => {
    const { data } = await json(await api("/certifications"));
    expect(data).toHaveLength(certificationsFixture.length);
    expect(JSON.stringify(data)).not.toContain("/certification/");
    expect(Object.keys(data[0])).not.toContain("source");
    expect(data[0]).toMatchObject({ holder: "LO Multimédia SARL", status: "VALID" });
  });

  it("donne une adresse d'aperçu à usage unique, avec sa référence de filigrane", async () => {
    const { data } = await demanderApercu("cert-hp");
    expect(data.url).toMatch(/\/certifications\/cert-hp\/image\?token=/);
    expect(data.watermark).toContain("LO Multimédia");
    expect(data.watermark).toContain(data.reference);
    expect(data.validitySeconds).toBe(120);
  });

  it("refuse la même adresse une seconde fois", async () => {
    const { data } = await demanderApercu("cert-apple");
    const premiere = await api(data.url.replace("/api/v1", ""));
    expect(premiere.status).toBe(200);
    expect(premiere.headers.get("cache-control")).toContain("no-store");

    const rejeu = await api(data.url.replace("/api/v1", ""));
    expect(rejeu.status).toBe(403);
  });

  it("refuse un jeton inventé ou utilisé sur un autre document", async () => {
    expect((await api("/certifications/cert-hp/image?token=inventé")).status).toBe(403);
    const { data } = await demanderApercu("cert-hp");
    const jeton = data.url.split("token=")[1];
    expect((await api(`/certifications/cert-apple/image?token=${jeton}`)).status).toBe(403);
  });
});

describe("vérification publique d'un agrément", () => {
  it("confirme un numéro connu, avec son titulaire", async () => {
    const { data } = await json(
      await api("/certifications/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ number: " hp-amp-2026-0148 " }),
      }),
    );
    expect(data).toMatchObject({
      found: true,
      brand: "HP",
      holder: "LO Multimédia SARL",
      status: "VALID",
    });
  });

  it("répond clairement qu'un numéro inconnu n'est pas délivré à LO Multimédia", async () => {
    const { data } = await json(
      await api("/certifications/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ number: "FAUX-2026-9999" }),
      }),
    );
    expect(data.found).toBe(false);
    expect(data.message).toMatch(/n'est pas délivré/);
  });

  it("refuse une saisie trop courte", async () => {
    const reponse = await api("/certifications/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ number: "HP" }),
    });
    expect(reponse.status).toBe(400);
  });
});
