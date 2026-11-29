import type { DisplayCurrency } from "@/types/catalog";

/** Devise de référence : tous les montants à payer restent en XOF. */
export const DEVISE_REFERENCE = "XOF";

/**
 * Équivalent indicatif d'un montant XOF : `montantXOF / tauxVersXof`, arrondi à
 * 2 décimales et présenté comme « environ ». `null` sans devise étrangère.
 */
export function equivalentDevise(montantXof: number, devise: DisplayCurrency | undefined): string | null {
  if (!devise || devise.code === DEVISE_REFERENCE || !(devise.rateToXof > 0)) return null;
  const montant = Math.round((montantXof / devise.rateToXof) * 100) / 100;
  const chiffres = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    .format(montant)
    .replace(/ | /g, " ");
  return `≈ ${chiffres} ${devise.symbol}`;
}

/**
 * Devise choisie, parmi celles que l'ERP propose ; toute autre valeur (devise
 * retirée par l'ERP, liste vide) revient au XOF.
 */
export function deviseValide(code: string, devises: DisplayCurrency[]): DisplayCurrency | undefined {
  return devises.find((devise) => devise.code === code);
}
