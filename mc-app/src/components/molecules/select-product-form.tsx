import { Stack } from '@commercetools/nimbus';
import { useMemo } from 'react';
import ReferenceInput from '../organisms/reference-input';
import { combineSearchQueries } from '../organisms/reference-input/search-components/product/search-query';
import { BundleFormikValues } from './add-new-bundle-button';
import { SchemaResponse } from '../../hooks/use-schema/types';

interface Props {
  handleChange: (e: any) => void;
  values: BundleFormikValues;
  errors: any;
  schema?: SchemaResponse;
}
const SelectProductForm = ({ handleChange, values, schema }: Props) => {
  // Product Search query expression limiting the picker to the schema's
  // target product types.
  const where = useMemo(() => {
    const productTypeIds = (schema?.value?.targetProductTypes ?? [])
      .map((item) => item.productType?.id)
      .filter((id): id is string => !!id);
    return combineSearchQueries(
      'or',
      productTypeIds.map((id) => ({
        exact: { field: 'productType', value: id },
      }))
    );
  }, [schema]);

  return (
    <Stack direction="column">
      <ReferenceInput
        onBlur={() => {}}
        name="mainProductReference"
        reference={{
          by: 'id',
          type: 'product',
        }}
        where={where}
        onChange={handleChange}
        value={values.mainProductReference}
      />
    </Stack>
  );
};

export default SelectProductForm;
