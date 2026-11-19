import { useApplicationContext } from '@commercetools-frontend/application-shell-connectors';
import { Box, Stack, TextInput } from '@commercetools/nimbus';
import get from 'lodash/get';
import React, { Suspense, lazy } from 'react';
import { ExternalLink } from './external-link';
import { ReferenceInputProps } from './search-input/types';
import { referenceTypeToSingleValueMap } from '../../../utils/contants';

const referenceTypeToComponentMap: Record<string, any> = {
  category: lazy(() => import('./search-components/category')),
  customer: lazy(() => import('./search-components/customer')),
  product: lazy(() => import('./search-components/product')),
  cart: lazy(() => import('./search-components/cart')),
  order: lazy(() => import('./search-components/order')),
  'tax-category': lazy(() => import('./search-components/tax-category')),
  'cart-discount': lazy(() => import('./search-components/cart-discount')),
  'product-discount': lazy(
    () => import('./search-components/product-discount')
  ),
  channel: lazy(() => import('./search-components/channel')),
  store: lazy(() => import('./search-components/store')),
  type: lazy(() => import('./search-components/type')),
  payment: lazy(() => import('./search-components/payment')),
  state: lazy(() => import('./search-components/state')),
  'product-price': lazy(() => import('./search-components/standalone-price')),
  'customer-group': lazy(() => import('./search-components/customer-group')),
  'discount-code': lazy(() => import('./search-components/discount-code')),
  'product-type': lazy(() => import('./search-components/product-type')),
  'shopping-list': lazy(() => import('./search-components/shopping-list')),
  'shipping-method': lazy(() => import('./search-components/shipping-method')),
  'key-value-document': lazy(
    () => import('./search-components/key-value-document')
  ),
};

const referenceTypeToMCPageMap: Record<string, string> = {
  category: 'categories',
  customer: 'customers',
  product: 'products',
  order: 'orders',
  'cart-discount': 'discounts/carts',
  'product-discount': 'discounts/products',
  channel: 'settings/project/channels',
  store: 'settings/project/stores',
  'customer-group': 'customers/customer-groups',
  'discount-code': 'discounts/codes',
  'product-type': 'settings/product-types',
  'tax-category': 'settings/project/taxes',
  'shipping-method': 'settings/project/shipping-methods',
  'product-price': 'standalone-prices',
};

const restrictedReferenceTypesToReferenceBy = [
  {
    referenceType: 'key-value-document',
    referenceBy: 'key',
  },
  {
    referenceType: 'order',
    referenceBy: 'key',
  },
];

const LoadingFallback: React.FC = () => <div className="p-4">Loading...</div>;

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <div className="text-red-500 p-4">Error loading component</div>;
    }
    return this.props.children;
  }
}

const ReferenceInput: React.FC<
  React.HTMLAttributes<HTMLDivElement> & ReferenceInputProps
> = ({ reference, value, ...props }) => {
  const { project } = useApplicationContext();
  const referenceBy: 'id' | 'key' = get(reference, 'by', 'id') as 'id' | 'key';
  const referenceType = get(reference, 'type');
  const refValue = get(value, referenceBy, '');
  const inRestrictedList = restrictedReferenceTypesToReferenceBy.some(
    (item) => {
      return (
        item.referenceType === referenceType && item.referenceBy === referenceBy
      );
    }
  );

  const externalUrl =
    referenceBy === 'id' && referenceTypeToMCPageMap[referenceType as string]
      ? `/${project?.key}/${
          referenceTypeToMCPageMap[referenceType as string]
        }/${refValue}`
      : '';

  if (referenceType && referenceTypeToComponentMap[referenceType]) {
    if (!inRestrictedList) {
      const Component = referenceTypeToComponentMap[referenceType];
      const singleValueQueryDataObject = referenceTypeToSingleValueMap[
        referenceType
      ]
        ? referenceTypeToSingleValueMap[referenceType]
        : referenceType;
      return (
        <ErrorBoundary>
          <Suspense fallback={<LoadingFallback />}>
            <Stack
              direction="row"
              alignItems="flex-start"
              justifyContent="space-between"
              gap="100"
            >
              <Box flex="1" minW="0">
                <Component
                  value={value}
                  referenceBy={referenceBy}
                  referenceType={referenceType}
                  singleValueQueryDataObject={singleValueQueryDataObject}
                  externalUrl={externalUrl}
                  {...props}
                />
              </Box>
              {/* The product search renders its own link next to the name. */}
              {referenceType !== 'product' && !!externalUrl && !!refValue && (
                // As tall as the input, so the icon stays next to it when a message shows below.
                <Box display="flex" alignItems="center" h="1000">
                  <ExternalLink to={externalUrl} />
                </Box>
              )}
            </Stack>
          </Suspense>
        </ErrorBoundary>
      );
    }
  }

  const fieldName = `${props.name}.${referenceBy}`;
  return (
    <TextInput
      data-testid="field-type-reference"
      aria-label={
        props['aria-label'] ??
        (referenceType ? `Reference ${referenceType}` : 'Reference')
      }
      name={fieldName}
      value={refValue}
      isInvalid={props.hasError}
      // The field hands over the text, the form expects the event of a native input.
      onChange={(text) =>
        props.onChange({
          target: { name: fieldName, value: text },
          persist: () => {},
        })
      }
      onBlur={props.onBlur}
    />
  );
};

export default ReferenceInput;
