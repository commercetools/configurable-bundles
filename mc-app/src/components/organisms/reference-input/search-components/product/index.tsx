import { useApplicationContext } from '@commercetools-frontend/application-shell-connectors';
import { FC } from 'react';
import AsyncSearchInput from '../../search-input/async-search-input';
import { GenericSearchInputProps } from '../../search-input/types';
import { TEntity } from '../../types';
import ProductById from './product-by-id.graphql';
import ProductByKey from './product-by-key.graphql';
import ProductSearch from './product-search.graphql';
import ProductAll from './product-all.graphql';
import { Product, ProductsSearchResponse, SearchQuery } from './types';
import { combineSearchQueries } from './search-query';
import ProductVariantSearchInput from '../product-variant';
import { Box, Stack } from '@commercetools/nimbus';
import { ExternalLink } from '../../external-link';

const localizePath = (product: Product) => {
  return `${product.masterData?.current?.name}`;
};

/**
 * Text clause for the Product Search API: matches text anywhere in the
 * localized name, or an exact product key or variant SKU.
 */
const buildTextQuery = (
  text: string,
  locale: string
): SearchQuery | undefined =>
  combineSearchQueries('or', [
    {
      wildcard: {
        field: 'name',
        language: locale,
        value: `*${text}*`,
        caseInsensitive: true,
      },
    },
    { exact: { field: 'key', value: text } },
    { exact: { field: 'variants.sku', value: text } },
  ]);

const ProductSearchInput: FC<
  React.HTMLAttributes<HTMLDivElement> &
    GenericSearchInputProps<Product> & { externalUrl?: string }
> = (props) => {
  const { externalUrl } = props;
  const { dataLocale } = useApplicationContext((context) => context);
  const optionMapper = (data: ProductsSearchResponse) =>
    (data.productsSearch?.results ?? [])
      .filter((result) => !!result.product)
      .map(({ product }): TEntity => {
        const p = product as Product;
        return {
          id: p.id,
          name: localizePath(p),
          key: p.key,
        };
      });

  // `props.where` is an optional Product Search query expression
  // (SearchQueryInput) that restricts the selectable products.
  const variableBuilder = (text?: string) => {
    const filter: SearchQuery | undefined = props.where;
    const trimmed = text?.trim();
    const textQuery =
      trimmed && dataLocale ? buildTextQuery(trimmed, dataLocale) : undefined;
    const query = combineSearchQueries('and', [filter, textQuery]);
    return {
      query,
      locale: dataLocale,
    };
  };
  const asyncInput = (
    <AsyncSearchInput<Product, ProductsSearchResponse>
      optionMapper={optionMapper}
      localizePath={localizePath}
      variableBuilder={variableBuilder}
      searchQuery={ProductSearch}
      byKeyQuery={ProductByKey}
      byIdQuery={ProductById}
      allQuery={ProductAll}
      {...props}
    />
  );

  if (props.renderText) {
    return asyncInput;
  }

  return (
    <Box w="full">
      {/* Wraps in narrow places (a card, a drawer): the variant control goes below the input
          instead of out of its container. Every item is as tall as the input, so the link icon,
          the checkbox and whatever follows the row line up on one horizontal line. */}
      <Stack
        direction="row"
        alignItems="flex-start"
        flexWrap="wrap"
        columnGap="400"
        rowGap="100"
      >
        <Stack
          direction="row"
          alignItems="flex-start"
          gap="100"
          w="450px"
          maxW="full"
        >
          <Box flex="1" minW="0">
            {asyncInput}
          </Box>
          {!!externalUrl && !!props.value?.id && (
            // As tall as the input, so the icon stays next to it when a message shows below.
            <Box display="flex" alignItems="center" h="1000">
              <ExternalLink to={externalUrl} />
            </Box>
          )}
        </Stack>
        <ProductVariantSearchInput {...props} />
      </Stack>
    </Box>
  );
};
ProductSearchInput.displayName = 'ProductSearchInput';

export default ProductSearchInput;
