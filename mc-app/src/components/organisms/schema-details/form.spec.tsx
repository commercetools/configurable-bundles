import { fireEvent, screen } from '@testing-library/react';
import { Formik, useFormikContext } from 'formik';
import { renderApplication } from '../../../test-utils';
import type { SchemaFormValues } from '.';
import type { AttributeValue } from '../../../hooks/use-schema/types';
import Form from './form';

// The three sections of "General Information" have their own specs (and need the Merchant Center
// APIs). This spec is about the form around them: the panels and the list of attributes.
const mockStandIn = (label: string) =>
  require('react').createElement('div', null, label);

jest.mock('../schema-configuration', () => ({
  SchemaConfiguration: () => mockStandIn('Schema configuration'),
}));
jest.mock('../../molecules/target-product-types', () => ({
  __esModule: true,
  default: () => mockStandIn('Target product types'),
}));
jest.mock('../../molecules/bundle-ui-attributes', () => ({
  __esModule: true,
  default: () => mockStandIn('Bundle UI attributes'),
}));

const FormUnderTest = () => {
  const formik = useFormikContext<SchemaFormValues>();
  return (
    <>
      <Form {...formik} />
      <pre data-testid="values">{JSON.stringify(formik.values.attributes)}</pre>
    </>
  );
};

const renderForm = (attributes: SchemaFormValues['attributes']) =>
  renderApplication(
    <Formik<SchemaFormValues>
      initialValues={{ key: 'my-schema', attributes }}
      onSubmit={jest.fn()}
    >
      <FormUnderTest />
    </Formik>,
    { project: { key: 'test-project', languages: ['en'] } }
  );

/** Formik validates after every change, and finishes after the event: waiting for the next
 * query drains it, outside of `act` (a state update after the spec ends would fail it). */
const settle = () => screen.findByTestId('values');

const stored = () =>
  JSON.parse(screen.getByTestId('values').textContent ?? 'null');

const attribute = (name: string) =>
  ({
    name,
    type: 'String',
    set: false,
    required: false,
  } as unknown as AttributeValue);

describe('Form', () => {
  it('opens both panels', async () => {
    renderForm([attribute('color')]);

    expect(
      await screen.findByRole('button', { name: 'General Information' })
    ).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByRole('button', { name: 'Bundle schema fields' })
    ).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Schema configuration')).toBeInTheDocument();
    expect(screen.getByText('Target product types')).toBeInTheDocument();
    expect(screen.getByText('Bundle UI attributes')).toBeInTheDocument();
    expect(screen.getByDisplayValue('color')).toBeInTheDocument();
  });

  it('adds an attribute with the empty attribute as it was stored before', async () => {
    renderForm([attribute('color')]);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Add Attribute' })
    );
    await settle();

    expect(stored()).toEqual([
      attribute('color'),
      { name: '', type: 'Boolean', set: false, required: false },
    ]);
  });

  it('removes an attribute, but not the last one', async () => {
    renderForm([attribute('color'), attribute('size')]);
    expect(
      await screen.findAllByRole('button', { name: 'Remove Attribute' })
    ).toHaveLength(2);

    fireEvent.click(
      screen.getAllByRole('button', { name: 'Remove Attribute' })[0]
    );
    await settle();

    expect(stored()).toEqual([attribute('size')]);
    expect(
      screen.getByRole('button', { name: 'Remove Attribute' })
    ).toBeDisabled();
  });
});
