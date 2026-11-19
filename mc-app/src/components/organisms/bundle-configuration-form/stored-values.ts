import { Time } from '@internationalized/date';
import { timeStringToTime } from '../../../utils/value-converters';

/**
 * Helpers that keep the values stored in commercetools exactly as UI Kit produced them, where
 * the Nimbus input hands over something else.
 */

/** Number of fraction digits the currency uses (2 for EUR, 0 for JPY, 3 for KWD), if known. */
const getCurrencyFractionDigits = (
  currencyCode: string,
  locale: string | undefined
): number | undefined => {
  try {
    return new Intl.NumberFormat(locale || undefined, {
      style: 'currency',
      currency: currencyCode,
    }).resolvedOptions().maximumFractionDigits;
  } catch {
    // Not a well formed currency code.
    return undefined;
  }
};

/**
 * What UI Kit's `MoneyInput` wrote to the form when the amount input lost focus: the amount
 * formatted for the user's locale, with at least the fraction digits of the currency ("20.1"
 * becomes "20.10", "1000" becomes "1,000.00" in English). An amount with more fraction digits
 * than the currency has (a high precision price) keeps all of its digits.
 *
 * `amount` is what Nimbus emits: a number with a dot as the decimal separator, `''` or `'NaN'`
 * when the field was cleared. Returns `''` for an empty amount. An unknown currency leaves the
 * amount as it is, as UI Kit did.
 */
export const formatMoneyAmount = (
  amount: string,
  locale: string | undefined,
  currencyCode: string
): string => {
  const trimmed = amount.trim();
  const parsed = Number(trimmed);
  if (trimmed === '' || Number.isNaN(parsed)) {
    return '';
  }
  const fractionDigits = currencyCode
    ? getCurrencyFractionDigits(currencyCode, locale)
    : undefined;
  if (fractionDigits === undefined) {
    return trimmed;
  }

  const asString = String(parsed);
  const dotIndex = asString.indexOf('.');
  const digitsOfAmount = dotIndex === -1 ? 0 : asString.length - dotIndex - 1;
  const isHighPrecision = digitsOfAmount > fractionDigits;
  // The same rounding UI Kit applied to the cent amount.
  const value = isHighPrecision
    ? parsed
    : Math.round(parsed * 10 ** fractionDigits) / 10 ** fractionDigits;

  return value.toLocaleString(locale || undefined, {
    minimumFractionDigits: isHighPrecision ? digitsOfAmount : fractionDigits,
  });
};

/**
 * The reverse of `formatMoneyAmount`, for what Nimbus's `MoneyInput` shows: a number with a dot
 * as the decimal separator. A plain "20.10" is used as it is; an amount formatted for the locale
 * ("1,000.00", or "1.000,00" in German) is parsed with the decimal separator of the locale, the
 * way UI Kit parsed it. Returns `''` for anything that is not a number.
 */
export const toInputAmount = (
  stored: unknown,
  locale: string | undefined
): string => {
  const text = (typeof stored === 'number' ? String(stored) : stored) ?? '';
  if (typeof text !== 'string') {
    return '';
  }
  const trimmed = text.trim();
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return trimmed;
  }
  const decimal =
    new Intl.NumberFormat(locale || undefined)
      .formatToParts(1.1)
      .find((part) => part.type === 'decimal')?.value ?? '.';
  const escapedDecimal = decimal === '.' ? '\\.' : decimal;
  const normalized = trimmed
    .replace(new RegExp(`[^-0-9${escapedDecimal}]`, 'g'), '')
    .replace(decimal, '.');
  return Number.isNaN(parseFloat(normalized)) ? '' : normalized;
};

/**
 * UI Kit's `TimeInput` stored whatever the user typed, such as "15:10", "3 PM" or "3:15AM"
 * (the value was meant to be run through `TimeInput.to24h`, which this app never did). Times
 * saved that way are still shown: "HH:mm[:ss[.SSS]]" is read as is, the typed forms like UI Kit
 * parsed them. Anything else shows an empty field.
 */
export const storedToTime = (stored: unknown): Time | null => {
  const strict = timeStringToTime(stored);
  if (strict || typeof stored !== 'string') {
    return strict;
  }
  const match = stored
    .trim()
    .match(
      /^(\d{1,2})(?::(\d{1,2}))?(?::(\d{1,2}))?(?:\.(\d{1,3}))?\s*([ap])\.?m\.?$|^(\d{1,2})(?::(\d{1,2}))?(?::(\d{1,2}))?(?:\.(\d{1,3}))?$/i
    );
  if (!match) {
    return null;
  }
  const meridiem = match[5]?.toLowerCase();
  let hour = Number(match[1] ?? match[6]);
  const minute = Number(match[2] ?? match[7] ?? 0);
  const second = Number(match[3] ?? match[8] ?? 0);
  const millisecond = Number((match[4] ?? match[9] ?? '0').padEnd(3, '0'));
  if (meridiem) {
    if (hour < 1 || hour > 12) {
      return null;
    }
    hour = (hour % 12) + (meridiem === 'p' ? 12 : 0);
  }
  if (hour > 23 || minute > 59 || second > 59) {
    return null;
  }
  return new Time(hour, minute, second, millisecond);
};
