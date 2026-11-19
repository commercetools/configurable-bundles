import type { ComponentProps, FC, ReactNode } from 'react';
import {
  Box,
  FormField,
  Select,
  Stack,
  Text,
  TextInput,
} from '@commercetools/nimbus';
import { useNimbusField } from '../../../hooks/use-nimbus-field';

/**
 * Small building blocks shared by the schema builder (attributes, enums, bundle UI settings,
 * target product types). They replace the UI Kit pieces that have no one-to-one Nimbus
 * pattern: `SelectField`/`SelectInput`, `FieldLabel` and the CSS-module dividers.
 */

type BoxProps = ComponentProps<typeof Box>;

export type SelectFieldOption = { label: string; value: string };

type SelectFieldProps = {
  name: string;
  options: SelectFieldOption[];
  /** The stored value, a string. `''`, `null` and `undefined` mean "nothing selected". */
  value: string | null | undefined;
  /** Gets the stored value (the option's `value`), as the UI Kit select did. */
  onChange: (value: string) => void;
  onBlur?: () => void;
  /** With a label the select is wrapped in a Nimbus `FormField`, otherwise it is a bare select. */
  label?: ReactNode;
  description?: ReactNode;
  /** Required when there is no `label`. */
  'aria-label'?: string;
  placeholder?: string;
  isRequired?: boolean;
  isDisabled?: boolean;
  isInvalid?: boolean;
  errorMessage?: string;
  size?: 'sm' | 'md';
  w?: BoxProps['w'];
  maxW?: BoxProps['maxW'];
};

/**
 * A single-select dropdown that keeps the contract of the UI Kit `SelectField`: the selected
 * option's `value` goes out through `onChange`, and an option can not be un-selected.
 */
export const SelectField: FC<SelectFieldProps> = ({
  name,
  options,
  value,
  onChange,
  onBlur,
  label,
  description,
  'aria-label': ariaLabel,
  placeholder,
  isRequired,
  isDisabled,
  isInvalid,
  errorMessage,
  size,
  w,
  maxW,
}) => {
  const select = (
    <Select.Root
      name={name}
      aria-label={label ? undefined : ariaLabel}
      selectedKey={value || null}
      onSelectionChange={(key) => {
        // `null` only happens when the selection is cleared, which UI Kit's select never offered.
        if (key !== null && key !== undefined) {
          onChange(String(key));
        }
      }}
      onBlur={onBlur}
      placeholder={placeholder}
      isClearable={false}
      validationBehavior="aria"
      size={size}
      // The select fills its field (or the space it is given).
      w={w ?? 'full'}
      // Inside a `FormField` the root takes these from the field.
      {...(label ? {} : { isDisabled, isInvalid, isRequired, maxW })}
    >
      <Select.Options>
        {options.map((option) => (
          <Select.Option key={option.value} id={option.value}>
            {option.label}
          </Select.Option>
        ))}
      </Select.Options>
    </Select.Root>
  );

  if (!label) {
    return select;
  }

  return (
    <FormField.Root
      isRequired={isRequired}
      isInvalid={isInvalid}
      isDisabled={isDisabled}
      w={w ?? 'full'}
      maxW={maxW}
    >
      <FormField.Label>{label}</FormField.Label>
      <FormField.Input>{select}</FormField.Input>
      {description && (
        <FormField.Description>{description}</FormField.Description>
      )}
      {isInvalid && errorMessage && (
        <FormField.Error>{errorMessage}</FormField.Error>
      )}
    </FormField.Root>
  );
};
SelectField.displayName = 'SelectField';

/** Replaces `FieldLabel` where the title is not tied to a single input. */
export const FieldTitle: FC<{ children: ReactNode; isRequired?: boolean }> = ({
  children,
  isRequired,
}) => (
  <Text as="span" fontWeight="500">
    {children}
    {isRequired && <sup aria-hidden="true"> *</sup>}
  </Text>
);
FieldTitle.displayName = 'FieldTitle';

type TextCellProps = {
  /** The Formik path of the value, e.g. `attributes.0.enum.1.label`. */
  name: string;
  'aria-label': string;
  'data-testid': string;
  errorTestId: string;
};

/**
 * One cell of the enum option grids: a text input bound to a Formik path, with its error message
 * (shown once the field is touched) below it.
 */
export const TextCell: FC<TextCellProps> = ({
  name,
  'aria-label': ariaLabel,
  'data-testid': testId,
  errorTestId,
}) => {
  const field = useNimbusField<string | undefined>(name);
  return (
    <Stack direction="column" gap="100" w="full">
      <TextInput
        data-testid={testId}
        aria-label={ariaLabel}
        name={field.name}
        value={field.value ?? ''}
        isInvalid={field.isInvalid}
        onChange={field.onChange}
        onBlur={field.onBlur}
      />
      {field.isInvalid && field.errorMessage && (
        <Text textStyle="sm" color="critical.11" data-testid={errorTestId}>
          {field.errorMessage}
        </Text>
      )}
    </Stack>
  );
};
TextCell.displayName = 'TextCell';

/** The indented block with a left border that nests the sub-forms of an attribute. */
export const NestedBox: FC<{ children: ReactNode }> = ({ children }) => (
  <Box borderLeft="solid-25" borderColor="neutral.6" pl="400">
    {children}
  </Box>
);
NestedBox.displayName = 'NestedBox';

/** The 1px vertical line that separates the "attribute settings" from the "UI settings". */
export const VerticalDivider: FC<{ marginX?: BoxProps['mx'] }> = ({
  marginX,
}) => (
  <Box
    aria-hidden="true"
    alignSelf="stretch"
    flexShrink={0}
    w="1px"
    bg="neutral.6"
    mx={marginX}
  />
);
VerticalDivider.displayName = 'VerticalDivider';
