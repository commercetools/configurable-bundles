import { FC, useEffect, useState } from 'react';
import { GenericSearchInputProps } from '../../search-input/types';
import { Product } from '../product/types';
import { Checkbox, Select, Stack } from '@commercetools/nimbus';
import { useQuery } from '@apollo/client';
import ProductVariantAll from './product-variant-all.graphql';
import { GRAPHQL_TARGETS } from '@commercetools-frontend/constants';

interface ProductVariantsResponse {
  product?: {
    id: string;
    masterData?: {
      current?: {
        allVariants?: Array<{ sku?: string | null }>;
      };
    };
  } | null;
}

const ProductVariantSearchInput: FC<
  React.HTMLAttributes<HTMLDivElement> &
    GenericSearchInputProps<Product & { sku?: string }>
> = (props) => {
  const [isChecked, setIsChecked] = useState(
    typeof props.value?.sku === 'undefined'
  );
  // Variants of the selected product, read from its published (current) data.
  const { data } = useQuery<ProductVariantsResponse, { id: string }>(
    ProductVariantAll,
    {
      variables: {
        id: props.value?.id ?? '',
      },
      context: {
        target: GRAPHQL_TARGETS.COMMERCETOOLS_PLATFORM,
      },
      skip: !props.value?.id || isChecked,
    }
  );

  const handleChange = () => {
    if (!isChecked) {
      props.onChange({
        target: {
          name: `${props.name}.sku`,
          value: undefined,
        },
        persist: () => {},
      });
    }
    setIsChecked(!isChecked);
  };

  useEffect(() => {
    setIsChecked(typeof props.value?.sku === 'undefined');
  }, [props.value?.sku]);

  if (!props.value?.id) {
    return null;
  }

  const skus = (data?.product?.masterData?.current?.allVariants ?? [])
    .map((item) => item.sku)
    .filter((sku): sku is string => !!sku);

  return (
    // As tall as the input of the product next to it, so both sit on one line.
    <Stack direction="row" alignItems="center" gap="200" minH="1000">
      <Checkbox isSelected={isChecked} onChange={handleChange}>
        Use all variants?
      </Checkbox>
      {!isChecked && (
        <Select.Root
          aria-label="Variant SKU"
          name={`${props.name}.sku`}
          value={props.value?.sku ?? null}
          isClearable={false}
          onChange={(sku) =>
            props.onChange({
              target: { name: `${props.name}.sku`, value: sku },
              persist: () => {},
            })
          }
        >
          <Select.Options>
            {skus.map((sku) => (
              <Select.Option key={sku} id={sku} textValue={sku}>
                {sku}
              </Select.Option>
            ))}
          </Select.Options>
        </Select.Root>
      )}
    </Stack>
  );
};
ProductVariantSearchInput.displayName = 'ProductVariantSearchInput';

export default ProductVariantSearchInput;
