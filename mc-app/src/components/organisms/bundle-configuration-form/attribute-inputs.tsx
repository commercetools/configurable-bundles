import { ReactElement } from 'react';
import { useIntl } from 'react-intl';
import { useFormikContext } from 'formik';
import { toZoned, today } from '@internationalized/date';
import { useApplicationContext } from '@commercetools-frontend/application-shell-connectors';
import {
  Box,
  Checkbox,
  DatePicker,
  FormField,
  LocalizedField,
  MoneyInput,
  NumberInput,
  Select,
  TextInput,
  TimeInput,
  VisuallyHidden,
  type MoneyInputValue,
} from '@commercetools/nimbus';
import { useNimbusField } from '../../../hooks/use-nimbus-field';
import {
  calendarDateToDateString,
  dateStringToCalendarDate,
  isoStringToZonedDateTime,
  numberToStoredValue,
  storedToNumber,
  timeToTimeString,
  zonedDateTimeToIsoString,
} from '../../../utils/value-converters';
import messages from './messages';
import {
  formatMoneyAmount,
  storedToTime,
  toInputAmount,
} from './stored-values';

/**
 * One Nimbus input per attribute type. Each reads and writes its Formik field by `name`
 * (`useNimbusField`), and converts at the boundary: the value written to the form is the one the
 * UI Kit input wrote, whatever the Nimbus input hands over (see `utils/value-converters` and
 * `./stored-values`).
 */

type LeafProps = {
  /** The path of the Formik field. */
  name: string;
  /** The accessible name of the input: the label above it is a separate element. */
  label: string;
};

export type EnumOption = { value: string; label?: string };

/** Nimbus widths for UI Kit's `Constraints.Horizontal max`: 7 -> sm, 10 -> lg, 4 -> 2xs, 5 -> xs. */
const FIELD_WIDTH = {
  text: 'sm',
  localizedText: 'lg',
  number: '2xs',
  money: '2xs',
  date: '2xs',
  time: '2xs',
  dateTime: 'xs',
  select: 'sm',
} as const;

type ShellProps = {
  maxW: string;
  /** The accessible name of the input. It is not shown: the visible label is above the field. */
  label: string;
  isInvalid: boolean;
  errorMessage: string | undefined;
  children: ReactElement;
};

/**
 * Gives the input its width ceiling and, when it has an error, the message below it.
 *
 * A `FormField` replaces the accessible name of its input with `empty-label` unless it has a
 * label of its own, so the (hidden) label is what names the input.
 */
const FieldShell = ({
  maxW,
  label,
  isInvalid,
  errorMessage,
  children,
}: ShellProps) => (
  <Box w="full" maxW={maxW}>
    <FormField.Root isInvalid={isInvalid}>
      <FormField.Label>
        <VisuallyHidden>{label}</VisuallyHidden>
      </FormField.Label>
      <FormField.Input>{children}</FormField.Input>
      <FormField.Error data-testid="field-error">
        {errorMessage}
      </FormField.Error>
    </FormField.Root>
  </Box>
);

const toText = (value: unknown): string =>
  value === null || value === undefined ? '' : String(value);

export const StringInput = ({ name, label }: LeafProps) => {
  const field = useNimbusField<unknown>(name);
  return (
    <FieldShell
      label={label}
      maxW={FIELD_WIDTH.text}
      isInvalid={field.isInvalid}
      errorMessage={field.errorMessage}
    >
      <TextInput
        data-testid="field-type-string"
        name={name}
        value={toText(field.value)}
        isInvalid={field.isInvalid}
        onChange={field.onChange}
        onBlur={field.onBlur}
      />
    </FieldShell>
  );
};

export const NumberAttributeInput = ({ name, label }: LeafProps) => {
  const field = useNimbusField<unknown>(name);
  return (
    <FieldShell
      label={label}
      maxW={FIELD_WIDTH.number}
      isInvalid={field.isInvalid}
      errorMessage={field.errorMessage}
    >
      <NumberInput
        data-testid="field-type-number"
        name={name}
        value={storedToNumber(field.value)}
        // UI Kit stored the number as typed, so keep every digit (the default shows three).
        formatOptions={{ maximumFractionDigits: 20, useGrouping: false }}
        isInvalid={field.isInvalid}
        onChange={(value) => field.onChange(numberToStoredValue(value))}
        onBlur={field.onBlur}
      />
    </FieldShell>
  );
};

/** What UI Kit's `CheckboxInput` showed for a stored `true`/`false` (or the string of it). */
const toChecked = (value: unknown): boolean => {
  if (value === null || value === undefined) {
    return false;
  }
  if (typeof value === 'boolean') {
    return value;
  }
  try {
    return Boolean(JSON.parse(String(value)));
  } catch {
    return false;
  }
};

