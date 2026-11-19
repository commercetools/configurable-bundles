import { fireEvent, screen } from '@testing-library/react';
import { Formik, useFormikContext } from 'formik';
import { renderApplication } from '../../../test-utils';
import type { SchemaFormValues } from '../schema-details';
import { SchemaConfiguration } from '.';

// The reference search and the custom type field query the Merchant Center, and have their own
// specs. These stand-ins show what the configuration hands to them.
const mockStandIn = (label: string, name: string) =>
  require('react').createElement('div', null, `${label} ${name}`);

jest.mock('../reference-input', () => ({
  __esModule: true,
  default: ({ name }: { name: string }) => mockStandIn('Reference input', name),
}));
jest.mock('./custom-field-reference-input', () => ({
  CustomFieldReferenceInput: ({ name }: { name: string }) =>
    mockStandIn('Custom field input', name),
}));

const Harness = () => {
  const { values } = useFormikContext<SchemaFormValues>();
  return (
    <>
      <SchemaConfiguration />
      <pre data-testid="values">{JSON.stringify(values)}</pre>
    </>
  );
};

const renderConfiguration = (initialValues: SchemaFormValues) =>
  renderApplication(
    <Formik<SchemaFormValues>
      initialValues={initialValues}
      onSubmit={jest.fn()}
    >
      <Harness />
    </Formik>,
    {}
  );

/** Formik validates after every change, and finishes after the event: waiting for the next
 * query drains it, outside of `act` (a state update after the spec ends would fail it). */
const settle = () => screen.findByTestId('values');

const stored = () =>
  JSON.parse(screen.getByTestId('values').textContent ?? 'null');

describe('SchemaConfiguration', () => {
  it('shows the key as read-only, and writes the name', async () => {
    renderConfiguration({ key: 'my-schema', name: 'Old' });

    expect(await screen.findByDisplayValue('my-schema')).toHaveAttribute(
      'readonly'
    );
    fireEvent.change(screen.getByDisplayValue('Old'), {
      target: { value: 'New' },
    });
    await settle();

    expect(stored()).toEqual({ key: 'my-schema', name: 'New' });
  });

  it('offers the custom type and field only once an add to cart configuration is picked', async () => {
    renderConfiguration({ key: 'my-schema' });
    await screen.findByDisplayValue('my-schema');
    expect(screen.queryByText(/Reference input/)).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Add to Cart Configuration/ })
    );
    const [option] = await screen.findAllByRole('option');
    fireEvent.click(option);
    await settle();

    expect(stored().addToCartConfiguration.type).toEqual(expect.any(String));
    expect(
      screen.getByText('Reference input addToCartConfiguration.customType')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Custom field input addToCartConfiguration.customTypeField'
      )
    ).toBeInTheDocument();
  });
});
