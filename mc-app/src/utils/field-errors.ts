import type { ReactNode } from 'react';
import type { FieldErrorsData } from '@commercetools/nimbus';

/**
 * Formik errors are whatever the Yup schema returned: a message string for a scalar field, an
 * object (`{ amount: 'message' }`, or one entry per language) for a composite one, or an array
 * for a set. This returns the first message found, depth first, or `undefined`.
 */
export const getErrorMessage = (error: unknown): string | undefined => {
  if (typeof error === 'string') {
    return error || undefined;
  }
  if (Array.isArray(error)) {
    for (const item of error) {
      const message = getErrorMessage(item);
      if (message) {
        return message;
      }
    }
    return undefined;
  }
  if (error && typeof error === 'object') {
    for (const item of Object.values(error as Record<string, unknown>)) {
      const message = getErrorMessage(item);
      if (message) {
        return message;
      }
    }
  }
  return undefined;
};

/**
 * Converts a Formik error into Nimbus `FieldErrorsData`. The app's Yup schemas already produce
 * translated messages, so the message itself is used as the error key, and
 * `renderFieldError` renders it back. Replaces `TextField.toFieldErrors`.
 */
export const toFieldErrors = (error: unknown): FieldErrorsData | undefined => {
  const message = getErrorMessage(error);
  return message ? { [message]: true } : undefined;
};

/** Pair of `toFieldErrors`: pass it as `renderError` so the message is shown as is. */
export const renderFieldError = (key: string): ReactNode => key;
