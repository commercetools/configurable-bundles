import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Formik, useFormikContext } from 'formik';
import { renderApplication } from '../../../test-utils';
import { TYPES } from '../../../utils/contants';
import type { AttributeValue } from '../../../hooks/use-schema/types';
import AttributeGroup from './attribute-group';

type FormValues = { attributes: AttributeValue[] };

const baseAttribute = {
  name: 'color',
  type: TYPES.String,
} as unknown as AttributeValue;

/** Renders the attribute like the schema form does, and shows what Formik holds. */
const Harness = ({ isFirstLevel = true }: { isFirstLevel?: boolean }) => {
  const { values } = useFormikContext<FormValues>();
  return (
    <>
      <AttributeGroup
        name="attributes.0"
        value={values.attributes[0]}
        remove={jest.fn()}
        isFirstLevel={isFirstLevel}
      />
      <pre data-testid="values">{JSON.stringify(values.attributes[0])}</pre>
    </>
  );
};

const renderGroup = (
  attribute: Record<string, unknown> = {},
  languages: string[] = ['en', 'de']
) =>
  renderApplication(
    <Formik<FormValues>
      initialValues={{
        attributes: [{ ...baseAttribute, ...attribute } as AttributeValue],
      }}
      onSubmit={jest.fn()}
    >
      <Harness />
    </Formik>,
    { project: { key: 'test-project', languages } }
  );

/** What Formik holds for the attribute right now. */
const stored = () =>
  JSON.parse(screen.getByTestId('values').textContent ?? 'null');

/**
 * Formik validates after every change, and that finishes after the event. Waiting for the next
 * query drains it outside of `act`, where it does no harm (a state update after the spec ended
 * would fail it).
 */
const interact = async (action: () => void) => {
  action();
  await screen.findByTestId('values');
};

/* eslint-disable testing-library/no-node-access */
/** Picks an option of the (Nimbus) select with the given form field name, like a user does. */
const choose = async (fieldName: string, optionName: string) => {
  const root = document
    .querySelector(`select[name="${fieldName}"]`)
    ?.closest('.nimbus-select__root') as HTMLElement;
  fireEvent.click(within(root).getByRole('button'));
  const option = await screen.findByRole('option', { name: optionName });
  await interact(() => fireEvent.click(option));
};
/* eslint-enable testing-library/no-node-access */

const checkbox = (name: string) =>
  screen.getByRole('checkbox', { name }) as HTMLInputElement;

const typeInto = (element: HTMLElement, value: string) =>
  interact(() => fireEvent.change(element, { target: { value } }));

