import type { ReactElement } from 'react';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { Formik, useFormikContext } from 'formik';
import { getLocalTimeZone, toZoned, today } from '@internationalized/date';
import { renderApplication } from '../../../test-utils';
import AttributeField from './attribute-field';
import AttributeInput from './attribute-input';

type Setup = {
  /** The initial value of the field. */
  initial?: unknown;
  /** What the form reports as errors, nested the way the Yup schemas return them. */
  errors?: Record<string, unknown>;
  user?: { timeZone?: string };
  locale?: string;
  dataLocale?: string;
};

const FIELD = 'field';
const LABEL = 'My Field';

const Probe = () => {
  const { values } = useFormikContext<Record<string, unknown>>();
  return <pre data-testid="values">{JSON.stringify(values)}</pre>;
};

/** Renders the input inside a form, next to a probe that prints the values the form holds. */
const renderInForm = (
  ui: ReactElement,
  { initial, errors, user, locale, dataLocale }: Setup = {}
) =>
  renderApplication(
    <Formik<Record<string, unknown>>
      initialValues={{ [FIELD]: initial }}
      validate={() => errors ?? {}}
      onSubmit={jest.fn()}
    >
      <>
        {ui}
        <Probe />
      </>
    </Formik>,
    {
      ...(user && { user }),
      ...(locale && { locale }),
      ...(dataLocale && { dataLocale }),
    } as never
  );

const renderInput = (
  props: Partial<Parameters<typeof AttributeInput>[0]> & { type: string },
  setup?: Setup
) =>
  renderInForm(
    <AttributeInput title="my field" name={FIELD} {...props} />,
    setup
  );

/** The value of the field, as the form holds it. */
const stored = () =>
  JSON.parse(screen.getByTestId('values').textContent ?? '{}')[FIELD];

/** Formik validates after every change and blur, and finishes after the event: waiting for the
 * next query drains it. */
const settle = () => screen.findByTestId('values');

const focus = (element: HTMLElement) => act(async () => element.focus());
const blur = (element: HTMLElement) => act(async () => element.blur());

/** Moves the focus into the input and out of it again. */
const leave = async (element: HTMLElement) => {
  await focus(element);
  await blur(element);
  await settle();
};

const spinbutton = (name: RegExp) => screen.getByRole('spinbutton', { name });

/** Arrow up on a date or time segment. */
const arrowUp = async (element: HTMLElement) => {
  await focus(element);
  fireEvent.keyDown(element, { key: 'ArrowUp' });
  await settle();
};

/** The native select that sits behind a Nimbus select (and the currency select of a money input),
 * hidden from the accessibility tree. */
const nativeSelect = () =>
  screen.getByRole('combobox', { hidden: true }) as HTMLSelectElement;

const expectError = async (message: string) =>
  expect(await screen.findByTestId('field-error')).toHaveTextContent(message);

