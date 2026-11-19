import {
  parseAbsolute,
  parseDate,
  parseTime,
  type CalendarDate,
  type DateValue,
  type Time,
  type ZonedDateTime,
} from '@internationalized/date';

/**
 * Nimbus date and time inputs work with `@internationalized/date` objects, while the app stores
 * (and writes to commercetools) the plain strings and numbers that UI Kit produced. Each pair
 * below converts at the input boundary only, so the stored shape never changes.
 *
 * Empty or unparseable stored values become `null` (an empty picker); an emptied picker is stored
 * as `''`, the value UI Kit used for "no value".
 */

/** `"YYYY-MM-DD"` <-> `CalendarDate`. */
export const dateStringToCalendarDate = (
  value: unknown
): CalendarDate | null => {
  if (typeof value !== 'string' || value === '') {
    return null;
  }
  try {
    return parseDate(value.slice(0, 10));
  } catch {
    return null;
  }
};

export const calendarDateToDateString = (
  value: DateValue | null | undefined
): string => (value ? value.toString().slice(0, 10) : '');

/** Anything with a time of day: `Time`, `CalendarDateTime` or `ZonedDateTime` (react-aria's `TimeValue`). */
type TimeLike = Pick<Time, 'hour' | 'minute' | 'second' | 'millisecond'>;

/**
 * The stored time: 24 hour `HH:mm`, with `:ss` only when the seconds or milliseconds are not zero,
 * and `.SSS` only when the milliseconds are not zero.
 *
 * This is a deliberate normalisation, not what UI Kit wrote. UI Kit's `TimeInput` passed the text
 * the user typed on to Formik (`15:10` and `3 PM` alike) and only re-formatted the displayed text
 * on blur, so a 12 hour entry was stored as typed. A time typed in 24 hour form is stored the same
 * as before.
 */
export const timeToTimeString = (
  value: TimeLike | null | undefined
): string => {
  if (!value) {
    return '';
  }
  const pad = (n: number, length = 2) => String(n).padStart(length, '0');
  const base = `${pad(value.hour)}:${pad(value.minute)}`;
  if (value.second === 0 && value.millisecond === 0) {
    return base;
  }
  if (value.millisecond === 0) {
    return `${base}:${pad(value.second)}`;
  }
  return `${base}:${pad(value.second)}.${pad(value.millisecond, 3)}`;
};

export const timeStringToTime = (value: unknown): Time | null => {
  if (typeof value !== 'string' || value === '') {
    return null;
  }
  try {
    return parseTime(value);
  } catch {
    return null;
  }
};

/** ISO 8601 UTC string (`2024-01-31T10:30:00.000Z`) <-> `ZonedDateTime` in the user's time zone. */
export const isoStringToZonedDateTime = (
  value: unknown,
  timeZone: string
): ZonedDateTime | null => {
  if (typeof value !== 'string' || value === '') {
    return null;
  }
  try {
    return parseAbsolute(value, timeZone || 'UTC');
  } catch {
    return null;
  }
};

export const zonedDateTimeToIsoString = (
  value: DateValue | null | undefined
): string => {
  if (!value || !('toDate' in value)) {
    return '';
  }
  return (value as ZonedDateTime).toDate().toISOString();
};

/**
 * Numbers. UI Kit's `NumberInput` renders a native `<input type="number">` and hands the DOM event
 * to Formik's `handleChange`, which stores `parseFloat(value)` as a real number, or `''` when the
 * field is empty or not a number. So a Formik-bound number field holds a number (`12.5`) or `''`,
 * never the typed string. Nimbus's `NumberInput` takes and gives a `number` (`NaN` when empty).
 */
export const storedToNumber = (value: unknown): number => {
  if (value === '' || value === null || value === undefined) {
    return NaN;
  }
  return Number(value);
};

/** Keeps the stored shape Formik produced for UI Kit: the number itself, or `''` when empty. */
export const numberToStoredValue = (
  value: number | null | undefined
): number | '' =>
  value === null || value === undefined || Number.isNaN(value) ? '' : value;
