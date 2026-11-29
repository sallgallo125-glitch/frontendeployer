/**
 * Formatage d'affichage uniquement. Aucun calcul métier ici : les montants
 * viennent déjà calculés par l'API (handler MSW aujourd'hui, NestJS demain).
 */

export function formatXof(montant: number): string {
  return `${new Intl.NumberFormat("fr-FR").format(montant)} FCFA`;
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}
