import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { renderApplication } from '../../test-utils';
import CreateNewSchemaPage from './create-new-schema-page';

const mockGoBack = jest.fn();
const mockCreateSchema = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useHistory: () => ({ goBack: mockGoBack }),
}));

jest.mock('../../hooks/use-schema', () => ({
  CONTAINER: 'bundle-schema',
  useSchema: () => ({ createScherma: mockCreateSchema }),
}));

// The real form owner is covered elsewhere. This fake hands over the same render props and lets a
// test make the form dirty and submit it.
jest.mock('../organisms/schema-details/schema-details-form', () => {
  const React = require('react');
  const FakeForm = ({
    onSubmit,
    initialValues,
    children,
  }: {
    onSubmit: (values: Record<string, unknown>) => unknown;
    initialValues: Record<string, unknown>;
    children: (formProps: Record<string, unknown>) => unknown;
  }) => {
    const [isDirty, setDirty] = React.useState(false);
    return children({
      formElements: React.createElement(
        'button',
        { type: 'button', onClick: () => setDirty(true) },
        'Edit something'
      ),
      values: initialValues,
      isDirty,
      isSubmitting: false,
      submitForm: () => onSubmit({ ...initialValues, name: 'New schema' }),
      handleReset: () => setDirty(false),
    });
  };
  return { __esModule: true, default: FakeForm };
});

const makeDirty = async () =>
  fireEvent.click(
    await screen.findByRole('button', { name: 'Edit something' })
  );

describe('CreateNewSchemaPage', () => {
  beforeEach(() => {
    mockGoBack.mockReset();
    mockCreateSchema.mockReset().mockResolvedValue(undefined);
  });

  it('creates the schema and goes back', async () => {
    renderApplication(<CreateNewSchemaPage />, {});

    expect(
      await screen.findByRole('heading', { name: 'Create new bundle schema' })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));

    await waitFor(() => expect(mockGoBack).toHaveBeenCalledTimes(1));
    expect(mockCreateSchema).toHaveBeenCalledTimes(1);
    expect(mockCreateSchema).toHaveBeenCalledWith({
      name: 'New schema',
      attributes: undefined,
    });
  });

  it('has no delete button', async () => {
    renderApplication(<CreateNewSchemaPage />, {});

    await screen.findByRole('button', { name: 'Create' });
    expect(
      screen.queryByRole('button', { name: 'Delete' })
    ).not.toBeInTheDocument();
  });

  it('goes back from Cancel without asking when nothing was entered', async () => {
    renderApplication(<CreateNewSchemaPage />, {});

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(mockGoBack).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
    expect(mockCreateSchema).not.toHaveBeenCalled();
  });

  it('asks to discard what was entered when closing with Cancel, and goes back once when confirmed', async () => {
    renderApplication(<CreateNewSchemaPage />, {});

    await makeDirty();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    const dialog = await screen.findByRole('dialog', {
      name: 'Discard changes?',
    });
    expect(mockGoBack).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm' }));

    await waitFor(() => expect(mockGoBack).toHaveBeenCalledTimes(1));
    expect(mockCreateSchema).not.toHaveBeenCalled();
  });

  it('asks to discard what was entered on Escape and on the back button', async () => {
    renderApplication(<CreateNewSchemaPage />, {});

    await makeDirty();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(await screen.findByText('Discard changes?')).toBeInTheDocument();

    const dialog = screen.getByRole('dialog', { name: 'Discard changes?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument()
    );

    fireEvent.click(
      screen.getByRole('button', { name: /^Go back to Schema Editor/ })
    );
    expect(await screen.findByText('Discard changes?')).toBeInTheDocument();
    expect(mockGoBack).not.toHaveBeenCalled();
  });
});