describe('AttributeInput', () => {
  beforeAll(() => {
    // jsdom does not scroll.
    Element.prototype.scrollIntoView = jest.fn();
  });

  describe('String', () => {
    it('writes the typed text, and shows the error once the input lost focus', async () => {
      renderInput(
        { type: 'String' },
        { initial: '', errors: { [FIELD]: 'Required' } }
      );
      const input = screen.getByRole('textbox', { name: LABEL });

      fireEvent.change(input, { target: { value: 'hello' } });
      await settle();
      expect(stored()).toBe('hello');
      expect(screen.queryByTestId('field-error')).toBeNull();

      fireEvent.blur(input);
      await expectError('Required');
      expect(stored()).toBe('hello');
    });
  });

  describe('Number', () => {
    it('writes a number once the input lost focus, and the empty string when cleared', async () => {
      renderInput(
        { type: 'Number' },
        { initial: '', errors: { [FIELD]: 'Required' } }
      );
      const input = screen.getByRole('textbox', { name: LABEL });

      await focus(input);
      fireEvent.change(input, { target: { value: '12.5' } });
      await blur(input);
      await settle();
      expect(stored()).toBe(12.5);
      await expectError('Required');

      // Every digit is kept.
      await focus(input);
      fireEvent.change(input, { target: { value: '1.23456' } });
      await blur(input);
      await settle();
      expect(stored()).toBe(1.23456);

      await focus(input);
      fireEvent.change(input, { target: { value: '' } });
      await blur(input);
      await settle();
      expect(stored()).toBe('');
    });

    it('shows a stored number', () => {
      renderInput({ type: 'Number' }, { initial: 7.25 });
      expect(screen.getByRole('textbox', { name: LABEL })).toHaveValue('7.25');
    });
  });

  describe('Boolean', () => {
    it('writes true and false', async () => {
      renderInput({ type: 'Boolean' }, { initial: false });
      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).not.toBeChecked();

      fireEvent.click(checkbox);
      await settle();
      expect(stored()).toBe(true);
      expect(checkbox).toBeChecked();

      fireEvent.click(checkbox);
      await settle();
      expect(stored()).toBe(false);
    });

    it('reads a value stored as the text "true"', () => {
      renderInput({ type: 'Boolean' }, { initial: 'true' });
      expect(screen.getByRole('checkbox')).toBeChecked();
    });
  });

  describe('Money', () => {
    const money = (amount: string, currencyCode = 'EUR') => ({
      amount,
      currencyCode,
    });
    const amountInput = () => screen.getByRole('textbox', { name: /amount/i });

    const type = async (text: string) => {
      const input = amountInput();
      await focus(input);
      fireEvent.change(input, { target: { value: text } });
      await blur(input);
      await settle();
    };

    it('writes the amount and the currency code, with the amount as UI Kit formatted it', async () => {
      renderInput({ type: 'Money' }, { initial: money('') });

      await type('20.1');
      expect(stored()).toEqual(money('20.10'));

      // Digits beyond the currency's are kept.
      await type('20.12345');
      expect(stored()).toEqual(money('20.12345'));

      await type('1000');
      expect(stored()).toEqual(money('1,000.00'));

      await type('');
      expect(stored()).toEqual(money(''));
    });

    it('writes the currency code, and formats the amount for it', async () => {
      renderInput({ type: 'Money' }, { initial: money('20.1') });

      fireEvent.change(nativeSelect(), {
        target: { value: 'GBP' },
      });
      await settle();

      expect(stored()).toEqual(money('20.10', 'GBP'));
    });

    it('starts with the first currency of the project when there is no value', () => {
      renderInput({ type: 'Money' }, { initial: undefined });
      expect(amountInput()).toHaveValue('');
      expect(nativeSelect()).toHaveValue('EUR');
    });

    it('shows the error once the input lost focus', async () => {
      renderInput(
        { type: 'Money' },
        {
          initial: money(''),
          errors: { [FIELD]: { amount: 'Amount missing' } },
        }
      );
      expect(screen.queryByTestId('field-error')).toBeNull();

      await leave(amountInput());
      await expectError('Amount missing');
    });
  });

  describe('Money in a German locale', () => {
    it('writes the amount with a decimal comma', async () => {
      renderInput(
        { type: 'Money' },
        { initial: { amount: '', currencyCode: 'EUR' }, locale: 'de' }
      );
      // The test renderer hands the locale to the Nimbus provider like the shell does, so the
      // amount is typed the German way and written the way UI Kit wrote it: formatted for the locale.
      // The labels are German now too, so the amount field is found as the only text box.
      const input = screen.getByRole('textbox');

      await focus(input);
      fireEvent.change(input, { target: { value: '20,1' } });
      await blur(input);
      await settle();

      expect(stored()).toEqual({ amount: '20,10', currencyCode: 'EUR' });
    });
  });

  describe('LocalizedString', () => {
    const value = { en: 'hello', de: 'hallo' };

    it('writes one field per language, and shows the error once the input lost focus', async () => {
      renderInput(
        { type: 'LocalizedString' },
        { initial: value, errors: { [FIELD]: { en: 'English missing' } } }
      );
      const input = screen.getByRole('textbox', { name: 'EN' });
      expect(input).toHaveValue('hello');

      fireEvent.change(input, { target: { value: 'hi' } });
      await settle();
      expect(stored()).toEqual({ en: 'hi', de: 'hallo' });
      expect(screen.queryByTestId('field-error')).toBeNull();

      await leave(input);
      await expectError('English missing');
    });

    it('starts with the language of the data locale', () => {
      renderInput(
        { type: 'LocalizedString' },
        { initial: value, dataLocale: 'de' }
      );
      expect(screen.getByRole('textbox', { name: 'DE' })).toHaveValue('hallo');
    });
  });

  describe('LocalizedMoney', () => {
    const value = {
      EUR: { amount: '', currencyCode: 'EUR' },
      GBP: { amount: '', currencyCode: 'GBP' },
    };

    it('writes one amount per currency, and shows the error once the input lost focus', async () => {
      renderInput(
        { type: 'LocalizedMoney' },
        {
          initial: value,
          errors: { [FIELD]: { EUR: { amount: 'Price missing' } } },
        }
      );
      const input = screen.getByRole('textbox', { name: /EUR/ });

      await focus(input);
      fireEvent.change(input, { target: { value: '3.5' } });
      await blur(input);
      await settle();

      expect(stored()).toEqual({
        EUR: { amount: '3.50', currencyCode: 'EUR' },
        GBP: { amount: '', currencyCode: 'GBP' },
      });
      await expectError('Price missing');
    });
  });

  describe('Date', () => {
    it('writes the date as yyyy-mm-dd', async () => {
      renderInput({ type: 'Date' }, { initial: '2024-01-31' });
      expect(spinbutton(/^year/)).toHaveTextContent('2024');

      await arrowUp(spinbutton(/^year/));
      expect(stored()).toBe('2025-01-31');
    });

    it('writes the empty string when the input is cleared', async () => {
      renderInput({ type: 'Date' }, { initial: '2024-01-31' });

      fireEvent.click(
        screen.getByRole('button', { name: 'Clear input value' })
      );
      await settle();

      expect(stored()).toBe('');
    });

    it('writes a date once every part has a value', async () => {
      renderInput({ type: 'Date' }, { initial: '' });

      await arrowUp(spinbutton(/^month/));
      await arrowUp(spinbutton(/^day/));
      expect(stored()).toBe('');
      await arrowUp(spinbutton(/^year/));

      // An empty picker starts from today.
      expect(stored()).toBe(today(getLocalTimeZone()).toString());
    });

    it('shows the error once the input lost focus', async () => {
      renderInput(
        { type: 'Date' },
        { initial: '', errors: { [FIELD]: 'Date missing' } }
      );
      expect(screen.queryByTestId('field-error')).toBeNull();

      await leave(spinbutton(/^month/));
      await expectError('Date missing');
    });
  });

  describe('Time', () => {
    it('writes the time as hh:mm', async () => {
      renderInput({ type: 'Time' }, { initial: '14:30' });
      expect(spinbutton(/^hour/)).toHaveAttribute('aria-valuetext', '2 PM');

      await arrowUp(spinbutton(/^minute/));
      expect(stored()).toBe('14:31');
    });

    it('shows a time that was typed, the way UI Kit stored it', () => {
      renderInput({ type: 'Time' }, { initial: '3:15 PM' });
      expect(spinbutton(/^hour/)).toHaveAttribute('aria-valuetext', '3 PM');
      expect(spinbutton(/^minute/)).toHaveAttribute('aria-valuenow', '15');
    });

    it('writes a time once the hour and the minute have a value', async () => {
      renderInput({ type: 'Time' }, { initial: '' });

      await arrowUp(spinbutton(/^hour/));
      expect(stored()).toBe('');
      // The part for AM and PM starts as AM once the hour has a value.
      await arrowUp(spinbutton(/^minute/));

      expect(stored()).toBe('00:00');
    });

    it('shows the error once the input lost focus', async () => {
      renderInput(
        { type: 'Time' },
        { initial: '', errors: { [FIELD]: 'Time missing' } }
      );
      expect(screen.queryByTestId('field-error')).toBeNull();

      await leave(spinbutton(/^hour/));
      await expectError('Time missing');
    });
  });

  describe('DateTime', () => {
    it('writes the date time as an ISO string in UTC', async () => {
      renderInput(
        { type: 'DateTime' },
        { initial: '2024-01-31T10:30:00.000Z' }
      );
      expect(spinbutton(/^hour/)).toHaveAttribute('aria-valuetext', '10 AM');

      await arrowUp(spinbutton(/^minute/));
      expect(stored()).toBe('2024-01-31T10:31:00.000Z');
    });

    it('shows and edits the date time in the time zone of the user', async () => {
      renderInput(
        { type: 'DateTime' },
        {
          initial: '2024-07-15T10:30:00.000Z',
          user: { timeZone: 'Europe/Berlin' },
        }
      );
      // Berlin is two hours ahead of UTC in July.
      expect(spinbutton(/^hour/)).toHaveAttribute('aria-valuetext', '12 PM');

      await arrowUp(spinbutton(/^minute/));
      expect(stored()).toBe('2024-07-15T10:31:00.000Z');
    });

    it('writes a date time once every part has a value, in the time zone of the user', async () => {
      const timeZone = 'Europe/Berlin';
      renderInput({ type: 'DateTime' }, { initial: '', user: { timeZone } });

      for (const part of [/^month/, /^day/, /^year/, /^hour/]) {
        await arrowUp(spinbutton(part));
        expect(stored()).toBe('');
      }
      await arrowUp(spinbutton(/^minute/));

      // An empty picker starts from today at midnight, in the time zone of the user.
      expect(stored()).toBe(
        toZoned(today(timeZone), timeZone).toDate().toISOString()
      );
    });

    it('shows the error once the input lost focus', async () => {
      renderInput(
        { type: 'DateTime' },
        { initial: '', errors: { [FIELD]: 'Date time missing' } }
      );
      expect(screen.queryByTestId('field-error')).toBeNull();

      await leave(spinbutton(/^month/));
      await expectError('Date time missing');
    });
  });

  describe('Enum', () => {
    const options = [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
    ];

    it('writes the value of the option that was selected', async () => {
      renderInput({ type: 'Enum', options }, { initial: 'a' });
      expect(nativeSelect()).toHaveValue('a');

      fireEvent.change(nativeSelect(), { target: { value: 'b' } });
      await settle();

      expect(stored()).toBe('b');
    });

    it('writes null when the selection is cleared', async () => {
      renderInput({ type: 'Enum', options }, { initial: 'a' });

      fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
      await settle();

      expect(stored()).toBeNull();
    });

    it('cannot be cleared when it is required', () => {
      renderInput(
        { type: 'Enum', options, isRequired: true },
        { initial: 'a' }
      );
      expect(
        screen.queryByRole('button', { name: 'Clear selection' })
      ).toBeNull();
    });

    it('shows the error once the input lost focus', async () => {
      renderInput(
        { type: 'Enum', options },
        { initial: '', errors: { [FIELD]: 'Choose one' } }
      );
      expect(screen.queryByTestId('field-error')).toBeNull();

      await leave(screen.getByRole('button', { name: new RegExp(LABEL) }));
      await expectError('Choose one');
    });
  });

  describe('Reference', () => {
    // An order is referenced by its key: there is no search for it, the key is typed.
    const reference = { type: 'order', by: 'key' };

    it('writes the key of the reference, and shows the error once the input lost focus', async () => {
      renderInput(
        { type: 'Reference', reference },
        {
          initial: { typeId: 'order', key: '' },
          errors: { [FIELD]: { key: 'Key missing' } },
        }
      );
      const input = screen.getByTestId('field-type-reference');

      fireEvent.change(input, { target: { value: 'order-1' } });
      await settle();
      expect(stored()).toEqual({ typeId: 'order', key: 'order-1' });
      expect(screen.queryByTestId('field-error')).toBeNull();

      await leave(input);
      await expectError('Key missing');
    });
  });

  describe('Nested', () => {
    const attributes = [
      { name: 'title', type: 'String' },
      { name: 'quantity', type: 'Number' },
    ];

    it('writes each value of the nested attributes under its own index', async () => {
      renderInput(
        { type: 'Nested', attributes },
        {
          initial: [
            { name: 'title', value: 'Shirt' },
            { name: 'quantity', value: 2 },
          ],
        }
      );
      const title = screen.getByRole('textbox', { name: 'Title' });
      const quantity = screen.getByRole('textbox', { name: 'Quantity' });
      expect(title).toHaveValue('Shirt');
      expect(quantity).toHaveValue('2');

      fireEvent.change(title, { target: { value: 'Hat' } });
      await settle();
      await focus(quantity);
      fireEvent.change(quantity, { target: { value: '5' } });
      await blur(quantity);
      await settle();

      expect(stored()).toEqual([
        { name: 'title', value: 'Hat' },
        { name: 'quantity', value: 5 },
      ]);
    });
  });

  describe('Object', () => {
    it('writes each attribute under its own name', async () => {
      renderInput(
        {
          type: 'Object',
          attributes: [
            { name: 'title', type: 'String' },
            { name: 'isActive', type: 'Boolean' },
          ],
        },
        { initial: { title: 'Shirt', isActive: false } }
      );

      fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), {
        target: { value: 'Hat' },
      });
      await settle();
      fireEvent.click(screen.getByRole('checkbox'));
      await settle();

      expect(stored()).toEqual({ title: 'Hat', isActive: true });
    });
  });
});

