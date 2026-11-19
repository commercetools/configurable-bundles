export type LocalizedString = Record<string, string>;

/**
 * Builds a localized string with one (possibly empty) entry per language, keeping the existing
 * translations. Replaces `LocalizedTextInput.createLocalizedString` from UI Kit, with the same
 * behaviour: languages found only in `existingTranslations` are kept too, and missing or
 * falsy translations become `''`.
 */
export const createLocalizedString = (
  languages: string[],
  existingTranslations: LocalizedString | null | undefined = {}
): LocalizedString => {
  const existing = existingTranslations ?? {};
  const mergedLanguages = Array.from(
    new Set([...languages, ...Object.keys(existing)])
  );
  return mergedLanguages.reduce<LocalizedString>(
    (localizedString, locale) => ({
      ...localizedString,
      [locale]: existing[locale] || '',
    }),
    {}
  );
};

/**
 * Formik's `touched` for a localized field is an object with one flag per language (or a plain
 * boolean when the whole field was touched). Replaces `LocalizedTextInput.isTouched`.
 */
export const isLocalizedStringTouched = (touched: unknown): boolean => {
  if (!touched) {
    return false;
  }
  if (typeof touched === 'object') {
    return Object.values(touched as Record<string, unknown>).some(Boolean);
  }
  return Boolean(touched);
};
