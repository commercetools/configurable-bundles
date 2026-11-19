import { TEntity } from '../../types';

export interface Product extends TEntity {
  version?: number;
  productType: {
    key?: string;
    id?: string;
  };
  masterData: {
    current: {
      name?: string;
      masterVariant?: {
        sku?: string;
      };
    };
  };
}

/**
 * A Product Search query expression (`SearchQueryInput` in the GraphQL API).
 * See https://docs.commercetools.com/api/search-query-language
 */
export type SearchQuery = Record<string, unknown>;

export interface ProductsSearchResponse {
  productsSearch: {
    total: number;
    results: Array<{
      id: string;
      product?: Product | null;
    }>;
  };
}
