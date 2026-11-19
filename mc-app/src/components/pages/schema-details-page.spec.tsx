import { screen } from '@testing-library/react';
import { renderApplication } from '../../test-utils';
import { SchemaDetailsPage } from './schema-details-page';

const mockGetSchema = jest.fn();

jest.mock('react-router', () => ({
  ...jest.requireActual('react-router'),
  useParams: () => ({ id: 'my-schema' }),
}));

jest.mock('../../hooks/use-schema', () => ({
  useSchema: () => ({ getSchema: mockGetSchema }),
}));

jest.mock('../organisms/schema-details', () => ({
  __esModule: true,
  default: ({ schema }: { schema: { key: string } }) =>
    require('react').createElement('p', null, `Details of ${schema.key}`),
}));

describe('SchemaDetailsPage', () => {
  it('shows a loading message, then the details of the schema', async () => {
    let resolveSchema: (schema: unknown) => void = () => undefined;
    mockGetSchema.mockReturnValue(
      new Promise((resolve) => {
        resolveSchema = resolve;
      })
    );
    renderApplication(<SchemaDetailsPage />, {});

    expect(await screen.findByText('Loading schema...')).toBeInTheDocument();
    expect(mockGetSchema).toHaveBeenCalledWith('my-schema');

    resolveSchema({ key: 'my-schema' });

    expect(await screen.findByText('Details of my-schema')).toBeInTheDocument();
    expect(screen.queryByText('Loading schema...')).not.toBeInTheDocument();
  });
});
