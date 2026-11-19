import { fireEvent, screen } from '@testing-library/react';
import { Formik, useFormikContext } from 'formik';
import { renderApplication } from '../../../test-utils';
import type { SchemaResponse } from '../../../hooks/use-schema/types';
import CustomObjectDetails from '../bundle-configuratiom-details';
import CustomObjectForm from './custom-object-form';

type Values = { bundleConfiguration: Record<string, unknown> };

const schemaWith = (attributes: Record<string, unknown>[]) =>
  ({ value: { attributes } } as unknown as SchemaResponse);

const Harness = ({
  schema,
  Form = CustomObjectForm,
}: {
  schema: SchemaResponse;
  Form?: typeof CustomObjectForm;
}) => {
  const { values, touched, errors, handleChange, handleBlur } =
    useFormikContext<Values>();
  return (
    <>
      <Form
        schema={schema}
        values={values}
        name="bundleConfiguration"
        touched={touched}
        errors={errors}
        handleChange={handleChange}
        handleBlur={handleBlur}
      />
      <pre data-testid="values">
        {JSON.stringify(values.bundleConfiguration)}
      </pre>
    </>
  );
};

const renderForm = (
  schema: SchemaResponse,
  bundleConfiguration: Record<string, unknown>,
  Form?: typeof CustomObjectForm
) =>
  renderApplication(
    <Formik<Values>
      initialValues={{ bundleConfiguration }}
      onSubmit={jest.fn()}
    >
      <Harness schema={schema} Form={Form} />
    </Formik>,
    {}
  );

const stored = () =>
  JSON.parse(screen.getByTestId('values').textContent ?? '{}');

/** Formik validates after every change, and finishes after the event: waiting for the next
 * query drains it. */
const settle = () => screen.findByTestId('values');

describe('CustomObjectForm', () => {
  it('shows the attributes in a panel that is open, and writes them under the name of the form', async () => {
    renderForm(
      schemaWith([
        { name: 'title', type: 'String' },
        { name: 'quantity', type: 'Number' },
      ]),
      { title: 'Shirt', quantity: 2 }
    );

    expect(screen.getByText('Attributes information')).toBeInTheDocument();
    const title = screen.getByRole('textbox', { name: 'Title' });
    expect(title).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Quantity' })).toBeVisible();

    fireEvent.change(title, { target: { value: 'Hat' } });
    await settle();

    expect(stored()).toEqual({ title: 'Hat', quantity: 2 });
  });

  it('shows nothing when the schema has no attributes', () => {
    renderForm(schemaWith([]), {});
    expect(screen.queryByText('Attributes information')).toBeNull();
  });

  describe('with attributes that have a tab', () => {
    const schema = schemaWith([
      { name: 'title', type: 'String' },
      { name: 'extras', type: 'String', displayTab: true },
      { name: 'notes', type: 'String', displayTab: true },
    ]);
    const values = { title: 'Shirt', extras: 'Gift wrap', notes: 'Fragile' };

    it('starts on the generic attributes', () => {
      renderForm(schema, values);

      expect(screen.getByText('Generic Attributes')).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Title' })).toBeVisible();
      expect(screen.queryByRole('textbox', { name: 'Extras' })).toBeNull();
      expect(screen.queryByRole('textbox', { name: 'Notes' })).toBeNull();
    });

    it('shows the attribute of the tab that was selected, and writes it', async () => {
      renderForm(schema, values);

      fireEvent.click(screen.getByText('Extras'));
      const extras = await screen.findByRole('textbox', { name: 'Extras' });
      expect(screen.queryByRole('textbox', { name: 'Title' })).toBeNull();
      expect(screen.queryByRole('textbox', { name: 'Notes' })).toBeNull();

      fireEvent.change(extras, { target: { value: 'Ribbon' } });
      await settle();
      expect(stored()).toEqual({ ...values, extras: 'Ribbon' });

      fireEvent.click(screen.getByText('Generic Attributes'));
      expect(await screen.findByRole('textbox', { name: 'Title' })).toHaveValue(
        'Shirt'
      );
    });
  });

  describe('inside the details of a custom object', () => {
    // The details fill in the attributes a saved object does not have yet (a schema that grew).
    it('shows an input for each attribute the saved value lacks, and writes to it', async () => {
      renderForm(
        schemaWith([
          { name: 'title', type: 'LocalizedString' },
          { name: 'price', type: 'LocalizedMoney' },
          { name: 'tags', type: 'String', set: true },
          { name: 'size', type: 'Money' },
        ]),
        {},
        CustomObjectDetails as unknown as typeof CustomObjectForm
      );

      expect(screen.getByRole('textbox', { name: 'EN' })).toBeVisible();
      expect(screen.getByRole('textbox', { name: /EUR/ })).toBeVisible();
      expect(screen.getByRole('textbox', { name: 'Tags' })).toBeVisible();

      fireEvent.change(screen.getByRole('textbox', { name: 'EN' }), {
        target: { value: 'Hat' },
      });
      await settle();
      // The other attributes are in the form as well, with the empty values the details made.
      expect(stored()).toEqual({
        title: { de: '', 'en-GB': '', en: 'Hat' },
        price: {
          EUR: { amount: '', currencyCode: 'EUR' },
          GBP: { amount: '', currencyCode: 'GBP' },
        },
        tags: [''],
        size: { amount: '', currencyCode: 'EUR' },
      });
    });
  });
});
