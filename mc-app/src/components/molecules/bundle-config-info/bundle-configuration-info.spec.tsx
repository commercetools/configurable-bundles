import { screen } from '@testing-library/react';
import { renderApplication } from '../../../test-utils';
import type { SchemaResponse } from '../../../hooks/use-schema/types';
import type { BundleFormikValues } from '../add-new-bundle-button';
import BundleConfigurationInfo from './bundle-configuration-info';

const schemaWith = (attributes: Record<string, unknown>[]) =>
  ({ value: { attributes } } as unknown as SchemaResponse);

const valuesWith = (bundleConfiguration: Record<string, unknown>) =>
  ({ bundleConfiguration } as unknown as BundleFormikValues);

describe('BundleConfigurationInfo', () => {
  it('shows nothing without a schema', () => {
    const { container } = renderApplication(
      <BundleConfigurationInfo values={valuesWith({ title: 'Shirt' })} />,
      {}
    );
    expect(container).not.toHaveTextContent('Shirt');
  });

  it('shows the key of each value in start case, and leaves out what is empty', () => {
    renderApplication(
      <BundleConfigurationInfo
        schema={schemaWith([])}
        values={valuesWith({
          productName: 'Shirt',
          quantity: 2,
          isActive: false,
          description: '',
          notes: null,
          tags: [],
        })}
      />,
      {}
    );

    expect(screen.getByText('Product Name:')).toBeInTheDocument();
    expect(screen.getByText('Quantity:')).toBeInTheDocument();
    expect(screen.getByText('Is Active:')).toBeInTheDocument();
    expect(screen.getByText(/Shirt/)).toBeInTheDocument();
    expect(screen.queryByText('Description:')).toBeNull();
    expect(screen.queryByText('Notes:')).toBeNull();
    expect(screen.queryByText('Tags:')).toBeNull();
  });

  it('shows a nested object under its key, and a list with one block per item', () => {
    renderApplication(
      <BundleConfigurationInfo
        schema={schemaWith([])}
        values={valuesWith({
          price: { amount: '9.99', currencyCode: 'EUR' },
          items: [{ name: 'Hat' }, { name: '' }, { name: 'Scarf' }],
        })}
      />,
      {}
    );

    expect(screen.getByText('Price:')).toBeInTheDocument();
    expect(screen.getByText('Amount:')).toBeInTheDocument();
    expect(screen.getByText(/9\.99/)).toBeInTheDocument();
    expect(screen.getByText('Currency Code:')).toBeInTheDocument();

    // The item without a value is left out.
    expect(screen.getByText('Items:')).toBeInTheDocument();
    expect(screen.getAllByText('Name:')).toHaveLength(2);
    expect(screen.getByText(/Hat/)).toBeInTheDocument();
    expect(screen.getByText(/Scarf/)).toBeInTheDocument();
  });

  it.each([
    ['a date', '2024-01-31', /Start: \d{1,2}\/\d{1,2}\/2024$/],
    [
      'a date time',
      '2024-01-31T10:30:00.000Z',
      /Start: \d{1,2}\/\d{1,2}\/2024, \d{1,2}:\d{2} (AM|PM) \S+$/,
    ],
  ])('shows %s formatted', (_name, start, format) => {
    const { container } = renderApplication(
      <BundleConfigurationInfo
        schema={schemaWith([])}
        values={valuesWith({ start })}
      />,
      {}
    );

    // The day depends on the time zone of the machine, the format does not.
    expect(container).toHaveTextContent(format);
  });

  it('shows only the attributes the schema displays', () => {
    renderApplication(
      <BundleConfigurationInfo
        schema={schemaWith([
          { name: 'title', type: 'String', display: true },
          { name: 'secret', type: 'String' },
        ])}
        values={valuesWith({ title: 'Shirt', secret: 'hidden' })}
      />,
      {}
    );

    expect(screen.getByText('Title:')).toBeInTheDocument();
    expect(screen.queryByText('Secret:')).toBeNull();
  });
});
