import { getIn, useFormikContext } from 'formik';
import type { FieldErrorsData } from '@commercetools/nimbus';
import {
  getErrorMessage,
  renderFieldError,
  toFieldErrors,
} from '../utils/field-errors';
import { isLocalizedStringTouched } from '../utils/localized-string';

export type NimbusFieldBinding<T> = {
  name: string;
  value: T;
  /** Sets the value of the field. Nimbus inputs hand over a value, not a DOM event. */
  onChange: (value: T) => void;
  /** Marks the field as touched. */
  onBlur: () => void;
  /** True when the field was touched (or the form submitted) and has an error. */
  isInvalid: boolean;
  /** The message to show, when `isInvalid`. */
  errorMessage: string | undefined;
  /** For Nimbus `*Field` patterns: `errors` and `touched` go together with `renderError`. */
  errors: FieldErrorsData | undefined;
  touched: boolean;
  renderError: typeof renderFieldError;
};

/**
 * Binds one Nimbus input to a Formik field, by its path (`'name'`, `'attributes.0.value'`).
 *
 * The rule for showing an error is the one UI Kit forms used: only once the field has been
 * touched (blurred, or touched by a failed submit). It reads the surrounding `<Formik>` /
 * `<FormikProvider>`, so the component must render inside one.
 */
export function useNimbusField<T = unknown>(
  name: string
): NimbusFieldBinding<T> {
  const { values, touched, errors, setFieldValue, setFieldTouched } =
    useFormikContext<unknown>();

  // A localized field is touched per language; everything else is a plain flag.
  const isTouched = isLocalizedStringTouched(getIn(touched, name));
  const error = getIn(errors, name);
  const errorMessage = isTouched ? getErrorMessage(error) : undefined;

  return {
    name,
    value: getIn(values, name) as T,
    onChange: (value: T) => {
      void setFieldValue(name, value);
    },
    onBlur: () => {
      void setFieldTouched(name, true);
    },
    isInvalid: Boolean(errorMessage),
    errorMessage,
    errors: isTouched ? toFieldErrors(error) : undefined,
    touched: isTouched,
    renderError: renderFieldError,
  };
}
