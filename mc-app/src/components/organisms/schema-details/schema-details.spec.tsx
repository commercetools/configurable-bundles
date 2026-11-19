import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { renderApplication } from '../../../test-utils';
import type { SchemaResponse } from '../../../hooks/use-schema/types';
import SchemaDetails from '.';

const mockGoBack = jest.fn();
const mockUpdateSchema = jest.fn();
const mockDeleteSchema = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useHistory: () => ({ goBack: mockGoBack }),
}));

jest.mock('../../../hooks/use-schema', () => ({
  CONTAINER: 'bundle-schema',
  useSchema: () => ({
    updateSchema: mockUpdateSchema,
    deleteSchema: mockDeleteSchema,
  }),
}));

// The real form owner (Formik, Yup, the whole attribute editor) is covered elsewhere. This fake
// hands over the same render props and lets a test make the form dirty and submit it.
jest.mock('./schema-details-form', () => {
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
    const [isSubmitting, setSubmitting] = React.useState(false);
    return children({
      formElements: React.createElement(
        'button',
        { type: 'button', onClick: () => setDirty(true) },
        'Edit something'
      ),
      values: initialValues,
      isDirty,
      isSubmitting,
      submitForm: async () => {
        setSubmitting(true);
        await onSubmit({ ...initialValues, name: 'Edited name' });
        setSubmitting(false);
      },
      handleReset: () => setDirty(false),
    });
  };
  return { __esModule: true, default: FakeForm };
});

const schema = {
  id: 'object-1',
  key: 'my-schema',
  value: { name: 'Old name', attributes: [] },
} as unknown as SchemaResponse;

const renderDetails = () =>
  renderApplication(<SchemaDetails schema={schema} />, {});

const makeDirty = async () =>
  fireEvent.click(
    await screen.findByRole('button', { name: 'Edit something' })
  );

describe('SchemaDetails', () => {
  beforeEach(() => {
    mockGoBack.mockReset();
    mockUpdateSchema.mockReset().mockResolvedValue(undefined);
    mockDeleteSchema.mockReset().mockResolvedValue(undefined);
  });

  it('shows the page with a disabled Save while nothing changed', async () => {
    renderDetails();

    expect(
      await screen.findByRole('heading', { name: 'Bundle schema details' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
  });

  it('saves the schema and goes back', async () => {
    renderDetails();

    await makeDirty();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(mockGoBack).toHaveBeenCalledTimes(1));
    expect(mockUpdateSchema).toHaveBeenCalledTimes(1);
    expect(mockUpdateSchema).toHaveBeenCalledWith('my-schema', {
      name: 'Edited name',
      attributes: [],
      bundleUISettings: undefined,
      addToCartConfiguration: undefined,
    });
  });

  it('deletes the schema and goes back, without asking to discard changes', async () => {
    renderDetails();

    await makeDirty();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(mockGoBack).toHaveBeenCalledTimes(1));
    expect(mockDeleteSchema).toHaveBeenCalledWith('my-schema');
    expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
  });

  it('goes back from Cancel without asking when nothing changed', async () => {
    renderDetails();

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(mockGoBack).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
  });

  it('asks to discard the changes on Cancel, and goes back once when confirmed', async () => {
    renderDetails();

    await makeDirty();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    const dialog = await screen.findByRole('dialog', {
      name: 'Discard changes?',
    });
    expect(mockGoBack).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm' }));

    await waitFor(() => expect(mockGoBack).toHaveBeenCalledTimes(1));
  });

  it('asks to discard the changes on Escape', async () => {
    renderDetails();

    await makeDirty();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(await screen.findByText('Discard changes?')).toBeInTheDocument();
    expect(mockGoBack).not.toHaveBeenCalled();
  });
});
