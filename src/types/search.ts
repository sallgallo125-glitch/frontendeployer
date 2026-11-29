export interface SearchSuggestionProduct {
  id: string;
  name: string;
  slug: string;
  primaryImageUrl: string;
  salePriceXof: number;
}

export interface SearchSuggestionCategory {
  name: string;
  slug: string;
}

export interface SearchSuggestionsData {
  products: SearchSuggestionProduct[];
  categories: SearchSuggestionCategory[];
}

export interface SearchQueryParams {
  q: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: 'price_asc' | 'price_desc' | 'rating' | 'newest';
  page?: number;
  pageSize?: number;
}
