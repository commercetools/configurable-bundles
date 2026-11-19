import { FC, useMemo } from 'react';
import { FormattedMessage } from 'react-intl';
import { useFormikContext } from 'formik';
import { Box, Stack, TextInputField } from '@commercetools/nimbus';
import ReferenceInput from '../reference-input';
import { ADD_TO_CART_CONFIGURATION_TYPES } from '../../../utils/contants';
import messages from '../schema-details/messages';
import type { SchemaFormValues } from '../schema-details';
import { useNimbusField } from '../../../hooks/use-nimbus-field';
import { CustomFieldReferenceInput } from './custom-field-reference-input';
import { FieldTitle, SelectField } from '../schema-attribute/schema-form-parts';

/**
 * The "general information" fields of a schema: key, name and the add-to-cart configuration.
 * It renders inside the schema form's `<Formik>`, which provides the values.
 */
export const SchemaConfiguration: FC = () => {
  const { values, handleBlur, handleChange } =
    useFormikContext<SchemaFormValues>();
  const keyField = useNimbusField<string | undefined>('key');
  const nameField = useNimbusField<string | undefined>('name');
  const addToCartTypeField = useNimbusField<string | undefined>(
    'addToCartConfiguration.type'
  );

  const addToCartTypeOptions = useMemo(
    () =>
      Object.entries(ADD_TO_CART_CONFIGURATION_TYPES).map(([key, value]) => ({
        label: key,
        value,
      })),
    []
  );

  return (
    <Stack direction="column" gap="200">
      <TextInputField
        label={<FormattedMessage {...messages.keyTitle} />}
        isRequired
        isReadOnly
        validationBehavior="aria"
        w="full"
        name={keyField.name}
        value={keyField.value ?? ''}
        onChange={keyField.onChange}
        onBlur={keyField.onBlur}
        touched={keyField.touched}
        errors={keyField.errors}
        renderError={keyField.renderError}
      />
      <TextInputField
        label={<FormattedMessage {...messages.nameTitle} />}
        isRequired
        validationBehavior="aria"
        w="full"
        name={nameField.name}
        value={nameField.value || ''}
        onChange={nameField.onChange}
        onBlur={nameField.onBlur}
        touched={nameField.touched}
        errors={nameField.errors}
        renderError={nameField.renderError}
      />
      <SelectField
        name={addToCartTypeField.name}
        label={<FormattedMessage {...messages.addToCartConfigigurationTitle} />}
        isRequired
        options={addToCartTypeOptions}
        value={addToCartTypeField.value}
        onChange={addToCartTypeField.onChange}
        onBlur={addToCartTypeField.onBlur}
      />
      {values.addToCartConfiguration?.type && (
        <Stack direction="row" gap="100">
          <Box flex="1" minW="0">
            <Stack direction="column" gap="100">
              <FieldTitle>
                <FormattedMessage {...messages.customTypeReferenceInputTitle} />
              </FieldTitle>
              <ReferenceInput
                name="addToCartConfiguration.customType"
                reference={{
                  by: 'id',
                  type: 'type',
                }}
                value={values.addToCartConfiguration?.customType}
                onBlur={handleBlur}
                onChange={handleChange}
                style={{ width: '100%' }}
              />
            </Stack>
          </Box>
          <Box flex="1" minW="0">
            <CustomFieldReferenceInput
              name="addToCartConfiguration.customTypeField"
              selectedType={values.addToCartConfiguration?.customType}
              value={values.addToCartConfiguration?.customTypeField}
            />
          </Box>
        </Stack>
      )}
    </Stack>
  );
};
