import { describe, expect, it, vi } from 'vitest';
import type { CartItem } from '@/types/cart';
import { verifierDisponibilitesPanier } from './verifierDisponibilites';

const ligne = (id: string, variantId?: string): CartItem => ({
  id,
  productId: `produit-${id}`,
  ...(variantId ? { variantId } : {}),
  productName: `Produit ${id}`,
  productSlug: '',
  imageUrl: '',
  quantity: 2,
  unitPriceXof: 100,
  lineTotalXof: 200,
});

describe('verifierDisponibilitesPanier', () => {
  it('envoie une seule demande pour toutes les lignes et leurs variantes', async () => {
    const demander = vi.fn().mockResolvedValue({ data: [] });
    await verifierDisponibilitesPanier([ligne('1', 'v1'), ligne('2')], demander);
    expect(demander).toHaveBeenCalledTimes(1);
    expect(demander).toHaveBeenCalledWith({
      items: [{ productId: 'produit-1', variantId: 'v1' }, { productId: 'produit-2' }],
    });
  });

  it('garde le panier utilisable si la vérification réseau échoue', async () => {
    const demander = vi.fn().mockRejectedValue(new Error('réseau indisponible'));
    await expect(verifierDisponibilitesPanier([ligne('1')], demander)).resolves.toBeNull();
    expect(demander).toHaveBeenCalledTimes(1);
  });

  it('ne dépasse pas la limite du lot ERP', async () => {
    const demander = vi.fn();
    await expect(verifierDisponibilitesPanier(Array.from({ length: 101 }, (_, i) => ligne(String(i))), demander)).resolves.toBeNull();
    expect(demander).not.toHaveBeenCalled();
  });
});