export const BooleanInput = ({ name, label }: LeafProps) => {
  const intl = useIntl();
  const field = useNimbusField<unknown>(name);
  return (
    <FieldShell
      label={`${label} ${intl.formatMessage(messages.checkboxLabel)}`}
      maxW="full"
      isInvalid={field.isInvalid}
      errorMessage={field.errorMessage}
    >
      <Checkbox
        data-testid="field-type-boolean"
        name={name}
        isSelected={toChecked(field.value)}
        isInvalid={field.isInvalid}
        onChange={field.onChange}
        onBlur={field.onBlur}
      >
        {intl.formatMessage(messages.checkboxLabel)}
      </Checkbox>
    </FieldShell>
  );
};

export const MoneyAttributeInput = ({ name, label }: LeafProps) => {
  const intl = useIntl();
  const { setFieldValue } = useFormikContext<unknown>();
  const field = useNimbusField<
    { amount?: string; currencyCode?: string } | undefined
  >(name);
  const currencies = useApplicationContext(
    (context) => context.project?.currencies ?? []
  );
  const currencyCode = field.value?.currencyCode ?? currencies[0] ?? '';

  return (
    <FieldShell
      label={label}
      maxW={FIELD_WIDTH.money}
      isInvalid={field.isInvalid}
      errorMessage={field.errorMessage}
    >
      <MoneyInput
        data-testid="field-type-money"
        name={name}
        currencies={currencies}
        value={
          {
            amount: toInputAmount(field.value?.amount, intl.locale),
            currencyCode,
          } as MoneyInputValue
        }
        isInvalid={field.isInvalid}
        // UI Kit wrote the amount and the currency code as separate fields, formatting the
        // amount for the locale once the input lost focus; Nimbus emits the amount once it is
        // committed, `'NaN'` when it was cleared.
        onAmountChange={(amount) => {
          void setFieldValue(
            `${name}.amount`,
            formatMoneyAmount(amount, intl.locale, currencyCode)
          );
        }}
        onCurrencyChange={(nextCurrencyCode) => {
          const previous = field.value?.amount ?? '';
          const formatted = formatMoneyAmount(
            toInputAmount(previous, intl.locale),
            intl.locale,
            nextCurrencyCode
          );
          // A formatted amount that is not a plain number (1,000.00) was left as it was.
          const nextAmount = Number.isNaN(Number(formatted))
            ? previous
            : formatted;
          void setFieldValue(`${name}.currencyCode`, nextCurrencyCode);
          if (nextAmount !== previous) {
            void setFieldValue(`${name}.amount`, nextAmount);
          }
        }}
        onBlur={field.onBlur}
      />
    </FieldShell>
  );
};

export const DateAttributeInput = ({ name, label }: LeafProps) => {
  const field = useNimbusField<unknown>(name);
  return (
    <FieldShell
      label={label}
      maxW={FIELD_WIDTH.date}
      isInvalid={field.isInvalid}
      errorMessage={field.errorMessage}
    >
      <DatePicker
        data-testid="field-type-date"
        name={name}
        value={dateStringToCalendarDate(field.value)}
        isInvalid={field.isInvalid}
        onChange={(date) => field.onChange(calendarDateToDateString(date))}
        onBlur={field.onBlur}
      />
    </FieldShell>
  );
};

export const TimeAttributeInput = ({ name, label }: LeafProps) => {
  const field = useNimbusField<unknown>(name);
  return (
    <FieldShell
      label={label}
      maxW={FIELD_WIDTH.time}
      isInvalid={field.isInvalid}
      errorMessage={field.errorMessage}
    >
      <TimeInput
        data-testid="field-type-time"
        name={name}
        value={storedToTime(field.value)}
        isInvalid={field.isInvalid}
        onChange={(time) => field.onChange(timeToTimeString(time))}
        onBlur={field.onBlur}
      />
    </FieldShell>
  );
};

export const DateTimeAttributeInput = ({ name, label }: LeafProps) => {
  const field = useNimbusField<unknown>(name);
  const timeZone =
    useApplicationContext((context) => context.user?.timeZone) || 'UTC';
  return (
    <FieldShell
      label={label}
      maxW={FIELD_WIDTH.dateTime}
      isInvalid={field.isInvalid}
      errorMessage={field.errorMessage}
    >
      <DatePicker
        data-testid="field-type-datetime"
        name={name}
        granularity="minute"
        value={isoStringToZonedDateTime(field.value, timeZone)}
        // Without it a picker that starts empty hands over a date time without a time zone.
        placeholderValue={toZoned(today(timeZone), timeZone)}
        isInvalid={field.isInvalid}
        onChange={(dateTime) =>
          field.onChange(
            zonedDateTimeToIsoString(
              dateTime && !('timeZone' in dateTime)
                ? toZoned(dateTime, timeZone)
                : dateTime
            )
          )
        }
        onBlur={field.onBlur}
      />
    </FieldShell>
  );
};

