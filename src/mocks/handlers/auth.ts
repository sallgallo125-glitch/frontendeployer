import { http, type RequestHandler } from "msw";

import { accountProfile, createSession, currentUser, db, newId, readToken } from "../session-db";
import { fail, networkLatency, ok } from "../latency";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface LoginBody {
  /** Téléphone ou e-mail, comme dans le contrat comptes. */
  identifier?: string;
  password?: string;
}

interface RegisterBody {
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  city?: string;
  password?: string;
}

/** Comparaison de numéros indépendante des espaces et de l'indicatif +221. */
function chiffres(telephone: string) {
  return telephone.replace(/\D/g, "").replace(/^221/, "");
}

function trouverParIdentifiant(identifiant: string) {
  const valeur = identifiant.trim().toLowerCase();
  return db.users.find((u) =>
    valeur.includes("@")
      ? u.email.toLowerCase() === valeur
      : chiffres(u.phone) === chiffres(valeur),
  );
}

/**
 * Domaine auth. La validation métier vit ici, jamais dans le composant React :
 * un service NestJS ferait exactement les mêmes vérifications.
 */
export const authHandlers: RequestHandler[] = [
  http.post("/api/v1/auth/login", async ({ request }) => {
    await networkLatency();
    const body = (await request.json().catch(() => ({}))) as LoginBody;

    const fields: Record<string, string> = {};
    if (!body.identifier?.trim()) fields["identifier"] = "Téléphone ou email requis";
    if (!body.password) fields["password"] = "Mot de passe requis";
    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    const user = trouverParIdentifiant(body.identifier!);
    if (!user || user.password !== body.password) {
      return fail("UNAUTHORIZED", "Identifiant ou mot de passe incorrect.");
    }

    return ok({ token: createSession(user.id), user: accountProfile(user) });
  }),

  http.post("/api/v1/auth/register", async ({ request }) => {
    await networkLatency();
    const body = (await request.json().catch(() => ({}))) as RegisterBody;

    const fields: Record<string, string> = {};
    if (!body.firstName?.trim()) fields["firstName"] = "Prénom requis";
    if (!body.lastName?.trim()) fields["lastName"] = "Nom requis";
    if (body.email && !EMAIL_RE.test(body.email)) fields["email"] = "Format invalide";
    if (!body.phone?.trim()) fields["phone"] = "Téléphone requis";
    if (!body.city?.trim()) fields["city"] = "Ville requise";
    if (!body.password || body.password.length < 12) fields["password"] = "12 caractères minimum";
    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    if (trouverParIdentifiant(body.phone!)) {
      return fail("CONFLICT", "Un compte existe déjà avec ce numéro.", {
        phone: "Numéro déjà utilisé",
      });
    }
    const email = body.email?.trim() ?? "";
    if (email && trouverParIdentifiant(email)) {
      return fail("CONFLICT", "Un compte existe déjà avec cet email.", {
        email: "Email déjà utilisé",
      });
    }

    const user = {
      id: newId("u"),
      firstName: body.firstName!.trim(),
      lastName: body.lastName!.trim(),
      email,
      phone: body.phone!.trim(),
      city: body.city!.trim(),
      password: body.password!,
      role: "CUSTOMER" as const,
    };
    db.users.push(user);

    return ok({ token: createSession(user.id), user: accountProfile(user) });
  }),

  /** Session en cours : le jeton mock est gardé en mémoire, donc perdu au rechargement. */
  http.get("/api/v1/auth/session", async ({ request }) => {
    await networkLatency(100, 250);
    const user = currentUser(request);
    return ok({ user: user ? accountProfile(user) : null });
  }),

  http.post("/api/v1/auth/logout", async ({ request }) => {
    await networkLatency(150, 350);
    const token = readToken(request);
    if (token) db.sessions.delete(token);
    return ok({ status: "LOGGED_OUT" });
  }),

  /**
   * EXTENSION au contrat (02_API_CONTRACTS.md §7 ne décrit pas encore la
   * réinitialisation). Réponse volontairement neutre : on ne révèle jamais si
   * l'email existe.
   */
  http.post("/api/v1/auth/forgot-password", async ({ request }) => {
    await networkLatency();
    const body = (await request.json().catch(() => ({}))) as { email?: string };
    if (!body.email || !EMAIL_RE.test(body.email)) {
      return fail("VALIDATION_ERROR", "Le champ email est invalide.", {
        email: "Format invalide",
      });
    }
    const token = newId("reset");
    db.resetTokens.set(token, body.email.trim().toLowerCase());
    return ok({ status: "RESET_EMAIL_SENT" });
  }),
];
