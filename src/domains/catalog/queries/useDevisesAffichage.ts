import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { apiClient } from '@/lib/api-client';
import { DEVISE_REFERENCE, deviseValide } from '@/domains/catalog/utils/devise';
import type { DisplayCurrency } from '@/types/catalog';

/** Devises d'affichage proposées par l'ERP (vide : XOF seul, pas de sélecteur). */
export function useDevisesAffichage() {
  return useQuery({
    queryKey: ['devises-affichage'],
    queryFn: async () => {
      const response = await apiClient<DisplayCurrency[]>('/api/v1/devises-affichage');
      return response.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

// Devise choisie : partagée par tout le site, gardée dans le navigateur (simple confort).
const CLE_STOCKAGE = 'lo-devise-affichage';
const abonnes = new Set<() => void>();
let deviseCourante: string | undefined;

function lireDevise(): string {
  if (deviseCourante === undefined) {
    try {
      deviseCourante = localStorage.getItem(CLE_STOCKAGE) ?? DEVISE_REFERENCE;
    } catch {
      deviseCourante = DEVISE_REFERENCE;
    }
  }
  return deviseCourante;
}

export function choisirDevise(code: string) {
  deviseCourante = code;
  try {
    localStorage.setItem(CLE_STOCKAGE, code);
  } catch {
    // Stockage indisponible (navigation privée) : le choix vaut pour la visite.
  }
  abonnes.forEach((abonne) => abonne());
}

function sAbonner(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}

/**
 * Devise d'affichage en cours : celle choisie si l'ERP la propose encore,
 * sinon `undefined` (XOF seul).
 */
export function useDeviseChoisie(): { code: string; devise: DisplayCurrency | undefined; devises: DisplayCurrency[] } {
  const code = useSyncExternalStore(sAbonner, lireDevise, () => DEVISE_REFERENCE);
  const { data: devises = [] } = useDevisesAffichage();
  const devise = deviseValide(code, devises);
  return { code: devise ? code : DEVISE_REFERENCE, devise, devises };
}
