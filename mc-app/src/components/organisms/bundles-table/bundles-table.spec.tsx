import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { renderApplication } from '../../../test-utils';
import type { BundleResponse } from '../../../hooks/use-configurable-bundles/types';
import BundlesTable from '.';

const mockDeleteBundleObject = jest.fn();

jest.mock('../../../hooks/use-configurable-bundles', () => ({
  useConfigurableBundles: () => ({
    deleteBundleObject: mockDeleteBundleObject,
  }),
}));

// The real component resolves the product name through GraphQL.
jest.mock('../reference-input/reference-text', () => ({
  __esModule: true,
  default: ({ value }: { value: { id: string } }) =>
    require('react').createElement(
      'span',
      { 'data-testid': 'reference-text' },
      `Product ${value.id}`
    ),
}));

const bundles = [
  {
    id: 'object-1',
    createdAt: '2026-01-01T00:00:00.000Z',
    container: 'bundles',
    key: 'bundle-1',
    value: {
      mainProductReference: { id: 'product-1', typeId: 'product' },
      bundleType: { label: 'Fixed bundle' },
    },
  },
  {
    id: 'object-2',
    createdAt: '2026-01-02T00:00:00.000Z',
    container: 'bundles',
    key: 'bundle-2',
    value: {
      mainProductReference: { id: 'product-2', typeId: 'product' },
      bundleType: { label: 'Configurable bundle' },
    },
  },
] as unknown as BundleResponse[];

const PARENT_URL = '/test-project/configurable-bundles';
// DataTable waits about 300 ms after a click before it calls `onRowAction`.
const ROW_ACTION_DELAY_MS = 400;

// What a real click does to a table row, up to the point where the table decides to act on it.
const pressLikeAUser = (element: Element) => {
  fireEvent.pointerDown(element);
  fireEvent.mouseDown(element);
  fireEvent.pointerUp(element);
  fireEvent.mouseUp(element);
};

const wait = (ms: number) =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));

const renderTable = (
  props: Partial<React.ComponentProps<typeof BundlesTable>> = {}
) =>
  renderApplication(
    <BundlesTable parentUrl={PARENT_URL} bundles={bundles} {...props} />,
    { project: { key: 'test-project' } }
  );

describe('BundlesTable', () => {
  beforeEach(() => {
    mockDeleteBundleObject.mockReset();
    mockDeleteBundleObject.mockResolvedValue(undefined);
  });

  it('renders a row per bundle with the column headers', async () => {
    renderTable();

    expect(
      await screen.findByRole('columnheader', { name: 'Product' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Type' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'key' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Main Product' })
    ).toBeInTheDocument();

    expect(screen.getByText('bundle-1')).toBeInTheDocument();
    expect(screen.getByText('bundle-2')).toBeInTheDocument();
    expect(screen.getByText('Fixed bundle')).toBeInTheDocument();
    expect(screen.getByText('Configurable bundle')).toBeInTheDocument();
    expect(screen.getByText('Product product-1')).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: 'Delete bundle' })
    ).toHaveLength(2);
  });

  it('links the main product in a new tab', async () => {
    renderTable();

    const links = await screen.findAllByRole('link', {
      name: 'Open main product',
    });
    expect(links[0]).toHaveAttribute(
      'href',
      '/test-project/products/product-1'
    );
    expect(links[0]).toHaveAttribute('target', '_blank');
    expect(links[1]).toHaveAttribute(
      'href',
      '/test-project/products/product-2'
    );
  });

  it('shows a message when there are no bundles', async () => {
    renderTable({ bundles: [] });

    expect(await screen.findByText('No bundles found')).toBeInTheDocument();
  });

  it('opens the bundle when its row is pressed', async () => {
    const { history } = renderTable();

    pressLikeAUser(await screen.findByText('bundle-2'));

    await waitFor(() =>
      expect(history.location.pathname).toBe(`${PARENT_URL}/bundle/bundle-2`)
    );
  });

  it('opens the bundle when Enter is pressed on its row', async () => {
    const { history } = renderTable();

    const row = await screen.findByRole('row', { name: /bundle-1/ });
    fireEvent.keyDown(row, { key: 'Enter' });

    await waitFor(() =>
      expect(history.location.pathname).toBe(`${PARENT_URL}/bundle/bundle-1`)
    );
  });

  describe('the controls inside a row', () => {
    it('does not open the row when the delete button is pressed', async () => {
      const { history } = renderTable();
      const initialPath = history.location.pathname;

      const [deleteButton] = await screen.findAllByRole('button', {
        name: 'Delete bundle',
      });
      pressLikeAUser(deleteButton);
      fireEvent.click(deleteButton);

      // The dialog opens, which proves the press reached the button.
      expect(
        await screen.findByText(/Are you sure you want to delete this bundle/)
      ).toBeInTheDocument();
      await wait(ROW_ACTION_DELAY_MS);

      expect(history.location.pathname).toBe(initialPath);
    });

    it('does not open the row when the main product link is pressed', async () => {
      const { history } = renderTable();
      const initialPath = history.location.pathname;

      const [link] = await screen.findAllByRole('link', {
        name: 'Open main product',
      });
      // No `click`: jsdom does not implement following a link to a new tab.
      pressLikeAUser(link);
      await wait(ROW_ACTION_DELAY_MS);

      expect(history.location.pathname).toBe(initialPath);
    });
  });

  describe('deleting a bundle', () => {
    const openDeleteDialog = async (index: number) => {
      const buttons = await screen.findAllByRole('button', {
        name: 'Delete bundle',
      });
      fireEvent.click(buttons[index]);
      await screen.findByText(/Are you sure you want to delete this bundle/);
    };

    it('asks for confirmation before anything is deleted', async () => {
      renderTable();

      await openDeleteDialog(0);

      expect(
        screen.getByRole('button', { name: 'Confirm' })
      ).toBeInTheDocument();
      expect(mockDeleteBundleObject).not.toHaveBeenCalled();
    });

    it('deletes the chosen bundle once after confirming, then reloads', async () => {
      const onDeleted = jest.fn();
      renderTable({ onDeleted });

      await openDeleteDialog(1);
      fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

      await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
      expect(mockDeleteBundleObject).toHaveBeenCalledTimes(1);
      expect(mockDeleteBundleObject).toHaveBeenCalledWith('bundle-2');
      await waitFor(() =>
        expect(
          screen.queryByText(/Are you sure you want to delete this bundle/)
        ).not.toBeInTheDocument()
      );
    });

    it('deletes nothing when the dialog is cancelled', async () => {
      const onDeleted = jest.fn();
      renderTable({ onDeleted });

      await openDeleteDialog(0);
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      await waitFor(() =>
        expect(
          screen.queryByText(/Are you sure you want to delete this bundle/)
        ).not.toBeInTheDocument()
      );
      expect(mockDeleteBundleObject).not.toHaveBeenCalled();
      expect(onDeleted).not.toHaveBeenCalled();
    });

    it('does not delete the previous bundle after a cancelled dialog is reopened for another one', async () => {
      renderTable();

      await openDeleteDialog(0);
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      await waitFor(() =>
        expect(
          screen.queryByText(/Are you sure you want to delete this bundle/)
        ).not.toBeInTheDocument()
      );

      await openDeleteDialog(1);
      fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

      await waitFor(() =>
        expect(mockDeleteBundleObject).toHaveBeenCalledTimes(1)
      );
      expect(mockDeleteBundleObject).toHaveBeenCalledWith('bundle-2');
    });
  });
});
