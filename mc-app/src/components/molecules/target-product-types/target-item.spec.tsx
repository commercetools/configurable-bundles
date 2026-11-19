import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { Formik, useFormikContext } from 'formik';
import { renderApplication } from '../../../test-utils';
import type { SchemaFormValues } from '../../organisms/schema-details';
import TargetItem from './target-item';

const mockGetProductTypeAttributeDefinitions = jest.fn();

jest.mock('../../../hooks/use-product-type-connector', () => ({
  useProductTypeConnector: () => ({
    getProductTypeAttributeDefinitions: mockGetProductTypeAttributeDefinitions,
  }),
}));

// The product type search has its own spec. Here it only needs to hand over another product type.
jest.mock('../../organisms/reference-input', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: ({
      name,
      onChange,
    }: {
      name: string;
      onChange: (event: unknown) => void;
    }) =>
      React.createElement(
        'button',
        {
          type: 'button',
          onClick: () =>
            onChange({
              target: { name, value: { typeId: 'product-type', id: 'pt-2' } },
            }),
        },
        'Pick the second product type'
      ),
  };
});

const definitions = (...names: string[]) =>
  names.map((name) => ({ name })) as never;

const Harness = () => {
  const { values } = useFormikContext<SchemaFormValues>();
  return (
    <>
      <TargetItem
        index={0}
        value={values.targetProductTypes![0]}
        onRemove={jest.fn()}
      />
      <pre data-testid="values">
        {JSON.stringify(values.targetProductTypes)}
      </pre>
    </>
  );
};

const renderItem = (attribute = '') =>
  renderApplication(
    <Formik<SchemaFormValues>
      initialValues={{
        key: 'my-schema',
        targetProductTypes: [
          { productType: { typeId: 'product-type', id: 'pt-1' }, attribute },
        ],
      }}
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
  JSON.parse(screen.getByTestId('values').textContent ?? 'null')[0];

const attributeInput = () => screen.getByRole('combobox') as HTMLInputElement;

const openOptions = async () => {
  fireEvent.keyDown(attributeInput(), { key: 'ArrowDown' });
  await screen.findByRole('listbox');
};

describe('TargetItem', () => {
  beforeEach(() => {
    mockGetProductTypeAttributeDefinitions.mockReset();
  });

  it('lists the attributes of the product type and stores the picked name as a string', async () => {
    mockGetProductTypeAttributeDefinitions.mockResolvedValue(
      definitions('size', 'color')
    );
    renderItem();

    await waitFor(() =>
      expect(mockGetProductTypeAttributeDefinitions).toHaveBeenCalledWith(
        'pt-1'
      )
    );
    await openOptions();
    expect(
      screen.getAllByRole('option').map((option) => option.textContent)
    ).toEqual(['size', 'color']);

    fireEvent.click(screen.getByRole('option', { name: 'color' }));
    await settle();

    expect(stored()).toEqual({
      productType: { typeId: 'product-type', id: 'pt-1' },
      attribute: 'color',
    });
    expect(attributeInput()).toHaveValue('color');
  });

  it('shows the stored attribute even when the product type does not have it', async () => {
    mockGetProductTypeAttributeDefinitions.mockResolvedValue(
      definitions('size')
    );
    renderItem('legacy');

    expect(attributeInput()).toHaveValue('legacy');
    await waitFor(() =>
      expect(mockGetProductTypeAttributeDefinitions).toHaveBeenCalled()
    );
    await openOptions();
    expect(
      screen.getAllByRole('option').map((option) => option.textContent)
    ).toEqual(['legacy', 'size']);
  });

  it('writes an empty string when the attribute is cleared', async () => {
    mockGetProductTypeAttributeDefinitions.mockResolvedValue(
      definitions('size')
    );
    renderItem('size');
    await waitFor(() =>
      expect(mockGetProductTypeAttributeDefinitions).toHaveBeenCalled()
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    await settle();

    await waitFor(() => expect(stored().attribute).toBe(''));
  });

  it('ignores the attributes of a product type that was replaced while they were loading', async () => {
    let resolveFirst: (value: never) => void = () => {};
    mockGetProductTypeAttributeDefinitions.mockImplementation((id: string) =>
      id === 'pt-1'
        ? new Promise((resolve) => {
            resolveFirst = resolve;
          })
        : Promise.resolve(definitions('second'))
    );
    renderItem();
    await waitFor(() =>
      expect(mockGetProductTypeAttributeDefinitions).toHaveBeenCalledWith(
        'pt-1'
      )
    );

    // The second product type is picked, and its attributes arrive first.
    fireEvent.click(
      screen.getByRole('button', { name: 'Pick the second product type' })
    );
    await settle();
    await waitFor(() =>
      expect(mockGetProductTypeAttributeDefinitions).toHaveBeenCalledWith(
        'pt-2'
      )
    );
    await act(async () => {
      resolveFirst(definitions('first'));
    });

    await openOptions();
    expect(
      screen.getAllByRole('option').map((option) => option.textContent)
    ).toEqual(['second']);
  });
});
