import { http, HttpResponse, delay } from 'msw';
import productsFixture from '../fixtures/products.json';
import categoriesFixture from '../fixtures/categories.json';

export const searchHandlers = [
  // GET /api/v1/search/suggestions?q=...
  http.get('/api/v1/search/suggestions', async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const q = (url.searchParams.get('q') || '').toLowerCase().trim();

    if (!q) {
      return HttpResponse.json({
        data: { products: [], categories: [] },
      });
    }

    const matchedProducts = productsFixture
      .filter((p) => p.name.toLowerCase().includes(q))
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        primaryImageUrl: p.primaryImageUrl,
        salePriceXof: p.salePriceXof,
      }));

    const matchedCategories = categoriesFixture
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 3)
      .map((c) => ({
        name: c.name,
        slug: c.slug,
      }));

    return HttpResponse.json({
      data: {
        products: matchedProducts,
        categories: matchedCategories,
      },
    });
  }),

  // GET /api/v1/search?q=...
  http.get('/api/v1/search', async ({ request }) => {
    await delay(350);
    const url = new URL(request.url);
    const q = (url.searchParams.get('q') || '').toLowerCase().trim();
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const pageSize = parseInt(url.searchParams.get('pageSize') || '20', 10);

    const list = productsFixture.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q)
    );

    const total = list.length;
    const startIndex = (page - 1) * pageSize;
    const paginated = list.slice(startIndex, startIndex + pageSize);

    return HttpResponse.json({
      data: paginated.map((p) => ({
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
      })),
      meta: {
        q,
        page,
        pageSize,
        total,
      },
    });
  }),
];
