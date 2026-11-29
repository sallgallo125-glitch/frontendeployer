import { getOrCreateCartId } from "@/domains/cart/utils/cartSession";

export interface ApiResponse<T> {
  data: T;
  meta?: {
    page?: number;
    pageSize?: number;
    total?: number;
    [key: string]: unknown;
  };
}

export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    /** Format des mocks MSW. */
    fields?: Record<string, string>;
    /** Format du BFF : `champs` (validation) ou `champ` (ex. COMPTE_CLIENT_EXISTANT). */
    details?: { champs?: Record<string, string[]>; champ?: string; [cle: string]: unknown } | null;
  };
}

/** Codes par lesquels le BFF signale une session absente ou expirée. */
const CODES_SESSION_PERDUE = new Set(["CLIENT_NON_AUTHENTIFIE", "SESSION_INVALIDE"]);

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Jeton des mocks MSW uniquement ; avec le BFF, la session voyage dans un cookie httpOnly. */
let authToken: string | null = null;
/** Vrai tant que le front considère le client connecté (cookie BFF ou jeton mock). */
let sessionActive = false;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function setSessionActive(active: boolean) {
  sessionActive = active;
}

export function getAuthToken() {
  return authToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

export function apiErrorMessage(error: unknown, fallback = "Une erreur est survenue."): string {
  if (error instanceof ApiError) {
    const body = error.body as ApiErrorBody | undefined;
    if (body?.error?.message) return body.error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function apiErrorCode(error: unknown): string | undefined {
  if (!(error instanceof ApiError)) return undefined;
  return (error.body as ApiErrorBody | undefined)?.error?.code;
}

export function apiErrorDetails(error: unknown): Record<string, unknown> | undefined {
  if (!(error instanceof ApiError)) return undefined;
  return (error.body as ApiErrorBody | undefined)?.error?.details ?? undefined;
}

/** Message d'erreur par champ du formulaire, quel que soit le format (mock ou BFF). */
export function apiErrorFields(error: unknown): Record<string, string> | undefined {
  if (!(error instanceof ApiError)) return undefined;
  const erreur = (error.body as ApiErrorBody | undefined)?.error;
  if (erreur?.fields) return erreur.fields;
  const champs: Record<string, string> = {};
  for (const [chemin, messages] of Object.entries(erreur?.details?.champs ?? {})) {
    if (messages[0]) champs[chemin] = messages[0];
  }
  if (erreur?.details?.champ && erreur.message) champs[erreur.details.champ] = erreur.message;
  return Object.keys(champs).length > 0 ? champs : undefined;
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
}

function normalizePath(path: string): string {
  if (path.startsWith("/api/")) return path;
  if (path.startsWith("/v1/")) return `/api${path}`;
  if (path.startsWith("v1/")) return `/api/${path}`;
  return path;
}

function buildUrl(path: string, query?: ApiRequestOptions["query"]): string {
  const baseUrl = import.meta.env["VITE_API_BASE_URL"] || "";
  const suffix = normalizePath(path);
  const search = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) search.append(key, String(value));
    }
  }
  const qs = search.toString();
  return `${baseUrl}${suffix}${qs ? `?${qs}` : ""}`;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body, query, headers, ...rest } = options;
  const mockSessionId = typeof window !== "undefined" ? getOrCreateCartId() : "server-session";

  // État au moment de l'envoi : une réponse 401 arrivant après une déconnexion
  // volontaire ne doit pas être traitée comme une session expirée.
  const jetonEnvoye = authToken;
  const sessionAEnvoi = sessionActive;

  const response = await fetch(buildUrl(path, query), {
    ...rest,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(typeof window !== "undefined" ? { "X-Mock-Session": mockSessionId } : {}),
      ...(jetonEnvoye ? { Authorization: `Bearer ${jetonEnvoye}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: typeof body === "string" ? body : JSON.stringify(body) } : {}),
  });

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const payload = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    // Session perdue : code du BFF, ou 401 d'un mock qui a reçu notre jeton. Un 401
    // d'un mock encore non branché sur l'ERP ne déconnecte pas un client du BFF.
    const code = (payload as ApiErrorBody)?.error?.code;
    const sessionPerdue = (code && CODES_SESSION_PERDUE.has(code)) || jetonEnvoye !== null;
    if (response.status === 401 && sessionAEnvoi && sessionActive && sessionPerdue) {
      onUnauthorized?.();
    }
    const message =
      (payload as ApiErrorBody)?.error?.message || `Erreur serveur (${response.status})`;
    throw new ApiError(response.status, message, payload);
  }

  return payload as T;
}

async function apiClientFn<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  return apiRequest<ApiResponse<T>>(endpoint, {
    ...options,
    body: options.body,
  });
}

type ApiClientObject = {
  get: <T>(path: string, options?: ApiRequestOptions) => Promise<T>;
  post: <T>(path: string, body?: unknown, options?: ApiRequestOptions) => Promise<T>;
  put: <T>(path: string, body?: unknown, options?: ApiRequestOptions) => Promise<T>;
  patch: <T>(path: string, body?: unknown, options?: ApiRequestOptions) => Promise<T>;
  delete: <T>(path: string, options?: ApiRequestOptions) => Promise<T>;
};

export const apiClient = Object.assign(apiClientFn, {
  get: <T>(path: string, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: "POST", body }),
  put: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
}) as typeof apiClientFn & ApiClientObject;
