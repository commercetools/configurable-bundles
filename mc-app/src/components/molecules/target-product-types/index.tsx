import { FC } from 'react';
import { FieldArray, useFormikContext } from 'formik';
import { FormattedMessage, useIntl } from 'react-intl';
import { Button, Card, Stack } from '@commercetools/nimbus';
import { Add } from '@commercetools/nimbus-icons';
import { emptyProductType } from '../../../utils/contants';
import { SchemaFormValues } from '../../organisms/schema-details';
import messages from '../../organisms/schema-details/messages';
import { FieldTitle } from '../../organisms/schema-attribute/schema-form-parts';
import TargetItem from './target-item';

/**
 * The target product types of a schema. It reads and writes the Formik state through the
 * surrounding `<FormikProvider>`.
 */
const TargetProductTypes: FC = () => {
  const intl = useIntl();
  const { values } = useFormikContext<SchemaFormValues>();

  return (
    <Card.Root variant="outlined" colorPalette="neutral" w="full">
      <Card.Body>
        <FieldArray
          validateOnChange={false}
          name="targetProductTypes"
          render={({ push, remove }) => (
            <Stack direction="column" gap="400">
              <FieldTitle isRequired>
                <FormattedMessage {...messages.targetProductTypesTitle} />
              </FieldTitle>
              <Stack direction="row">
                <Button
                  type="button"
                  variant="outline"
                  colorPalette="primary"
                  onPress={() => push(emptyProductType)}
                >
                  <Add />
                  {intl.formatMessage(messages.addProductTypeButton)}
                </Button>
              </Stack>
              {values.targetProductTypes?.map((val, index) => (
                <TargetItem
                  onRemove={() => remove(index)}
                  key={index}
                  index={index}
                  value={val}
                />
              ))}
            </Stack>
          )}
        />
      </Card.Body>
    </Card.Root>
  );
};

TargetProductTypes.displayName = 'TargetProductTypes';

export default TargetProductTypes;