type EnumInputProps = LeafProps & {
  options?: EnumOption[];
  isClearable: boolean;
};

export const EnumInput = ({
  name,
  label,
  options,
  isClearable,
}: EnumInputProps) => {
  const field = useNimbusField<unknown>(name);
  const selectedKey =
    field.value === '' || field.value === null || field.value === undefined
      ? null
      : String(field.value);
  return (
    <FieldShell
      label={label}
      maxW={FIELD_WIDTH.select}
      isInvalid={field.isInvalid}
      errorMessage={field.errorMessage}
    >
      <Select.Root
        data-testid="field-type-enum"
        name={name}
        isClearable={isClearable}
        isInvalid={field.isInvalid}
        selectedKey={selectedKey}
        // A cleared select hands over `null`, which is what UI Kit stored as well.
        onSelectionChange={(key) =>
          field.onChange(key === null ? null : String(key))
        }
        onBlur={field.onBlur}
      >
        <Select.Options>
          {(options ?? []).map((option) => (
            <Select.Option
              key={option.value}
              id={option.value}
              textValue={option.label ?? option.value}
            >
              {option.label ?? option.value}
            </Select.Option>
          ))}
        </Select.Options>
      </Select.Root>
    </FieldShell>
  );
};

/** The first language to show: the data locale, as long as the value has it. */
const getDefaultKey = (keys: string[], preferred: string): string =>
  keys.includes(preferred) ? preferred : keys[0] ?? preferred;

export const LocalizedStringInput = ({ name, label }: LeafProps) => {
  const { setFieldValue, setFieldTouched } = useFormikContext<unknown>();
  const field = useNimbusField<Record<string, string> | undefined>(name);
  const dataLocale = useApplicationContext(
    (context) => context.dataLocale ?? ''
  );
  const values = field.value ?? {};
  return (
    <Box w="full" maxW={FIELD_WIDTH.localizedText}>
      <LocalizedField
        data-testid="field-type-i18n-string"
        // The field needs a label of its own; the visible one is above it.
        label={<VisuallyHidden>{label}</VisuallyHidden>}
        name={name}
        defaultLocaleOrCurrency={getDefaultKey(Object.keys(values), dataLocale)}
        valuesByLocaleOrCurrency={values}
        touched={field.touched}
        error={
          field.errorMessage ? (
            <span data-testid="field-error">{field.errorMessage}</span>
          ) : undefined
        }
        // One field per language, as UI Kit wrote it (`name.en`).
        onChange={(event) => {
          const { locale, value } = event.target;
          if (locale) {
            void setFieldValue(
              `${name}.${locale}`,
              typeof value === 'string' ? value : ''
            );
          }
        }}
        onBlur={(_event, locale) => {
          void setFieldTouched(`${name}.${locale}`, true);
        }}
      />
    </Box>
  );
};

export const LocalizedMoneyInput = ({ name, label }: LeafProps) => {
  const intl = useIntl();
  const { setFieldValue, setFieldTouched } = useFormikContext<unknown>();
  const field = useNimbusField<
    Record<string, { amount?: string; currencyCode?: string }> | undefined
  >(name);
  const currencies = useApplicationContext(
    (context) => context.project?.currencies ?? []
  );
  const values = field.value ?? {};
  const valuesByCurrency = Object.fromEntries(
    Object.entries(values).map(([currency, money]) => [
      currency,
      {
        amount: toInputAmount(money?.amount, intl.locale),
        currencyCode: money?.currencyCode ?? currency,
      } as MoneyInputValue,
    ])
  );
  return (
    <Box w="full" maxW={FIELD_WIDTH.money}>
      <LocalizedField
        data-testid="field-type-money"
        type="money"
        label={<VisuallyHidden>{label}</VisuallyHidden>}
        name={name}
        defaultLocaleOrCurrency={getDefaultKey(
          Object.keys(values),
          currencies[0] ?? ''
        )}
        valuesByLocaleOrCurrency={valuesByCurrency}
        touched={field.touched}
        error={
          field.errorMessage ? (
            <span data-testid="field-error">{field.errorMessage}</span>
          ) : undefined
        }
        // One amount per currency, formatted for the locale as UI Kit did (`name.EUR.amount`).
        onChange={(event) => {
          const { currency, value } = event.target;
          if (currency) {
            void setFieldValue(
              `${name}.${currency}.amount`,
              formatMoneyAmount(
                typeof value === 'string' ? value : '',
                intl.locale,
                currency
              )
            );
          }
        }}
        onBlur={(_event, currency) => {
          void setFieldTouched(`${name}.${currency}`, true);
        }}
      />
    </Box>
  );
};
