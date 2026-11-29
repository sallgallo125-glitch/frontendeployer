import { HttpResponse, http, type RequestHandler } from "msw";

import type { AccountConsents, AddressRequest } from "@/types/account";
import type { RegionCode } from "@/types/delivery";

import { deliveryOptionsFixture } from "../fixtures/delivery-options";

import { accountProfile, currentUser, db, newId } from "../session-db";
import { fail, networkLatency, ok } from "../latency";

/** Zone de la région, `null` sans zone, `undefined` si elle n'existe pas dans cette région. */
function zoneDe(region: RegionCode, code: string | null | undefined) {
  if (!code) return null;
  const zone = deliveryOptionsFixture.zones.find((z) => z.code === code && z.region === region);
  return zone ? { code: zone.code, name: zone.name } : undefined;
}

function zoneIntrouvable(code: string | null | undefined, region: RegionCode) {
  return HttpResponse.json(
    {
      error: {
        code: "ZONE_LIVRAISON_INTROUVABLE",
        message: `Zone de livraison « ${code} » inconnue dans la région ${region}.`,
        fields: { deliveryZoneCode: "Zone inconnue dans cette région" },
      },
    },
    { status: 404 },
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Domaine customer : profil, adresses, avis, favoris, dossiers SAV. */
export const customerHandlers: RequestHandler[] = [
  http.get("/api/v1/customer/profile", async ({ request }) => {
    await networkLatency();
    const user = currentUser(request);
    if (!user) return fail("UNAUTHORIZED", "Session expirée ou absente.");
    return ok(accountProfile(user));
  }),

  /** Contrat comptes : le téléphone ne se modifie pas, l'e-mail peut être retiré (null). */
  http.patch("/api/v1/customer/profile", async ({ request }) => {
    await networkLatency();
    const user = currentUser(request);
    if (!user) return fail("UNAUTHORIZED", "Session expirée ou absente.");

    const body = (await request.json().catch(() => ({}))) as {
      firstName?: string;
      lastName?: string;
      email?: string | null;
      city?: string;
      consents?: AccountConsents;
    };
    const fields: Record<string, string> = {};
    if (body.firstName !== undefined && !body.firstName.trim())
      fields["firstName"] = "Prénom requis";
    if (body.lastName !== undefined && !body.lastName.trim()) fields["lastName"] = "Nom requis";
    if (body.email && !EMAIL_RE.test(body.email)) fields["email"] = "Format invalide";
    if (body.city !== undefined && !body.city.trim()) fields["city"] = "Ville requise";
    if (Object.keys(fields).length > 0)
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);

    const email = body.email?.trim().toLowerCase();
    if (email && db.users.some((u) => u.id !== user.id && u.email.toLowerCase() === email)) {
      return fail("CONFLICT", "Cet email est déjà utilisé.", { email: "Email déjà utilisé" });
    }

    if (body.firstName) user.firstName = body.firstName.trim();
    if (body.lastName) user.lastName = body.lastName.trim();
    if (body.email !== undefined) user.email = body.email?.trim() ?? "";
    if (body.city) user.city = body.city.trim();
    if (body.consents) user.consents = { ...body.consents };

    return ok(accountProfile(user));
  }),

  http.patch("/api/v1/customer/password", async ({ request }) => {
    await networkLatency();
    const user = currentUser(request);
    if (!user) return fail("UNAUTHORIZED", "Session expirée ou absente.");

    const body = (await request.json().catch(() => ({}))) as {
      currentPassword?: string;
      newPassword?: string;
    };
    if (!body.newPassword || body.newPassword.length < 12) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", {
        newPassword: "12 caractères minimum",
      });
    }
    if (body.currentPassword !== user.password) {
      // Même code que l'ERP, relayé tel quel par le BFF.
      return HttpResponse.json(
        {
          error: {
            code: "MOT_DE_PASSE_ACTUEL_INCORRECT",
            message: "Mot de passe actuel incorrect : le mot de passe n'a pas été changé.",
          },
        },
        { status: 422 },
      );
    }
    user.password = body.newPassword;
    return ok({ user: accountProfile(user) });
  }),

  /** Carnet d'adresses : même contrat que le BFF (10 adresses au plus, une par défaut). */
  http.get("/api/v1/customer/addresses", async ({ request }) => {
    await networkLatency();
    if (!currentUser(request)) return fail("UNAUTHORIZED", "Session expirée ou absente.");
    return ok(db.addresses);
  }),

  http.post("/api/v1/customer/addresses", async ({ request }) => {
    await networkLatency();
    const user = currentUser(request);
    if (!user) return fail("UNAUTHORIZED", "Session expirée ou absente.");
    const body = (await request.json().catch(() => ({}))) as AddressRequest;
    const fields: Record<string, string> = {};
    if (!body.city?.trim()) fields["city"] = "Ville requise";
    if (!body.district?.trim()) fields["district"] = "Commune ou quartier requis";
    if (!body.street?.trim()) fields["street"] = "Adresse requise";
    if (Object.keys(fields).length > 0)
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    if (db.addresses.length >= 10) {
      return HttpResponse.json(
        {
          error: {
            code: "LIMITE_ADRESSES_ATTEINTE",
            message: "Le carnet contient déjà 10 adresses : en supprimer une avant d'en ajouter.",
          },
        },
        { status: 422 },
      );
    }
    const region = body.region ?? "DAKAR";
    const zone = zoneDe(region, body.deliveryZoneCode);
    if (zone === undefined) return zoneIntrouvable(body.deliveryZoneCode, region);

    const isDefault = Boolean(body.isDefault) || db.addresses.length === 0;
    if (isDefault) db.addresses.forEach((a) => (a.isDefault = false));
    const address = {
      id: newId("addr"),
      label: body.label?.trim() || null,
      recipient: body.recipient?.trim() || `${user.firstName} ${user.lastName}`,
      phone: body.phone?.trim() || user.phone,
      region,
      deliveryZone: zone,
      city: body.city!.trim(),
      district: body.district!.trim(),
      street: body.street!.trim(),
      instructions: body.instructions?.trim() || null,
      isDefault,
    };
    db.addresses.push(address);
    return ok(address);
  }),

  http.patch("/api/v1/customer/addresses/:id", async ({ request, params }) => {
    await networkLatency();
    if (!currentUser(request)) return fail("UNAUTHORIZED", "Session expirée ou absente.");
    const address = db.addresses.find((a) => a.id === params["id"]);
    if (!address) return fail("NOT_FOUND", "Adresse introuvable.");

    const body = (await request.json().catch(() => ({}))) as AddressRequest;
    const region = body.region ?? address.region;
    if (body.deliveryZoneCode !== undefined || body.region !== undefined) {
      const zone = zoneDe(
        region,
        body.deliveryZoneCode !== undefined ? body.deliveryZoneCode : address.deliveryZone?.code,
      );
      if (zone === undefined) return zoneIntrouvable(body.deliveryZoneCode, region);
      address.deliveryZone = zone;
    }
    address.region = region;
    if (body.isDefault === true) db.addresses.forEach((a) => (a.isDefault = false));
    if (body.label !== undefined) address.label = body.label?.trim() || null;
    if (body.recipient !== undefined) address.recipient = body.recipient.trim();
    if (body.phone !== undefined) address.phone = body.phone.trim();
    if (body.city !== undefined) address.city = body.city.trim();
    if (body.district !== undefined) address.district = body.district.trim();
    if (body.street !== undefined) address.street = body.street.trim();
    if (body.instructions !== undefined) address.instructions = body.instructions?.trim() || null;
    if (body.isDefault === true) address.isDefault = true;
    return ok(address);
  }),

  http.delete("/api/v1/customer/addresses/:id", async ({ request, params }) => {
    await networkLatency();
    if (!currentUser(request)) return fail("UNAUTHORIZED", "Session expirée ou absente.");
    const index = db.addresses.findIndex((a) => a.id === params["id"]);
    if (index === -1) return fail("NOT_FOUND", "Adresse introuvable.");
    const [removed] = db.addresses.splice(index, 1);
    if (removed?.isDefault && db.addresses[0]) db.addresses[0].isDefault = true;
    return ok({ status: "DELETED" });
  }),

  /** EXTENSION au contrat : avis déposés par le client connecté. */
  http.get("/api/v1/customer/reviews", async ({ request }) => {
    await networkLatency();
    if (!currentUser(request)) return fail("UNAUTHORIZED", "Session expirée ou absente.");
    return ok(db.reviews);
  }),

  /** EXTENSION au contrat : dossiers SAV du client connecté. */
  http.get("/api/v1/customer/support-tickets", async ({ request }) => {
    await networkLatency();
    if (!currentUser(request)) return fail("UNAUTHORIZED", "Session expirée ou absente.");
    return ok(db.tickets);
  }),
];
