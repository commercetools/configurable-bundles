import { screen } from '@testing-library/react';
import { renderApplication } from '../test-utils';
import SchemasRoute from './schemas.route';

const mockGetSchemas = jest.fn();

jest.mock('../hooks/use-feature-flags', () => ({
  useFeatureFlags: () => ({ customObjectBundle: true }),
}));

jest.mock('../hooks/use-schema', () => ({
  useSchema: () => ({ getSchemas: mockGetSchemas }),
}));

describe('SchemasRoute', () => {
  it('shows a loading message, then the list of schemas', async () => {
    let resolveSchemas: (schemas: unknown[]) => void = () => undefined;
    mockGetSchemas.mockReturnValue(
      new Promise((resolve) => {
        resolveSchemas = resolve;
      })
    );
    renderApplication(<SchemasRoute linkToWelcome="/p/app" />, {});

    expect(await screen.findByText('Loading schemas...')).toBeInTheDocument();

    resolveSchemas([
      { id: 'object-1', key: 'my-schema', value: { name: 'My name' } },
    ]);

    expect(await screen.findByText('my-schema')).toBeInTheDocument();
    expect(screen.getByText('My name')).toBeInTheDocument();
    expect(screen.queryByText('Loading schemas...')).not.toBeInTheDocument();
  });
});
