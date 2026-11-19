import { CalendarDate, Time } from '@internationalized/date';
import {
  calendarDateToDateString,
  dateStringToCalendarDate,
  isoStringToZonedDateTime,
  numberToStoredValue,
  storedToNumber,
  timeStringToTime,
  timeToTimeString,
  zonedDateTimeToIsoString,
} from './value-converters';

describe('value converters', () => {
  describe('date', () => {
    it('round-trips YYYY-MM-DD', () => {
      const date = dateStringToCalendarDate('2025-06-15');
      expect(date).toEqual(new CalendarDate(2025, 6, 15));
      expect(calendarDateToDateString(date)).toBe('2025-06-15');
    });

    it('treats empty and invalid values as no date, and a cleared picker as an empty string', () => {
      expect(dateStringToCalendarDate('')).toBeNull();
      expect(dateStringToCalendarDate(undefined)).toBeNull();
      expect(dateStringToCalendarDate('not a date')).toBeNull();
      expect(calendarDateToDateString(null)).toBe('');
    });
  });

  describe('time', () => {
    it.each(['09:05', '23:59:30', '10:30:15.250', '00:00'])(
      'round-trips %s exactly as UI Kit stored it',
      (stored) => {
        expect(timeToTimeString(timeStringToTime(stored))).toBe(stored);
      }
    );

    it('drops zero seconds and milliseconds like UI Kit', () => {
      expect(timeToTimeString(new Time(10, 30, 0, 0))).toBe('10:30');
      expect(timeToTimeString(new Time(10, 30, 5, 0))).toBe('10:30:05');
      expect(timeToTimeString(new Time(10, 30, 5, 7))).toBe('10:30:05.007');
    });

    it('treats empty and invalid values as no time', () => {
      expect(timeStringToTime('')).toBeNull();
      expect(timeStringToTime('25:99')).toBeNull();
      expect(timeToTimeString(null)).toBe('');
    });
  });

  describe('date-time', () => {
    it('round-trips an ISO 8601 UTC string in any time zone', () => {
      const stored = '2025-06-15T08:30:00.000Z';
      for (const timeZone of ['UTC', 'Europe/Berlin', 'America/New_York']) {
        const zoned = isoStringToZonedDateTime(stored, timeZone);
        expect(zoned?.timeZone).toBe(timeZone);
        expect(zonedDateTimeToIsoString(zoned)).toBe(stored);
      }
    });

    it('shows the instant in the user time zone', () => {
      const zoned = isoStringToZonedDateTime(
        '2025-06-15T08:30:00.000Z',
        'Europe/Berlin'
      );
      expect(zoned?.hour).toBe(10);
    });

    it('treats empty and invalid values as no date-time', () => {
      expect(isoStringToZonedDateTime('', 'UTC')).toBeNull();
      expect(isoStringToZonedDateTime('nope', 'UTC')).toBeNull();
      expect(zonedDateTimeToIsoString(null)).toBe('');
    });
  });

  describe('number', () => {
    it('keeps the number shape Formik stored for UI Kit', () => {
      expect(storedToNumber('12.5')).toBe(12.5);
      expect(numberToStoredValue(12.5)).toBe(12.5);
      expect(numberToStoredValue(0)).toBe(0);
    });

    it('maps empty to NaN and back to the empty string', () => {
      expect(storedToNumber('')).toBeNaN();
      expect(storedToNumber(null)).toBeNaN();
      expect(numberToStoredValue(NaN)).toBe('');
    });
  });
});
