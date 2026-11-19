import { useEffect, useMemo, useState } from 'react';
import { BundleFormikValues } from '../../../molecules/add-new-bundle-button';
import { Heading, Stack } from '@commercetools/nimbus';
import { SchemaResponse } from '../../../../hooks/use-schema/types';

import BundleConfigurationInfo from '../../../molecules/bundle-config-info/bundle-configuration-info';
import { CONFIGURATION_TYPES_ENUM } from '../../../../utils/contants';
import { useProductAttributes } from '../../../../hooks/use-product-attributes';

interface Props {
  values: BundleFormikValues;
  schema?: SchemaResponse;
}
const ReviewStep = ({ values, schema }: Props) => {
  const [reviewSchema, setReviewSchema] = useState(schema);
  const { getProductAttributeSchemaByProductId } = useProductAttributes();

  const referenceValues = useMemo(() => {
    if (values.configurationType === CONFIGURATION_TYPES_ENUM.PRODUCT) {
      return {
        bundleConfiguration:
          values.mainProductReference?.masterVariant?.attributes,
      } as BundleFormikValues;
    }
    return values;
  }, [values.configurationType]);

  useEffect(() => {
    if (values.configurationType === CONFIGURATION_TYPES_ENUM.PRODUCT) {
      getProductAttributeSchemaByProductId(
        values.mainProductReference?.id
      ).then((attributes) => {
        setReviewSchema({
          value: {
            attributes,
          },
        } as SchemaResponse);
      });
    }
  }, [values.configurationType, values.mainProductReference?.id]);
  return (
    <Stack direction="column" gap="400">
      <Heading as="h2" size="md">
        Review Step
      </Heading>
      <BundleConfigurationInfo schema={reviewSchema} values={referenceValues} />
    </Stack>
  );
};

export default ReviewStep;
