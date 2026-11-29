/**
 * Formats d'affichage du prototype LMIH (F, N, fmtDate, fmtDT…), repris à
 * l'identique. Affichage uniquement : aucun calcul métier.
 */

export const N = (n: number) => Math.round(n || 0).toLocaleString("fr-FR");
export const F = (n: number) => `${N(n)} F`;
export const fmtPts = (n: number) => `${N(n)} pt${Math.abs(n) > 1 ? "s" : ""}`;
export const fmtMult = (n: number) => `×${String(n).replace(".", ",")}`;

export function fmtDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

/** Date et heure : « 21/09/2026 14:05 ». */
export function fmtDT(iso: string | null | undefined) {
  if (!iso) return "—";
  const time = iso.slice(11, 16);
  return `${fmtDate(iso)}${time ? ` ${time}` : ""}`;
}

const MOIS = [
  "Janv",
  "Févr",
  "Mars",
  "Avr",
  "Mai",
  "Juin",
  "Juil",
  "Août",
  "Sept",
  "Oct",
  "Nov",
  "Déc",
];

export function fmtDateLong(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${Number(d)} ${MOIS[Number(m) - 1] ?? ""} ${y}`;
}

/** Durée écoulée lisible (litiges) : « 5 h », « 2,3 j ». */
export function fmtDuree(hours: number) {
  if (hours < 1) return "moins d'1 h";
  if (hours < 48) return `${Math.round(hours)} h`;
  return `${String(Math.round(hours / 2.4) / 10).replace(".", ",")} j`;
}

export const POINTS_OF_SALE: Record<string, string> = {
  LO: "LO Multimédia",
  EL: "Élite",
  PR: "Prestige",
  PM: "Prime",
  WEB: "Web",
  SAV: "SAV",
};
