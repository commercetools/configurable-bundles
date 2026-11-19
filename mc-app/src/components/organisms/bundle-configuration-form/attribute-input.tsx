import React, { FC, HTMLAttributes } from 'react';
import get from 'lodash/get';
import map from 'lodash/map';
import startCase from 'lodash/startCase';
import { getIn, useFormikContext } from 'formik';
import { Box, Card, Stack, Text } from '@commercetools/nimbus';
import ReferenceInput from '../reference-input';
import AttributeField from './attribute-field';
import { TYPES } from '../../../utils/contants';
import { getErrorMessage } from '../../../utils/field-errors';
import { AttributeValue } from '../../../hooks/use-schema/types';
import AddNewProductButton from '../new-product/add-new-product-button';
import {
  BooleanInput,
  DateAttributeInput,
  DateTimeAttributeInput,
  EnumInput,
  LocalizedMoneyInput,
  LocalizedStringInput,
  MoneyAttributeInput,
  NumberAttributeInput,
  StringInput,
  TimeAttributeInput,
} from './attribute-inputs';

type Props = {
  type: string;
  title: string;
  name: string;
  /**
   * `value`, `touched`, `errors`, `onChange` and `onBlur` are not needed any more: every input
   * reads and writes its Formik field by `name`. They stay accepted, so callers do not change.
   */
  value?: any;
  touched?: any;
  errors?: any;
  onChange?(...args: unknown[]): unknown;
  onBlur?(...args: unknown[]): unknown;
  isRequired?: boolean;
  isSet?: boolean;
  isNestedSet?: boolean;
  attributes?: unknown[];
  reference?: {
    by?: string;
    type?: string;
  };
  options?: {
    value: string;
    label: string;
  }[];
};

const isBlockAttribute = (attribute: any): boolean =>
  attribute?.set ||
  attribute?.type === TYPES.Object ||
  attribute?.type === TYPES.Nested;

/** A reference to another resource, picked in a search input. */
const ReferenceAttribute: FC<{
  name: string;
  reference?: Props['reference'];
}> = ({ name, reference }) => {
  const { values, touched, errors, handleChange, handleBlur, setFieldValue } =
    useFormikContext<unknown>();
  const value = getIn(values, name);
  const referenceBy = get(reference, 'by');
  const refTouched = referenceBy
    ? getIn(touched, `${name}.${referenceBy}`)
    : undefined;
  const refErrors = referenceBy
    ? getIn(errors, `${name}.${referenceBy}`)
    : undefined;
  const hasError = !!(refTouched && refErrors);
  return (
    <Stack direction="row" alignItems="center" gap="200">
      <Box flexBasis="auto">
        <ReferenceInput
          data-testid="field-type-reference"
          name={name}
          value={value}
          onChange={handleChange}
          onBlur={handleBlur}
          hasError={hasError}
          reference={reference}
        />
        {hasError && (
          <Text data-testid="field-error" color="critical.11" textStyle="sm">
            {getErrorMessage(refErrors)}
          </Text>
        )}
      </Box>
      {reference?.type === 'product' && !value?.id && (
        <AddNewProductButton
          hideSuccessMessage
          name={name}
          setFieldValue={(fieldName: string, id: any) => {
            void setFieldValue(fieldName, {
              id,
              typeId: reference?.type,
            });
            return id;
          }}
        />
      )}
    </Stack>
  );
};

const AttributeInput: FC<Props & HTMLAttributes<HTMLDivElement>> = ({
  type,
  title,
  name,
  isRequired,
  isSet,
  isNestedSet,
  attributes,
  reference,
  options,
  style,
}) => {
  const label = startCase(title);

  switch (type) {
    case TYPES.String:
      return <StringInput name={name} label={label} />;

    case TYPES.LocalizedString:
      return <LocalizedStringInput name={name} label={label} />;

    case TYPES.Number:
      return <NumberAttributeInput name={name} label={label} />;

    case TYPES.Boolean:
      return <BooleanInput name={name} label={label} />;

    case TYPES.Money:
      return <MoneyAttributeInput name={name} label={label} />;

    case TYPES.LocalizedMoney:
      return <LocalizedMoneyInput name={name} label={label} />;

    case TYPES.Date:
      return <DateAttributeInput name={name} label={label} />;

    case TYPES.Time:
      return <TimeAttributeInput name={name} label={label} />;

    case TYPES.DateTime:
      return <DateTimeAttributeInput name={name} label={label} />;

    case TYPES.Enum:
    case TYPES.LocalizedEnum:
      return (
        <EnumInput
          name={name}
          label={label}
          options={options}
          isClearable={!isRequired && !isSet}
        />
      );

    case TYPES.Reference:
      return <ReferenceAttribute name={name} reference={reference} />;

    case TYPES.Nested: {
      return (
        <Box style={style}>
          {(attributes as AttributeValue[])?.map((attribute, index) => {
            return (
              <Card.Root
                key={index}
                variant={isNestedSet ? 'outlined' : 'outlined-muted'}
                colorPalette="neutral"
              >
                <Card.Body>
                  <AttributeField
                    key={index}
                    type={attribute.type}
                    reference={attribute.reference}
                    options={attribute.enum || attribute.lenum}
                    name={`${name}.${index}.value`}
                    attributes={attribute.attributes}
                    title={attribute.name}
                    isRequired={attribute.required}
                    isSet={attribute.set}
                    isNestedSet
                  />
                </Card.Body>
              </Card.Root>
            );
          })}
        </Box>
      );
    }

    case TYPES.Object: {
      // Lay scalar fields out on a single row — e.g. a product + its quantity
      // share a line. Objects with a composite child (a nested set/object, such
      // as the set-level Title / Price / Included Products group) stretch to
      // full width and push that child onto its own row; leaf objects stay
      // content-width so a trailing control (the set's delete button) sits
      // right after the last field.
      const hasBlockChild = (attributes as any[])?.some(isBlockAttribute);
      const fields = map(attributes, (attribute: any, index) => {
        const attributeName = attribute.name;
        const field = (
          <AttributeField
            data-testid={`field-type-object-${index}`}
            type={attribute.type}
            name={`${name}.${attributeName}`}
            title={attribute.name}
            attributes={attribute.attributes}
            reference={attribute.reference}
            isRequired={attribute.required}
            isSet={attribute.set}
            isNestedSet={isNestedSet ? false : isSet}
            options={attribute.enum || attribute.lenum}
          />
        );
        // Forces a composite field onto its own full-width row.
        return isBlockAttribute(attribute) ? (
          <Box key={index} flexBasis="100%" w="full">
            {field}
          </Box>
        ) : (
          <React.Fragment key={index}>{field}</React.Fragment>
        );
      });
      return hasBlockChild ? (
        <Box w="full">
          <Stack
            direction="row"
            flexWrap="wrap"
            alignItems="flex-start"
            gap="400"
          >
            {fields}
          </Stack>
        </Box>
      ) : (
        <Stack
          direction="row"
          display="inline-flex"
          alignItems="flex-start"
          gap="1200"
        >
          {fields}
        </Stack>
      );
    }

    default:
      return null;
  }
};
AttributeInput.displayName = 'AttributeInput';

export default AttributeInput;