describe('AttributeGroup', () => {
  describe('name and type', () => {
    it('writes the name the user types', async () => {
      renderGroup();

      await typeInto(await screen.findByDisplayValue('color'), 'size');

      expect(stored()).toEqual({ name: 'size', type: 'String' });
    });

    it('only writes the type for a type without sub-forms', async () => {
      renderGroup();
      await screen.findByDisplayValue('color');

      await choose('attributes.0.type', 'Boolean');

      expect(stored()).toEqual({ name: 'color', type: 'Boolean' });
    });

    it('seeds one empty attribute for the type Object', async () => {
      renderGroup();
      await screen.findByDisplayValue('color');

      await choose('attributes.0.type', 'Object');

      expect(stored()).toEqual({
        name: 'color',
        type: 'Object',
        attributes: [{ name: '', type: '', set: false, required: false }],
      });
      expect(screen.getByTestId('add-attribute')).toBeInTheDocument();
    });

    it('seeds the reference for the type Reference', async () => {
      renderGroup();
      await screen.findByDisplayValue('color');

      await choose('attributes.0.type', 'Reference');

      expect(stored()).toEqual({
        name: 'color',
        type: 'Reference',
        reference: { by: 'id', type: '' },
      });
      expect(
        screen.getByText(
          'Reference by key does not support reference expansion.'
        )
      ).toBeInTheDocument();
    });

    it('seeds one empty option for the type Enum', async () => {
      renderGroup();
      await screen.findByDisplayValue('color');

      await choose('attributes.0.type', 'List (enum)');

      expect(stored()).toEqual({
        name: 'color',
        type: 'Enum',
        enum: [{ value: '', label: '' }],
      });
      expect(screen.getByTestId('option-value-0')).toBeInTheDocument();
    });

    it('seeds one option with an empty label per language for the type Localized List', async () => {
      renderGroup({}, ['en', 'de']);
      await screen.findByDisplayValue('color');

      await choose('attributes.0.type', 'Localized List (enum)');

      expect(stored()).toEqual({
        name: 'color',
        type: 'LocalizedEnum',
        lenum: [{ value: '', label: { en: '', de: '' } }],
      });
      expect(screen.getByTestId('option-label-0-en')).toBeInTheDocument();
      expect(screen.getByTestId('option-label-0-de')).toBeInTheDocument();
    });
  });

  describe('required, set and display as tab', () => {
    it('stores real booleans in the checkbox fields, also when the field was never set', async () => {
      renderGroup();
      await screen.findByDisplayValue('color');
      expect(stored()).not.toHaveProperty('required');

      await interact(() => fireEvent.click(checkbox('Required')));
      expect(stored().required).toBe(true);

      await interact(() => fireEvent.click(checkbox('Required')));
      expect(stored().required).toBe(false);
    });

    it('keeps the boolean when the attribute was loaded with one', async () => {
      renderGroup({ required: false, set: true });
      await screen.findByDisplayValue('color');
      expect(checkbox('Set')).toBeChecked();

      await interact(() => fireEvent.click(checkbox('Set')));
      expect(stored().set).toBe(false);

      await interact(() => fireEvent.click(checkbox('Required')));
      expect(stored().required).toBe(true);
    });

    it('offers "Display as Tab" only for a set or an object, and stores a boolean', async () => {
      renderGroup();
      await screen.findByDisplayValue('color');
      expect(
        screen.queryByRole('checkbox', { name: 'Display as Tab' })
      ).not.toBeInTheDocument();

      await interact(() => fireEvent.click(checkbox('Set')));
      expect(stored().set).toBe(true);

      await interact(() => fireEvent.click(checkbox('Display as Tab')));
      expect(stored().displayTab).toBe(true);
    });

    it('can not make a boolean or an object required', async () => {
      renderGroup({ type: TYPES.Boolean });
      await screen.findByDisplayValue('color');

      expect(checkbox('Required')).toBeDisabled();

      await choose('attributes.0.type', 'Text');
      await waitFor(() => expect(checkbox('Required')).toBeEnabled());
    });

    it('stores the "Display set as" mode of a set', async () => {
      renderGroup({ set: true });
      await screen.findByDisplayValue('color');

      await choose('attributes.0.arrayDisplayMode', 'Checkbox');

      expect(stored().arrayDisplayMode).toBe('checkbox');
    });
  });

  describe('reference', () => {
    const reference = { by: 'id', type: '' };

    it('stores what is picked for "Reference By" and "Type of Reference"', async () => {
      renderGroup({ type: TYPES.Reference, reference });
      await screen.findByDisplayValue('color');

      await choose('attributes.0.reference.by', 'key');
      await choose('attributes.0.reference.type', 'category');

      expect(stored().reference).toEqual({ by: 'key', type: 'category' });
    });

    it('offers the product display mode for a set of product references only', async () => {
      renderGroup({
        type: TYPES.Reference,
        set: true,
        reference: { by: 'id', type: 'category' },
      });
      await screen.findByDisplayValue('color');
      expect(
        screen.queryByRole('button', { name: /Select display mode/ })
      ).not.toBeInTheDocument();

      await choose('attributes.0.reference.type', 'product');
      await choose('attributes.0.productRefDisplayMode', 'List');

      expect(stored().productRefDisplayMode).toBe('list');
    });
  });

  describe('enum options', () => {
    const enumAttribute = {
      type: TYPES.Enum,
      enum: [{ value: '', label: '' }],
    };

    it('writes the key and the label of an option', async () => {
      renderGroup(enumAttribute);

      await typeInto(await screen.findByTestId('option-value-0'), 'red');
      await typeInto(screen.getByTestId('option-label-0'), 'Red');

      expect(stored().enum).toEqual([{ value: 'red', label: 'Red' }]);
    });

    it('adds and removes options, and keeps the last one', async () => {
      renderGroup(enumAttribute);
      const remove = (index: number) =>
        screen.getByTestId(`remove-enum-option-${index}`);
      expect(await screen.findByTestId('remove-enum-option-0')).toBeDisabled();

      await interact(() =>
        fireEvent.click(screen.getByTestId('add-enum-option'))
      );
      expect(stored().enum).toEqual([
        { value: '', label: '' },
        { value: '', label: '' },
      ]);
      expect(remove(0)).toBeEnabled();

      await typeInto(screen.getByTestId('option-value-1'), 'blue');
      await interact(() => fireEvent.click(remove(0)));

      expect(stored().enum).toEqual([{ value: 'blue', label: '' }]);
      expect(screen.getByTestId('remove-enum-option-0')).toBeDisabled();
    });

    it('shows the error of an option once its field was left', async () => {
      renderApplication(
        <Formik<FormValues>
          initialValues={{
            attributes: [
              { ...baseAttribute, ...enumAttribute } as AttributeValue,
            ],
          }}
          validate={() => ({
            attributes: [{ enum: [{ value: 'This field is required.' }] }],
          })}
          onSubmit={jest.fn()}
        >
          <Harness />
        </Formik>,
        {}
      );
      const input = await screen.findByTestId('option-value-0');
      expect(screen.queryByTestId('option-value-error-0')).toBeNull();

      await interact(() => fireEvent.blur(input));

      expect(
        await screen.findByTestId('option-value-error-0')
      ).toHaveTextContent('This field is required.');
      expect(input).toBeInvalid();
    });
  });

  describe('localized enum options', () => {
    const lenumAttribute = {
      type: TYPES.LocalizedEnum,
      lenum: [{ value: '', label: { en: '', de: '' } }],
    };

    it('writes the key and the label of each language', async () => {
      renderGroup(lenumAttribute, ['en', 'de']);

      await typeInto(await screen.findByTestId('option-value-0'), 'red');
      await typeInto(screen.getByTestId('option-label-0-en'), 'Red');
      await typeInto(screen.getByTestId('option-label-0-de'), 'Rot');

      expect(stored().lenum).toEqual([
        { value: 'red', label: { en: 'Red', de: 'Rot' } },
      ]);
    });

    it('adds an option with an empty label per language, and removes one', async () => {
      renderGroup(lenumAttribute, ['en', 'de']);
      await screen.findByTestId('option-value-0');

      await interact(() =>
        fireEvent.click(screen.getByTestId('add-enum-option'))
      );
      expect(stored().lenum).toEqual([
        { value: '', label: { en: '', de: '' } },
        { value: '', label: { en: '', de: '' } },
      ]);

      await typeInto(screen.getByTestId('option-label-1-de'), 'Blau');
      await interact(() =>
        fireEvent.click(screen.getByTestId('remove-enum-option-0'))
      );

      expect(stored().lenum).toEqual([
        { value: '', label: { en: '', de: 'Blau' } },
      ]);
    });
  });

  describe('object attributes', () => {
    it('edits and adds the nested attributes under the same paths', async () => {
      renderGroup({
        type: TYPES.Object,
        attributes: [
          { name: 'width', type: 'Number', set: false, required: false },
        ],
      });
      await typeInto(await screen.findByDisplayValue('width'), 'height');
      expect(stored().attributes[0].name).toBe('height');

      await interact(() =>
        fireEvent.click(screen.getByTestId('add-attribute'))
      );

      expect(stored().attributes).toEqual([
        { name: 'height', type: 'Number', set: false, required: false },
        { name: '', type: '', set: false, required: false },
      ]);
    });
  });
});