describe('AttributeField', () => {
  beforeAll(() => {
    Element.prototype.scrollIntoView = jest.fn();
  });

  it('labels the input with the start case of the title', () => {
    renderInForm(
      <AttributeField
        type="String"
        title="productName"
        name={FIELD}
        isRequired
      />,
      { initial: '' }
    );

    // The label above the input, with the mark of a required attribute.
    expect(
      screen.getByText('Product Name', { selector: 'span' })
    ).toBeInTheDocument();
    expect(screen.getByText('*')).toBeInTheDocument();
    expect(
      screen.getByRole('textbox', { name: 'Product Name' })
    ).toBeInTheDocument();
  });

  it('shows the label of a localized enum in the data locale', () => {
    renderInForm(
      <AttributeField
        type="LocalizedEnum"
        title="size"
        name={FIELD}
        options={[{ value: 's', label: { en: 'Small', de: 'Klein' } }]}
      />,
      { initial: 's', dataLocale: 'de' }
    );

    expect(within(nativeSelect()).getByText('Klein')).toBeInTheDocument();
  });

  describe('as a set', () => {
    const renderSet = (initial: string[], isRequired = false) =>
      renderInForm(
        <AttributeField
          type="String"
          title="tag"
          name={FIELD}
          isSet
          isRequired={isRequired}
        />,
        { initial }
      );

    it('adds an empty item, and scrolls to it', async () => {
      renderSet(['a']);

      fireEvent.click(screen.getByTestId('add-attribute'));
      await settle();

      expect(stored()).toEqual(['a', '']);
      expect(screen.getAllByRole('textbox', { name: 'Tag' })).toHaveLength(2);
      await waitFor(() =>
        expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
          block: 'center',
        })
      );
    });

    it('writes each item under its index', async () => {
      renderSet(['a', 'b']);

      fireEvent.change(screen.getAllByRole('textbox', { name: 'Tag' })[1], {
        target: { value: 'c' },
      });
      await settle();

      expect(stored()).toEqual(['a', 'c']);
    });

    it('removes an item', async () => {
      renderSet(['a', 'b']);

      fireEvent.click(screen.getByTestId('remove-attribute-0'));
      await settle();

      expect(stored()).toEqual(['b']);
    });

    it('keeps the first item when the attribute is required', () => {
      renderSet(['a', 'b'], true);

      expect(screen.getByTestId('remove-attribute-0')).toBeDisabled();
      expect(screen.getByTestId('remove-attribute-1')).toBeEnabled();
    });
  });
});
