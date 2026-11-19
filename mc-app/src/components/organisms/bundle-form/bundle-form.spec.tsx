import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { renderApplication } from '../../../test-utils';
import { BundleFormikValues } from '../../molecules/add-new-bundle-button';
import BundleForm from '.';

// The wizard steps have their own specs. Here the content is a single button that edits the form,
// which is all the guard needs: a form with unsaved changes.
jest.mock('../new-bundle/drawer-content', () => ({
  __esModule: true,
  default: ({
    currentStep,
    setFieldValue,
  }: {
    currentStep: number;
    setFieldValue: (field: string, value: unknown) => void;
  }) => {
    const React = jest.requireActual('react');
    return React.createElement(
      'div',
      null,
      React.createElement('p', null, `Current step: ${currentStep}`),
      React.createElement(
        'button',
        {
          type: 'button',
          onClick: () => setFieldValue('createProduct', true),
        },
        'Edit the bundle'
      )
    );
  },
}));

const initialValues: BundleFormikValues = {
  createProduct: false,
  selectProduct: true,
  mainProductReference: {},
};

const renderForm = (
  props: Partial<React.ComponentProps<typeof BundleForm>> = {}
) => {
  const closeModal = jest.fn();
  const onSubmit = jest.fn().mockResolvedValue(undefined);
  renderApplication(
    <BundleForm
      initialValues={initialValues}
      isModalOpen
      closeModal={closeModal}
      onSubmit={onSubmit}
      {...props}
    >
      <span>Form children</span>
    </BundleForm>,
    {}
  );
  return { closeModal, onSubmit };
};

const makeDirty = async () =>
  fireEvent.click(
    await screen.findByRole('button', { name: 'Edit the bundle' })
  );

const pressEscape = async () =>
  fireEvent.keyDown(
    await screen.findByRole('dialog', { name: /Add new bundle/ }),
    { key: 'Escape' }
  );
const pressBack = async () =>
  fireEvent.click(
    await screen.findByRole('button', { name: /^Go back to Bundles/ })
  );
const pressCancel = async () =>
  fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

const closeActions = {
  Escape: pressEscape,
  'the back button': pressBack,
  Cancel: pressCancel,
};

const confirmationDialog = () =>
  screen.findByRole('dialog', { name: 'Discard changes?' });

describe('BundleForm', () => {
  it('renders the children, the title and the first step', async () => {
    renderForm();

    expect(screen.getByText('Form children')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Add new bundle' })
    ).toBeInTheDocument();
    expect(screen.getByText('Current step: 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
  });

  it('opens an existing bundle on the related products step', async () => {
    renderForm({
      initialValues: {
        ...initialValues,
        mainProductReference: { id: 'product-1' },
      },
    });

    expect(
      await screen.findByRole('heading', { name: 'Edit bundle' })
    ).toBeInTheDocument();
    expect(await screen.findByText('Current step: 3')).toBeInTheDocument();
  });

  it('renders nothing of the page while the modal is closed', async () => {
    renderForm({ isModalOpen: false });

    expect(screen.getByText('Form children')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Add new bundle' })
    ).not.toBeInTheDocument();
  });

  describe('moving through the steps', () => {
    it('goes forward with Next and back with Back, and stops at the review step', async () => {
      renderForm();

      const next = await screen.findByRole('button', { name: 'Next' });
      fireEvent.click(next);
      expect(screen.getByText('Current step: 2')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Back' })).toBeEnabled();

      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(screen.getByText('Current step: 4')).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Next' })
      ).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Back' }));
      expect(screen.getByText('Current step: 3')).toBeInTheDocument();
    });

    it('only allows to confirm on the review step, when something changed', async () => {
      const { onSubmit } = renderForm();
      const confirm = await screen.findByRole('button', { name: 'Confirm' });
      expect(confirm).toBeDisabled();

      // Changed, but not on the review step yet.
      await makeDirty();
      await waitFor(() => expect(confirm).toBeDisabled());

      for (let step = 1; step < 4; step += 1) {
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      }
      expect(screen.getByText('Current step: 4')).toBeInTheDocument();
      await waitFor(() => expect(confirm).toBeEnabled());

      fireEvent.click(confirm);

      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
      expect(onSubmit.mock.calls[0][0]).toEqual({
        ...initialValues,
        createProduct: true,
      });
    });

    it('does not allow to confirm an untouched form on the review step', async () => {
      renderForm();
      await screen.findByRole('button', { name: 'Confirm' });

      for (let step = 1; step < 4; step += 1) {
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      }

      expect(screen.getByText('Current step: 4')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();
    });
  });

  describe.each(Object.entries(closeActions))(
    'closing with %s',
    (_name, close) => {
      it('closes straight away when there are no unsaved changes', async () => {
        const { closeModal } = renderForm();

        await close();

        await waitFor(() => expect(closeModal).toHaveBeenCalledTimes(1));
        expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
      });

      it('asks to discard the changes first when the form is dirty', async () => {
        const { closeModal } = renderForm();
        await makeDirty();

        await close();

        expect(await screen.findByText('Discard changes?')).toBeInTheDocument();
        expect(closeModal).not.toHaveBeenCalled();
      });

      it('closes once after the discard is confirmed', async () => {
        const { closeModal } = renderForm();
        await makeDirty();

        await close();
        const dialog = await confirmationDialog();
        fireEvent.click(
          within(dialog).getByRole('button', { name: 'Confirm' })
        );

        await waitFor(() => expect(closeModal).toHaveBeenCalledTimes(1));
        await waitFor(() =>
          expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument()
        );
      });

      it('stays open when the discard is declined', async () => {
        const { closeModal } = renderForm();
        await makeDirty();

        await close();
        const dialog = await confirmationDialog();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

        await waitFor(() =>
          expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument()
        );
        expect(closeModal).not.toHaveBeenCalled();
        expect(screen.getByText('Current step: 1')).toBeInTheDocument();
      });
    }
  );
});
