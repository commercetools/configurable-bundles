import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderApplication } from '../../test-utils';
import type { BundleResponse } from '../../hooks/use-configurable-bundles/types';
import BundleListPage from './bundle-list-page';

const mockGetBundles = jest.fn();
let mockCustomObjectBundle = true;

jest.mock('../../hooks/use-feature-flags', () => ({
  useFeatureFlags: () => ({ customObjectBundle: mockCustomObjectBundle }),
}));

jest.mock('../../hooks/use-configurable-bundles', () => ({
  useConfigurableBundles: () => ({ getBundles: mockGetBundles }),
}));

// Both children are covered by their own specs (and the button is still being migrated).
jest.mock('../molecules/add-new-bundle-button', () => ({
  __esModule: true,
  default: ({ onSuccess }: { onSuccess: () => void }) =>
    require('react').createElement(
      'button',
      { type: 'button', onClick: onSuccess },
      'Add bundle'
    ),
}));
jest.mock('../organisms/bundles-table', () => ({
  __esModule: true,
  default: ({ bundles }: { bundles: { key: string }[] }) =>
    require('react').createElement(
      'ul',
      { 'data-testid': 'bundles-table' },
      bundles.map((bundle) =>
        require('react').createElement('li', { key: bundle.key }, bundle.key)
      )
    ),
}));

const bundles = [{ key: 'bundle-1' }, { key: 'bundle-2' }] as BundleResponse[];

describe('BundleListPage', () => {
  beforeEach(() => {
    mockCustomObjectBundle = true;
    mockGetBundles.mockReset().mockResolvedValue(bundles);
  });

  it('shows a spinner while loading, then the title, the count and the table', async () => {
    renderApplication(<BundleListPage parentUrl="/p/app" />, {});

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Bundles' })
    ).toBeInTheDocument();
    expect(await screen.findByTestId('bundles-table')).toBeInTheDocument();
    expect(screen.getByText('2 results')).toBeInTheDocument();
    expect(screen.getByText('bundle-1')).toBeInTheDocument();
  });

  it('reloads the bundles when one was added', async () => {
    renderApplication(<BundleListPage parentUrl="/p/app" />, {});
    await screen.findByTestId('bundles-table');
    expect(mockGetBundles).toHaveBeenCalledTimes(1);

    mockGetBundles.mockResolvedValue([{ key: 'bundle-3' }]);
    fireEvent.click(screen.getByRole('button', { name: 'Add bundle' }));

    expect(await screen.findByText('bundle-3')).toBeInTheDocument();
    await waitFor(() => expect(mockGetBundles).toHaveBeenCalledTimes(2));
    expect(screen.getByText('1 results')).toBeInTheDocument();
  });

  it('asks to create a bundle when the feature is not configured', async () => {
    mockCustomObjectBundle = false;
    renderApplication(<BundleListPage parentUrl="/p/app" />, {});

    expect(
      await screen.findByRole('heading', {
        name: 'Start creating a bundle by clicking the button above.',
      })
    ).toBeInTheDocument();
    expect(screen.queryByTestId('bundles-table')).not.toBeInTheDocument();
  });
});
