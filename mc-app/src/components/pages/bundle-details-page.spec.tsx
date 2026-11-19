import { screen } from '@testing-library/react';
import { renderApplicationWithRedux } from '../../test-utils';
import BundleDetailsPage from './bundle-details-page';

const mockGetBundle = jest.fn();

jest.mock('react-router', () => ({
  ...jest.requireActual('react-router'),
  useParams: () => ({ key: 'bundle-1' }),
}));

jest.mock('../../hooks/use-configurable-bundles', () => ({
  useConfigurableBundles: () => ({
    getBundle: mockGetBundle,
    updateBundle: jest.fn(),
  }),
}));

// The form is covered by its own spec (and is being migrated separately).
jest.mock('../organisms/bundle-form', () => ({
  __esModule: true,
  default: ({ initialValues }: { initialValues: { name?: string } }) =>
    require('react').createElement('p', null, `Form for ${initialValues.name}`),
}));

describe('BundleDetailsPage', () => {
  it('shows a loading message, then the form with the bundle', async () => {
    let resolveBundle: (bundle: unknown) => void = () => undefined;
    mockGetBundle.mockReturnValue(
      new Promise((resolve) => {
        resolveBundle = resolve;
      })
    );
    renderApplicationWithRedux(<BundleDetailsPage />, {});

    expect(
      await screen.findByText('Loading bundle details...')
    ).toBeInTheDocument();
    expect(mockGetBundle).toHaveBeenCalledWith('bundle-1');

    resolveBundle({ key: 'bundle-1', value: { name: 'My bundle' } });

    expect(await screen.findByText('Form for My bundle')).toBeInTheDocument();
  });

  it('says so when the bundle does not exist', async () => {
    mockGetBundle.mockResolvedValue(null);
    renderApplicationWithRedux(<BundleDetailsPage />, {});

    expect(await screen.findByText('Bundle not found')).toBeInTheDocument();
  });
});
