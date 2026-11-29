import { apiErrorCode } from '@/lib/api-client';

export function messageIndisponibiliteCatalogue(erreur: unknown): string | null {
  return apiErrorCode(erreur) === 'CATALOGUE_INDISPONIBLE'
    ? 'Le catalogue est momentanément indisponible, réessayez'
    : null;
}
