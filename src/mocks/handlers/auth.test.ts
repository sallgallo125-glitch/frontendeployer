import { setupServer } from "msw/node";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { authHandlers } from "./auth";
import { customerHandlers } from "./customer";
import { deliveryHandlers } from "./delivery";
import { ordersHandlers } from "./orders";

vi.mock("../latency", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../latency")>()),
  networkLatency: async () => {},
}));

// Ces mocks déclarent des chemins relatifs, résolus par MSW contre `location` (absente sous Node).
vi.stubGlobal("location", new URL("http://localhost/"));

const server = setupServer(
  ...authHandlers,
  ...customerHandlers,
  ...deliveryHandlers,
  ...ordersHandlers,
);
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => {
  server.close();
  vi.unstubAllGlobals();
});

const api = (path: string, init: { method?: string; token?: string; body?: unknown } = {}) =>
  fetch(`http://localhost/api/v1${path}`, {
    method: init.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
    },
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
  });

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- réponses JSON lues librement dans les tests
const json = (res: Response) => res.json() as Promise<{ data?: any; error?: any }>;

const connecter = async (identifier: string, password: string) =>
  json(await api("/auth/login", { method: "POST", body: { identifier, password } }));

describe("mock comptes : même contrat que le BFF", () => {
  it("connexion par e-mail ou par téléphone, profil au format du contrat", async () => {
    const parEmail = await connecter("awa.diop@example.com", "demo1234");
    const parTelephone = await connecter("77 123 45 67", "demo1234");

    expect(parEmail.data.token).toBeTruthy();
    expect(parTelephone.data.user.id).toBe(parEmail.data.user.id);
    expect(parEmail.data.user).toMatchObject({
      firstName: "Awa",
      city: "Dakar",
      consents: { sms: false, email: false, whatsapp: false },
    });
  });

  it("refuse un mauvais mot de passe sans dire lequel des deux est faux", async () => {
    const { error } = await connecter("awa.diop@example.com", "faux");
    expect(error.message).toBe("Identifiant ou mot de passe incorrect.");
  });

  it("GET /auth/session : utilisateur avec jeton, null sans", async () => {
    const { data } = await connecter("awa.diop@example.com", "demo1234");
    expect(
      (await json(await api("/auth/session", { token: data.token }))).data.user.firstName,
    ).toBe("Awa");
    expect((await json(await api("/auth/session"))).data.user).toBeNull();
  });

  it("inscription : ville requise, 12 caractères minimum, numéro unique", async () => {
    const base = { firstName: "Soda", lastName: "Test", phone: "77 555 66 77", city: "" };
    const invalide = await json(
      await api("/auth/register", { method: "POST", body: { ...base, password: "court" } }),
    );
    expect(invalide.error.fields).toMatchObject({
      city: "Ville requise",
      password: "12 caractères minimum",
    });

    const valide = { ...base, city: "Thiès", password: "Un-Mot-De-Passe-2026" };
    expect((await api("/auth/register", { method: "POST", body: valide })).status).toBe(200);
    const doublon = await json(
      await api("/auth/register", {
        method: "POST",
        body: { ...valide, phone: "+221 77 555 66 77" },
      }),
    );
    expect(doublon.error.fields).toMatchObject({ phone: "Numéro déjà utilisé" });
  });

  it("profil : ville et consentements modifiables, e-mail retirable", async () => {
    const { data } = await connecter("77 555 66 77", "Un-Mot-De-Passe-2026");
    const profil = await json(
      await api("/customer/profile", {
        method: "PATCH",
        token: data.token,
        body: {
          city: "Rufisque",
          email: null,
          consents: { sms: true, email: false, whatsapp: true },
        },
      }),
    );
    expect(profil.data).toMatchObject({
      city: "Rufisque",
      email: null,
      consents: { sms: true, email: false, whatsapp: true },
    });
  });

  it("mot de passe : MOT_DE_PASSE_ACTUEL_INCORRECT comme l'ERP, puis changement réussi", async () => {
    const { data } = await connecter("77 555 66 77", "Un-Mot-De-Passe-2026");
    const refus = await api("/customer/password", {
      method: "PATCH",
      token: data.token,
      body: { currentPassword: "faux", newPassword: "Nouveau-Mot-2026!" },
    });
    expect(refus.status).toBe(422);
    expect((await json(refus)).error.code).toBe("MOT_DE_PASSE_ACTUEL_INCORRECT");

    const succes = await api("/customer/password", {
      method: "PATCH",
      token: data.token,
      body: { currentPassword: "Un-Mot-De-Passe-2026", newPassword: "Nouveau-Mot-2026!" },
    });
    expect(succes.status).toBe(200);
    expect((await connecter("77 555 66 77", "Nouveau-Mot-2026!")).data.token).toBeTruthy();
  });
});

