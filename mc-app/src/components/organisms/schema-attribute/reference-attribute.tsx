import { FC } from 'react';
import map from 'lodash/map';
import { FormattedMessage } from 'react-intl';
import { Stack, Text } from '@commercetools/nimbus';
import messages from '../schema-details/messages';
import { useNimbusField } from '../../../hooks/use-nimbus-field';
import { REFERENCE_BY, REFERENCE_TYPES } from '../../../utils/contants';
import { NestedBox, SelectField } from './schema-form-parts';

const mapOptions = (options: Record<string, string>) =>
  map(options, (option) => ({
    label: option,
    value: option,
  }));

const referenceOptions = mapOptions(REFERENCE_BY);
const typeOptions = mapOptions(REFERENCE_TYPES);

export type TFormValue = { by: string; type: string };

type Props = {
  /** The Formik path of the reference, e.g. `attributes.0.reference`. */
  name: string;
  value: TFormValue;
};

const ReferenceAttribute: FC<Props> = ({ name }) => {
  const byField = useNimbusField<string>(`${name}.by`);
  const typeField = useNimbusField<string>(`${name}.type`);

  return (
    <NestedBox>
      <Stack direction="column" gap="100">
        <Stack direction="row" gap="400">
          <SelectField
            name={byField.name}
            label={<FormattedMessage {...messages.referenceByTitle} />}
            options={referenceOptions}
            w="full"
            maxW="2xs"
            isRequired
            value={byField.value}
            isInvalid={byField.isInvalid}
            errorMessage={byField.errorMessage}
            onChange={byField.onChange}
            onBlur={byField.onBlur}
          />
          <SelectField
            name={typeField.name}
            label={<FormattedMessage {...messages.referenceTypeTitle} />}
            options={typeOptions}
            w="full"
            maxW="xs"
            isRequired
            value={typeField.value}
            isInvalid={typeField.isInvalid}
            errorMessage={typeField.errorMessage}
            onChange={typeField.onChange}
            onBlur={typeField.onBlur}
          />
        </Stack>
        <Text textStyle="sm">
          <FormattedMessage {...messages.referenceByHint} />
        </Text>
      </Stack>
    </NestedBox>
  );
};
ReferenceAttribute.displayName = 'ReferenceAttribute';

export default ReferenceAttribute;
