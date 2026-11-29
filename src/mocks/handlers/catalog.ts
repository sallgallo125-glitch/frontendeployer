import { http, HttpResponse, delay } from 'msw';
import type { Brand } from '@/types/catalog';
import categoriesFixture from '../fixtures/categories.json';
import brandsFixture from '../fixtures/brands.json';
import productsFixture from '../fixtures/products.json';
import { fail, networkLatency, ok } from '../latency';
import { currentUser } from '../session-db';

const brands = brandsFixture as Brand[];

export type BrandPageStatus = 'READY' | 'TO_ENRICH';

/**
 * Suivi SEO des pages /marque/:slug pour l'admin : une page est prête quand la marque a un logo,
 * un titre SEO, une description et au moins un produit en ligne. La règle vit ici, pas dans l'UI.
 */
export function brandPageRows(list: Brand[], products: { brand: { slug: string } }[]) {
  return list.map((brand) => {
    const productCount = products.filter((product) => product.brand.slug === brand.slug).length;
    const missing: string[] = [];
    if (!brand.logoUrl) missing.push('Logo');
    if (!brand.seoTitle) missing.push('Titre SEO');
    if (!brand.description) missing.push('Description');
    if (productCount === 0) missing.push('Produits en ligne');
    const status: BrandPageStatus = missing.length === 0 ? 'READY' : 'TO_ENRICH';
    return {
      id: brand.id,
      name: brand.name,
      slug: brand.slug,
      url: `/marque/${brand.slug}`,
      seoTitle: brand.seoTitle ?? null,
      productCount,
      missing,
      status,
    };
  });
}

type NoeudCategorie = { slug: string; children?: NoeudCategorie[] };

function slugsCategorieEtDescendants(slug: string): Set<string> {
  const slugs = new Set<string>([slug]);
  const parcourir = (noeuds: NoeudCategorie[], dansLaBranche: boolean) => {
    for (const noeud of noeuds) {
      const inclus = dansLaBranche || noeud.slug === slug;
      if (inclus) slugs.add(noeud.slug);
      parcourir(noeud.children ?? [], inclus);
    }
  };
  parcourir(categoriesFixture as NoeudCategorie[], false);
  return slugs;
}

