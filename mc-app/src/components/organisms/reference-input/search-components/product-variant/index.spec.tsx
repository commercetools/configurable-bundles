import {
  ApolloClient,
  ApolloLink,
  ApolloProvider,
  InMemoryCache,
  Observable,
} from '@apollo/client';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderApplication } from '../../../../../test-utils';
import ProductVariantSearchInput from './index';

const createClient = () =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      () =>
        new Observable((observer) => {
          const timer = setTimeout(() => {
            observer.next({
              data: {
                product: {
                  __typename: 'Product',
                  id: 'product-1',
                  masterData: {
                    __typename: 'ProductData',
                    current: {
                      __typename: 'ProductData',
                      allVariants: [
                        { __typename: 'ProductVariant', sku: 'SKU-1' },
                        { __typename: 'ProductVariant', sku: 'SKU-2' },
                        { __typename: 'ProductVariant', sku: null },
                      ],
                    },
                  },
                },
              },
            });
            observer.complete();
          }, 0);
          return () => clearTimeout(timer);
        })
    ),
  });

const renderVariantInput = (
  value: { id?: string; sku?: string } | undefined
) => {
  const onChange = jest.fn();
  renderApplication(
    <ApolloProvider client={createClient()}>
      <ProductVariantSearchInput
        name="product"
        value={value as never}
        referenceBy="id"
        referenceType="product"
        singleValueQueryDataObject="product"
        onChange={onChange}
        onBlur={jest.fn()}
      />
    </ApolloProvider>,
    {}
  );
  return { onChange };
};

describe('ProductVariantSearchInput', () => {
  it('shows nothing until a product is selected', () => {
    renderVariantInput(undefined);

    expect(screen.queryByText('Use all variants?')).not.toBeInTheDocument();
  });

  it('uses all variants while no SKU is stored', () => {
    renderVariantInput({ id: 'product-1' });

    expect(
      screen.getByRole('checkbox', { name: 'Use all variants?' })
    ).toBeChecked();
    expect(
      screen.queryByRole('button', { name: /Variant SKU/ })
    ).not.toBeInTheDocument();
  });

  it('clears the stored SKU when all variants are used again', () => {
    const { onChange } = renderVariantInput({ id: 'product-1', sku: 'SKU-1' });

    const checkbox = screen.getByRole('checkbox', {
      name: 'Use all variants?',
    });
    expect(checkbox).not.toBeChecked();
    fireEvent.click(checkbox);

    expect(onChange).toHaveBeenCalledWith({
      target: { name: 'product.sku', value: undefined },
      persist: expect.any(Function),
    });
  });

  it('stores the chosen variant SKU, offering the variants that have one', async () => {
    const { onChange } = renderVariantInput({ id: 'product-1', sku: 'SKU-1' });

    fireEvent.click(await screen.findByRole('button', { name: /Variant SKU/ }));
    expect(await screen.findAllByRole('option')).toHaveLength(2);
    fireEvent.click(screen.getByRole('option', { name: 'SKU-2' }));

    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith({
        target: { name: 'product.sku', value: 'SKU-2' },
        persist: expect.any(Function),
      })
    );
  });
});
