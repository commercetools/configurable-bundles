import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { renderApplication } from '../../../test-utils';
import AddNewProductButton from './add-new-product-button';

const mockCreateProduct = jest.fn();
const mockGetProductTypeAttributeDefinitions = jest.fn();
const mockShowNotification = jest.fn();

jest.mock('../../../hooks/use-product-connector', () => ({
  useProductUpdater: () => ({ createProduct: mockCreateProduct }),
}));

jest.mock('../../../hooks/use-product-type-connector', () => ({
  useProductTypeConnector: () => ({
    getProductTypeAttributeDefinitions: mockGetProductTypeAttributeDefinitions,
  }),
}));

jest.mock('@commercetools-frontend/actions-global', () => ({
  useShowNotification: () => mockShowNotification,
}));

// The form has its own fields and logic. Here it only needs to change the draft of the product.
jest.mock('../../molecules/product-form/create-product-form', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: ({
      setFieldValue,
    }: {
      setFieldValue: (field: string, value: unknown) => void;
    }) =>
      React.createElement(
        'button',
        {
          type: 'button',
          onClick: () => {
            setFieldValue('productDraft.key', 'bike');
            setFieldValue('productDraft.productType.id', 'pt-1');
          },
        },
        'Fill in the product'
      ),
  };
});

const createdProduct = {
  id: 'product-1',
  masterData: { current: { name: { en: 'Bike' } } },
};

const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));

const renderButton = async (
  props: Partial<React.ComponentProps<typeof AddNewProductButton>> = {}
) => {
  const setFieldValue = jest.fn();
  renderApplication(
    <AddNewProductButton
      name="reference"
      setFieldValue={setFieldValue}
      {...props}
    />,
    {}
  );
  return {
    setFieldValue,
    start: () =>
      fireEvent.click(
        screen.getByRole('button', { name: 'Start creating a product' })
      ),
    // Hidden from the accessibility tree while the confirmation is on top of it.
    drawer: () =>
      screen.queryByRole('dialog', { name: 'Create a product', hidden: true }),
    fill: () =>
      fireEvent.click(
        screen.getByRole('button', { name: 'Fill in the product' })
      ),
  };
};

describe('AddNewProductButton', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockGetProductTypeAttributeDefinitions.mockResolvedValue([]);
    mockCreateProduct.mockResolvedValue(createdProduct);
  });

  it('opens the drawer to create a product', async () => {
    const { start, drawer } = await renderButton();
    expect(drawer()).not.toBeInTheDocument();

    start();

    expect(
      await screen.findByRole('dialog', { name: 'Create a product' })
    ).toBeInTheDocument();
    expect(drawer()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  describe('unsaved changes', () => {
    it('closes right away when nothing was changed', async () => {
      const { start, drawer } = await renderButton();
      start();
      await screen.findByRole('dialog', { name: 'Create a product' });

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      await waitFor(() => expect(drawer()).not.toBeInTheDocument());
      expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
    });

    it('asks first when Cancel is pressed with changes, and keeps the drawer when the user goes back', async () => {
      const { start, drawer, fill } = await renderButton();
      start();
      await screen.findByRole('dialog', { name: 'Create a product' });
      fill();

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      const confirmation = await screen.findByRole('dialog', {
        name: 'Discard changes?',
      });
      expect(drawer()).toBeInTheDocument();

      fireEvent.click(
        within(confirmation).getByRole('button', { name: 'Cancel' })
      );

      await waitFor(() =>
        expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument()
      );
      expect(
        screen.getByRole('dialog', { name: 'Create a product' })
      ).toBeInTheDocument();
    });

    it('asks first when the drawer is closed with Escape', async () => {
      const { start, fill } = await renderButton();
      start();
      const drawer = await screen.findByRole('dialog', {
        name: 'Create a product',
      });
      fill();

      fireEvent.keyDown(drawer, { key: 'Escape' });
      fireEvent.keyUp(drawer, { key: 'Escape' });

      expect(await screen.findByText('Discard changes?')).toBeInTheDocument();
    });

    it('asks first when the drawer is closed with its close control', async () => {
      const { start, fill } = await renderButton();
      start();
      await screen.findByRole('dialog', { name: 'Create a product' });
      fill();

      fireEvent.click(screen.getByRole('button', { name: 'Close drawer' }));

      expect(await screen.findByText('Discard changes?')).toBeInTheDocument();
    });

    it('closes the drawer and drops the changes when the user confirms', async () => {
      const { start, drawer, fill } = await renderButton();
      start();
      await screen.findByRole('dialog', { name: 'Create a product' });
      fill();
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      await screen.findByText('Discard changes?');

      const confirmation = screen.getByRole('dialog', {
        name: 'Discard changes?',
      });
      fireEvent.click(
        within(confirmation).getByRole('button', { name: 'Confirm' })
      );

      await waitFor(() => expect(drawer()).not.toBeInTheDocument());
      expect(mockCreateProduct).not.toHaveBeenCalled();

      // Opened again, the form starts from scratch: nothing to confirm without new changes.
      start();
      await screen.findByRole('dialog', { name: 'Create a product' });
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      await waitFor(() => expect(drawer()).not.toBeInTheDocument());
      expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
    });
  });

  describe('creating the product', () => {
    it('cannot be confirmed before something was entered', async () => {
      const { start } = await renderButton();
      start();
      await screen.findByRole('dialog', { name: 'Create a product' });

      expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();
    });

    it('creates and publishes the product, then hands its id over and shows where to find it', async () => {
      const { start, drawer, fill, setFieldValue } = await renderButton();
      start();
      await screen.findByRole('dialog', { name: 'Create a product' });
      fill();

      fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }));

      await waitFor(() =>
        expect(setFieldValue).toHaveBeenCalledWith('reference', 'product-1')
      );
      expect(mockGetProductTypeAttributeDefinitions).toHaveBeenCalledWith(
        'pt-1'
      );
      expect(mockCreateProduct).toHaveBeenCalledWith(
        expect.objectContaining({
          key: 'bike',
          productType: { typeId: 'product-type', id: 'pt-1' },
          publish: true,
        })
      );
      expect(mockShowNotification).toHaveBeenCalledWith(
        expect.objectContaining({ text: 'Product created successfully' })
      );
      expect(
        await screen.findByText('Product created successfully!')
      ).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: /View product in a new tab: Bike/ })
      ).toHaveAttribute(
        'href',
        expect.stringMatching(/\/products\/product-1$/)
      );
      expect(drawer()).not.toBeInTheDocument();
    });

    it('shows only the link when the success message is minimal', async () => {
      const { start, fill } = await renderButton({
        hideSuccessMessage: true,
        showMinimalSuccessMessage: true,
      });
      start();
      await screen.findByRole('dialog', { name: 'Create a product' });
      fill();

      fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }));

      expect(
        await screen.findByRole('link', { name: /View product in a new tab/ })
      ).toBeInTheDocument();
      expect(
        screen.queryByText('Product created successfully!')
      ).not.toBeInTheDocument();
    });

    it('stays open and tells so when the product could not be created', async () => {
      mockCreateProduct.mockRejectedValue(new Error('Nope'));
      const { start, drawer, fill, setFieldValue } = await renderButton();
      start();
      await screen.findByRole('dialog', { name: 'Create a product' });
      fill();

      fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }));

      await waitFor(() =>
        expect(mockShowNotification).toHaveBeenCalledWith(
          expect.objectContaining({ text: 'Nope' })
        )
      );
      await settle();
      expect(setFieldValue).toHaveBeenCalledWith('reference', undefined);
      expect(drawer()).toBeInTheDocument();
    });
  });
});
