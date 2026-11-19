import { FC, useMemo } from 'react';
import { FormattedMessage } from 'react-intl';
import { Stack, Text } from '@commercetools/nimbus';
import {
  ATTRIBUTES,
  PRODUCT_REF_DISPLAY_MODES,
  REFERENCE_TYPES,
  TYPES,
} from '../../../utils/contants';
import messages from '../schema-details/messages';
import { AttributeValue } from '../../../hooks/use-schema/types';
import { useNimbusField } from '../../../hooks/use-nimbus-field';
import { SelectField, VerticalDivider } from './schema-form-parts';

type Props = {
  /** The Formik path of the attribute, e.g. `attributes.0`. */
  name: string;
  value: AttributeValue;
};

const PLACEHOLDER = 'Select display mode';

const ReferenceUISettings: FC<Props> = ({ name, value }) => {
  // The hook is called before the early return below, on every render.
  const displayModeField = useNimbusField<string | undefined>(
    `${name}.${ATTRIBUTES.ProductRefDisplayMode}`
  );
  const options = useMemo(
    () =>
      Object.keys(PRODUCT_REF_DISPLAY_MODES).map((key) => ({
        label: key,
        value: PRODUCT_REF_DISPLAY_MODES[key],
      })),
    []
  );

  if (
    value.set &&
    value.type === TYPES.Reference &&
    value.reference?.type === REFERENCE_TYPES.Product
  ) {
    return (
      <>
        <VerticalDivider marginX="400" />
        <Stack direction="column" gap="200">
          <Text fontWeight="700">
            <FormattedMessage {...messages.attributeUISettingsTitle} />
          </Text>
          <SelectField
            name={displayModeField.name}
            aria-label={PLACEHOLDER}
            placeholder={PLACEHOLDER}
            size="sm"
            w="full"
            maxW="2xs"
            options={options}
            value={displayModeField.value}
            onChange={displayModeField.onChange}
            onBlur={displayModeField.onBlur}
          />
        </Stack>
      </>
    );
  }
  return null;
};

ReferenceUISettings.displayName = 'ReferenceUISettings';

export default ReferenceUISettings;
