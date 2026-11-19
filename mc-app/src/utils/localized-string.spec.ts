import { getErrorMessage, toFieldErrors } from './field-errors';
import {
  createLocalizedString,
  isLocalizedStringTouched,
} from './localized-string';

describe('createLocalizedString', () => {
  it('creates an empty entry per language', () => {
    expect(createLocalizedString(['en', 'de'])).toEqual({ en: '', de: '' });
  });

  it('keeps existing translations, including languages that are no longer configured', () => {
    expect(
      createLocalizedString(['en', 'de'], { en: 'Hello', fr: 'Bonjour' })
    ).toEqual({ en: 'Hello', de: '', fr: 'Bonjour' });
  });

  it('tolerates null existing translations', () => {
    expect(createLocalizedString(['en'], null)).toEqual({ en: '' });
  });
});

describe('isLocalizedStringTouched', () => {
  it('is true when any language was touched', () => {
    expect(isLocalizedStringTouched({ en: false, de: true })).toBe(true);
    expect(isLocalizedStringTouched({ en: false, de: false })).toBe(false);
  });

  it('accepts a plain boolean and nothing', () => {
    expect(isLocalizedStringTouched(true)).toBe(true);
    expect(isLocalizedStringTouched(undefined)).toBe(false);
  });
});

describe('field errors', () => {
  it('finds the first message in scalar, object and array errors', () => {
    expect(getErrorMessage('Required')).toBe('Required');
    expect(getErrorMessage({ amount: 'Amount is required' })).toBe(
      'Amount is required'
    );
    expect(getErrorMessage([undefined, { en: 'Missing' }])).toBe('Missing');
    expect(getErrorMessage(undefined)).toBeUndefined();
    expect(getErrorMessage('')).toBeUndefined();
  });

  it('uses the message as the Nimbus error key', () => {
    expect(toFieldErrors('Required')).toEqual({ Required: true });
    expect(toFieldErrors(undefined)).toBeUndefined();
  });
});