export const catalogHandlers = [
  // GET /api/v1/categories
  http.get('/api/v1/categories', async () => {
    await delay(300);
    return HttpResponse.json({
      data: categoriesFixture,
    });
  }),

  // GET /api/v1/brands
  http.get('/api/v1/brands', async () => {
    await delay(300);
    return HttpResponse.json({
      data: brands,
    });
  }),

  // GET /api/v1/brands/:slug
  http.get('/api/v1/brands/:slug', async ({ params }) => {
    await delay(300);
    const { slug } = params;
    const brand = brands.find((b) => b.slug === slug);

    if (!brand) {
      return HttpResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: `La marque '${slug}' n'existe pas.`,
          },
        },
        { status: 404 }
      );
    }

    return HttpResponse.json({ data: brand });
  }),

  // GET /api/v1/admin/catalog/brands — suivi SEO des pages marques (tableau issu de l'audit)
  http.get('*/v1/admin/catalog/brands', async ({ request }) => {
    await networkLatency();
    const user = currentUser(request);
    if (!user) return fail('UNAUTHORIZED', 'Session administrateur requise.');
    if (user.role !== 'ADMIN') {
      return fail('FORBIDDEN', "Votre compte n'a pas accès à l'administration.");
    }
    const rows = brandPageRows(brands, productsFixture);
    return ok(rows, {
      total: rows.length,
      ready: rows.filter((row) => row.status === 'READY').length,
    });
  }),

  // GET /api/v1/products
  http.get('/api/v1/products', async ({ request }) => {
    await delay(400);
    const url = new URL(request.url);
    const category = url.searchParams.get('category');
    const brand = url.searchParams.get('brand');
    const q = url.searchParams.get('q');
    const minPrice = url.searchParams.get('minPrice');
    const maxPrice = url.searchParams.get('maxPrice');
    const availability = url.searchParams.get('availability');
    const sort = url.searchParams.get('sort');
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const pageSize = parseInt(url.searchParams.get('pageSize') || '20', 10);

    let list = [...productsFixture];

    if (category) {
      // Comme l'ERP : une catégorie inclut ses sous-catégories.
      const slugs = slugsCategorieEtDescendants(category);
      list = list.filter((p) => slugs.has(p.category.slug));
    }

    if (brand) {
      list = list.filter((p) => p.brand.slug === brand);
    }

    if (q) {
      const query = q.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query) ||
          p.shortDescription.toLowerCase().includes(query)
      );
    }

    if (minPrice) {
      const min = parseInt(minPrice, 10);
      list = list.filter((p) => p.salePriceXof >= min);
    }

    if (maxPrice) {
      const max = parseInt(maxPrice, 10);
      list = list.filter((p) => p.salePriceXof <= max);
    }

    if (availability) {
      list = list.filter((p) => p.stockStatus === availability);
    }

    if (sort === 'price_asc') {
      list.sort((a, b) => a.salePriceXof - b.salePriceXof);
    } else if (sort === 'price_desc') {
      list.sort((a, b) => b.salePriceXof - a.salePriceXof);
    } else if (sort === 'rating') {
      list.sort((a, b) => b.ratingAverage - a.ratingAverage);
    } else if (sort === 'newest') {
      // Fixtures without createdAt keep their curated fixture order.
      list = list
        .map((product, index) => ({ product, createdAt: (product as { createdAt?: string }).createdAt, index }))
        .sort((a, b) => {
          if (a.createdAt && b.createdAt) return b.createdAt.localeCompare(a.createdAt);
          return a.index - b.index;
        })
        .map(({ product }) => product);
    }

    const total = list.length;
    const startIndex = (page - 1) * pageSize;
    const paginated = list.slice(startIndex, startIndex + pageSize);

    // Map to list DTOs
    const items = paginated.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      category: p.category,
      salePriceXof: p.salePriceXof,
      compareAtPriceXof: p.compareAtPriceXof,
      primaryImageUrl: p.primaryImageUrl,
      tags: p.tags,
      ratingAverage: p.ratingAverage,
      ratingCount: p.ratingCount,
      stockStatus: p.stockStatus,
      createdAt: (p as { createdAt?: string }).createdAt,
    }));

    return HttpResponse.json({
      data: items,
      meta: {
        page,
        pageSize,
        total,
      },
    });
  }),

  // POST /api/v1/products/availability — même forme que le BFF branché sur l'ERP
  http.post('/api/v1/products/availability', async ({ request }) => {
    await delay(200);
    const corps = (await request.json().catch(() => null)) as { items?: { productId: string; variantId?: string }[] } | null;
    if (!corps || !Array.isArray(corps.items)) {
      return HttpResponse.json(
        { error: { code: 'VALIDATION_INVALIDE', message: 'Le corps doit contenir une liste « items ».' } },
        { status: 400 },
      );
    }
    const data = corps.items.map(({ productId, variantId }) => {
      const produit = productsFixture.find((p) => p.id === productId);
      const variante = variantId ? produit?.variants.find((v) => v.id === variantId) : undefined;
      const trouve = Boolean(produit) && (!variantId || Boolean(variante));
      return {
        productId,
        variantId: variantId ?? null,
        found: trouve,
        stockStatus: trouve ? (variante?.stockStatus ?? produit?.stockStatus ?? null) : null,
        availableQuantity: null,
        leadTimeDays: null,
      };
    });
    return HttpResponse.json({ data });
  }),

  // GET /api/v1/products/:slug
  http.get('/api/v1/products/:slug', async ({ params }) => {
    await delay(400);
    const { slug } = params;
    const product = productsFixture.find((p) => p.slug === slug);

    if (!product) {
      return HttpResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: `Le produit '${slug}' n'existe pas.`,
          },
        },
        { status: 404 }
      );
    }

    return HttpResponse.json({ data: product });
  }),
];
