import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-client';
import { messageIndisponibiliteCatalogue } from './messageIndisponibiliteCatalogue';

describe('messageIndisponibiliteCatalogue', () => {
  it('fournit le message public pour CATALOGUE_INDISPONIBLE', () => {
    const erreur = new ApiError(503, 'Le catalogue est indisponible', {
      error: { code: 'CATALOGUE_INDISPONIBLE' },
    });
    expect(messageIndisponibiliteCatalogue(erreur)).toBe(
      'Le catalogue est momentanément indisponible, réessayez',
    );
  });

  it('ne transforme pas les autres erreurs métier', () => {
    const erreur = new ApiError(404, 'Produit absent', {
      error: { code: 'PRODUIT_INTROUVABLE' },
    });
    expect(messageIndisponibiliteCatalogue(erreur)).toBeNull();
  });
});
