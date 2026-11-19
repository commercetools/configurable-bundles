import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { renderApplication } from '../../../test-utils';
import SchemaModalPage from './schema-modal-page';

type Props = React.ComponentProps<typeof SchemaModalPage>;

const renderPage = (props: Partial<Props> = {}) => {
  const handlers = {
    onClose: jest.fn(),
    onSave: jest.fn(),
    onDelete: jest.fn(),
  };
  renderApplication(
    <SchemaModalPage
      title="Bundle schema details"
      isDirty={false}
      isSubmitting={false}
      {...handlers}
      {...props}
    >
      <p>Form elements</p>
    </SchemaModalPage>,
    {}
  );
  return handlers;
};

const pressEscape = async () =>
  fireEvent.keyDown(
    await screen.findByRole('dialog', { name: /Bundle schema details/ }),
    {
      key: 'Escape',
    }
  );
const pressBack = async () =>
  fireEvent.click(
    await screen.findByRole('button', { name: /^Go back to Schema Editor/ })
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

describe('SchemaModalPage', () => {
  it('renders the title, the form and the footer actions', async () => {
    renderPage({ saveLabel: 'Create', onDelete: undefined });

    expect(
      await screen.findByRole('heading', { name: 'Bundle schema details' })
    ).toBeInTheDocument();
    expect(screen.getByText('Form elements')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Delete' })
    ).not.toBeInTheDocument();
  });

  it('saves and deletes through the footer buttons', async () => {
    const { onSave, onDelete, onClose } = renderPage({ isDirty: true });

    fireEvent.click(await screen.findByRole('button', { name: 'Save' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('disables Save when told to', async () => {
    renderPage({ isSaveDisabled: true });

    expect(await screen.findByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('dismisses the discard confirmation with Escape without closing the page or asking again', async () => {
    const { onClose } = renderPage({ isDirty: true });

    await pressEscape();
    const dialog = await confirmationDialog();
    fireEvent.keyDown(dialog, { key: 'Escape' });

    await waitFor(() =>
      expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument()
    );
    // Give a stacked-overlay loop the chance to show itself.
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText('Form elements')).toBeInTheDocument();
  });

  describe.each(Object.entries(closeActions))(
    'closing with %s',
    (_name, close) => {
      it('closes straight away when there are no unsaved changes', async () => {
        const { onClose } = renderPage({ isDirty: false });

        await close();

        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
        expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
      });

      it('asks to discard the changes first when the form is dirty', async () => {
        const { onClose } = renderPage({ isDirty: true });

        await close();

        expect(await screen.findByText('Discard changes?')).toBeInTheDocument();
        expect(onClose).not.toHaveBeenCalled();
      });

      it('closes once after the discard is confirmed', async () => {
        const { onClose } = renderPage({ isDirty: true });

        await close();
        const dialog = await confirmationDialog();
        fireEvent.click(
          within(dialog).getByRole('button', { name: 'Confirm' })
        );

        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
        await waitFor(() =>
          expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument()
        );
      });

      it('stays open when the discard is declined', async () => {
        const { onClose } = renderPage({ isDirty: true });

        await close();
        const dialog = await confirmationDialog();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

        await waitFor(() =>
          expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument()
        );
        expect(onClose).not.toHaveBeenCalled();
        expect(screen.getByText('Form elements')).toBeInTheDocument();
      });
    }
  );
});
