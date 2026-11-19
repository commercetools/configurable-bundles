import { FC, useEffect, useRef } from 'react';
import { useIntl } from 'react-intl';
import { FieldArray, getIn, useFormikContext } from 'formik';
import { useApplicationContext } from '@commercetools-frontend/application-shell-connectors';
import { Box, Button, Card, IconButton, Stack } from '@commercetools/nimbus';
import { Add, Delete } from '@commercetools/nimbus-icons';
import AttributeLabel from './attribute-label';
import AttributeInput from './attribute-input';
import messages from './messages';
import { TYPES } from '../../../utils/contants';
import { getValueByType } from '../../../utils/form-utils';

type Props = {
  type: any;
  title: string;
  isRequired?: boolean;
  isSet?: boolean;
  isNestedSet?: boolean;
  name: string;
  /**
   * `value`, `touched`, `errors`, `onChange` and `onBlur` are not needed any more: the field and
   * its inputs read and write the Formik field by `name`. They stay accepted, so callers do not
   * change.
   */
  value?: any;
  touched?: any;
  errors?: any;
  onChange?(...args: unknown[]): unknown;
  onBlur?(...args: unknown[]): unknown;
  attributes?: any[];
  reference?: any;
  options?: any[];
};

const AttributeField: FC<Props> = ({
  type,
  title,
  isRequired,
  isSet,
  isNestedSet,
  name,
  attributes,
  reference,
  options,
}) => {
  const intl = useIntl();
  const { values } = useFormikContext<unknown>();
  // The items of a set are listed from the form's value.
  const value = getIn(values, name);
  const { currencies, languages, dataLocale } = useApplicationContext(
    (context) => ({
      languages: context.project?.languages ?? [],
      currencies: context.project?.currencies ?? [],
      dataLocale: context.dataLocale ?? '',
    })
  );
  const emptyValue = getValueByType(
    type,
    attributes,
    reference,
    currencies,
    languages
  );
  const selectOptions =
    type === TYPES.LocalizedEnum
      ? options?.map((option) => {
          return {
            value: option.value,
            label: option.label[dataLocale],
          };
        })
      : options;

  // Scroll the newly added row into view when a set item is added. The scroll
  // is deferred so the new row (including its async product search) has laid
  // out before we compute the target position.
  const endRef = useRef<HTMLDivElement>(null);
  const prevLengthRef = useRef<number>(value?.length ?? 0);
  useEffect(() => {
    const length = value?.length ?? 0;
    const grew = length > prevLengthRef.current;
    prevLengthRef.current = length;
    if (!grew) return;
    // Smooth scrolling is a no-op inside the MC modal's scroll container, so
    // scroll instantly once the new row has laid out.
    const id = setTimeout(() => {
      endRef.current?.scrollIntoView({ block: 'center' });
    }, 100);
    return () => clearTimeout(id);
  }, [value?.length]);

  return (
    <>
      {isSet ? (
        <FieldArray
          name={name}
          render={({ push, remove }) => (
            <Stack direction="column" gap="200">
              <AttributeLabel
                data-testid="set-attribute-label"
                type={type}
                title={title}
                isRequired={isRequired}
                reference={reference}
              />
              <Box w="full">
                <Button
                  data-testid="add-attribute"
                  type="button"
                  variant="outline"
                  colorPalette="primary"
                  onPress={() => push(emptyValue)}
                >
                  <Add />
                  {intl.formatMessage(messages.addLabel)}
                </Button>
              </Box>
              {value?.map((_val: any, index: number) => (
                <Card.Root
                  key={index}
                  variant={isNestedSet ? 'outlined' : 'outlined-muted'}
                  colorPalette="neutral"
                >
                  <Card.Body>
                    <Stack direction="row" alignItems="flex-start" gap="100">
                      <AttributeInput
                        data-testid={`set-attribute-input-${index}`}
                        type={type}
                        title={title}
                        name={`${name}.${index}`}
                        isRequired={isRequired}
                        isSet={isSet}
                        isNestedSet={isNestedSet}
                        attributes={attributes}
                        reference={reference}
                        options={selectOptions}
                        style={{ width: '80%' }}
                      />
                      <IconButton
                        data-testid={`remove-attribute-${index}`}
                        type="button"
                        variant="outline"
                        colorPalette="primary"
                        aria-label={intl.formatMessage(messages.removeLabel)}
                        isDisabled={index === 0 && isRequired}
                        onPress={() => remove(index)}
                      >
                        <Delete />
                      </IconButton>
                    </Stack>
                  </Card.Body>
                </Card.Root>
              ))}
              <div ref={endRef} aria-hidden />
            </Stack>
          )}
        />
      ) : (
        <Stack direction="column" gap="100">
          <AttributeLabel
            data-testid="single-attribute-label"
            type={type}
            title={title}
            isRequired={isRequired}
            reference={reference}
          />
          <AttributeInput
            data-testid="single-attribute-input"
            type={type}
            title={title}
            name={name}
            isRequired={isRequired}
            isSet={isSet}
            attributes={attributes}
            reference={reference}
            options={selectOptions}
          />
        </Stack>
      )}
    </>
  );
};
AttributeField.displayName = 'AttributeField';

export default AttributeField;