describe("mock carnet d'adresses : même contrat que le BFF", () => {
  const adresse = { region: "DAKAR", city: "Dakar", district: "Médina", street: "Rue 11" };

  it("ajout, zone d'une autre région refusée, adresse par défaut unique, suppression", async () => {
    const { data } = await connecter("awa.diop@example.com", "demo1234");
    const token = data.token;

    const champs = await json(
      await api("/customer/addresses", { method: "POST", token, body: { region: "DAKAR" } }),
    );
    expect(champs.error.fields).toMatchObject({ city: "Ville requise", street: "Adresse requise" });

    const zoneAilleurs = await api("/customer/addresses", {
      method: "POST",
      token,
      body: { ...adresse, region: "THIES", deliveryZoneCode: "medina" },
    });
    expect(zoneAilleurs.status).toBe(404);
    expect((await json(zoneAilleurs)).error.code).toBe("ZONE_LIVRAISON_INTROUVABLE");

    const creee = await json(
      await api("/customer/addresses", {
        method: "POST",
        token,
        body: { ...adresse, deliveryZoneCode: "medina", isDefault: true },
      }),
    );
    expect(creee.data).toMatchObject({
      deliveryZone: { code: "medina", name: "Médina" },
      recipient: "Awa Diop",
      isDefault: true,
    });

    const liste = (await json(await api("/customer/addresses", { token }))).data;
    expect(liste.filter((a: { isDefault: boolean }) => a.isDefault)).toHaveLength(1);

    const sansZone = await json(
      await api(`/customer/addresses/${creee.data.id}`, {
        method: "PATCH",
        token,
        body: { deliveryZoneCode: null },
      }),
    );
    expect(sansZone.data.deliveryZone).toBeNull();

    expect(
      (await api(`/customer/addresses/${creee.data.id}`, { method: "DELETE", token })).status,
    ).toBe(200);
  });

  it("options de livraison : 14 régions, Dakar par défaut en tête", async () => {
    const { data } = await json(await api("/delivery/options"));
    expect(data.regions).toHaveLength(14);
    expect(data.regions[0]).toMatchObject({ code: "DAKAR", isDefault: true, hasZones: true });
  });
});

describe("mock commandes : même contrat que le BFF", () => {
  it("liste, filtre, détail, annulation et refus d'annuler une commande livrée", async () => {
    const { data } = await connecter("awa.diop@example.com", "demo1234");
    const token = data.token;

    const liste = (await json(await api("/orders", { token }))).data;
    expect(liste.length).toBeGreaterThan(0);
    expect(Object.keys(liste[0])).toEqual(
      expect.arrayContaining(["reference", "status", "paymentStatus", "totalXof", "cancellable"]),
    );
    const livrees = (await json(await api("/orders?status=LIVREE", { token }))).data;
    expect(livrees.every((c: { status: string }) => c.status === "LIVREE")).toBe(true);

    const annulable = liste.find((c: { cancellable: boolean }) => c.cancellable);
    const detail = (await json(await api(`/orders/${annulable.reference}`, { token }))).data;
    expect(detail.lines.length).toBeGreaterThan(0);

    const annulee = await json(
      await api(`/orders/${annulable.reference}/cancel`, { method: "POST", token, body: {} }),
    );
    expect(annulee.data).toMatchObject({ status: "ANNULEE", cancellable: false });

    const refus = await api(`/orders/${livrees[0].reference}/cancel`, {
      method: "POST",
      token,
      body: {},
    });
    expect(refus.status).toBe(409);
    expect((await json(refus)).error.code).toBe("ANNULATION_IMPOSSIBLE");
  });
});
