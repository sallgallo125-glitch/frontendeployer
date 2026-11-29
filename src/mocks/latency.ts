import { HttpResponse, delay } from "msw";

/** Latence réseau simulée (300–800 ms) pour exercer les états de chargement. */
export async function networkLatency(min = 300, max = 800) {
  await delay(Math.floor(min + Math.random() * (max - min)));
}

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "SERVER_ERROR";

const STATUS: Record<ApiErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  SERVER_ERROR: 500,
};

/** Enveloppe de succès standard : { data, meta? }. */
export function ok<T>(data: T, meta?: Record<string, unknown>) {
  return HttpResponse.json(meta ? { data, meta } : { data });
}

/** Enveloppe d'erreur standard : { error: { code, message, fields? } }. */
export function fail(code: ApiErrorCode, message: string, fields?: Record<string, string>) {
  return HttpResponse.json(
    { error: { code, message, ...(fields ? { fields } : {}) } },
    { status: STATUS[code] },
  );
}
