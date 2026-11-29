/**
 * Formatage d'affichage uniquement. Soldes, paliers et progressions arrivent
 * déjà calculés par l'API (handler MSW aujourd'hui, NestJS demain).
 */

const nombre = new Intl.NumberFormat("fr-FR");

export const formatNumber = (n: number) => nombre.format(n);

export const formatXof = (n: number) => `${nombre.format(n)} FCFA`;

export const formatPoints = (n: number) => `${nombre.format(n)} pt${Math.abs(n) > 1 ? "s" : ""}`;

/** « ×1,2 » — le multiplicateur à la française. */
export const formatMultiplier = (n: number) => `×${String(n).replace(".", ",")}`;

/** Date ISO (AAAA-MM-JJ ou horodatage) → « 22 septembre 2026 ». */
export function formatDate(iso: string): string {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00Z`) : new Date(iso);
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
