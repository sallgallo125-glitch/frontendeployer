import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-client';
import { peutReessayerLectureProduit } from './useProduct';

describe('peutReessayerLectureProduit', () => {
  it('ne relance jamais un produit introuvable (404)', () => {
    expect(peutReessayerLectureProduit(0, new ApiError(404, 'Introuvable'))).toBe(false);
  });

  it('réessaie les erreurs temporaires dans la limite', () => {
    expect(peutReessayerLectureProduit(0, new ApiError(503, 'Indisponible'))).toBe(true);
    expect(peutReessayerLectureProduit(3, new ApiError(503, 'Indisponible'))).toBe(false);
  });
});
