import { FC } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { FieldArray } from 'formik';
import { Button, Stack } from '@commercetools/nimbus';
import { Add } from '@commercetools/nimbus-icons';
import AttributeGroup from './attribute-group';
import messages from '../schema-details/messages';
import { FieldTitle, NestedBox } from './schema-form-parts';
import { AttributeValue } from '../../../hooks/use-schema/types';

type Props = {
  object: string;
  isDisplayed?: boolean;
  /** The Formik path of the nested attributes, e.g. `attributes.0.attributes`. */
  name: string;
  value: Array<AttributeValue>;
};

const ObjectAttributes: FC<Props> = ({ object, isDisplayed, name, value }) => {
  const intl = useIntl();
  return (
    <NestedBox>
      <FieldArray
        name={name}
        render={({ push, remove }) => (
          <Stack direction="column" gap="200">
            <FieldTitle>
              <FormattedMessage
                {...messages.objectAttributesTitle}
                values={{ name: object }}
              />
            </FieldTitle>
            <Stack direction="row">
              <Button
                data-testid="add-attribute"
                type="button"
                variant="outline"
                colorPalette="primary"
                onPress={() =>
                  push({
                    name: '',
                    type: '',
                    set: false,
                    required: false,
                  })
                }
              >
                <Add />
                {intl.formatMessage(messages.addAttributeButton)}
              </Button>
            </Stack>
            {value.map((objectValue, objectIndex) => (
              <AttributeGroup
                data-testid={`attribute-${objectIndex}`}
                key={objectIndex}
                name={`${name}.${objectIndex}`}
                value={objectValue}
                remove={() => remove(objectIndex)}
                removeDisabled={objectIndex === 0 && value.length === 1}
                isDisplayed={isDisplayed}
              />
            ))}
          </Stack>
        )}
      />
    </NestedBox>
  );
};
ObjectAttributes.displayName = 'ObjectAttributes';

export default ObjectAttributes;
