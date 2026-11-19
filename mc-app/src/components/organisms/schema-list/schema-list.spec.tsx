import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderApplication } from '../../../test-utils';
import type { SchemaResponse } from '../../../hooks/use-schema/types';
import SchemaList from '.';

const schemas = [
  {
    id: 'object-1',
    key: 'schema-one',
    value: { name: 'First schema' },
  },
  {
    id: 'object-2',
    key: 'schema-two',
    value: { name: 'Second schema' },
  },
] as unknown as SchemaResponse[];

const pressLikeAUser = (element: Element) => {
  fireEvent.pointerDown(element);
  fireEvent.mouseDown(element);
  fireEvent.pointerUp(element);
  fireEvent.mouseUp(element);
};

describe('SchemaList', () => {
  it('renders a row per schema with its key and name', async () => {
    renderApplication(<SchemaList schemas={schemas} />, {});

    expect(
      await screen.findByRole('columnheader', { name: 'Key' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Name' })
    ).toBeInTheDocument();
    expect(screen.getByText('schema-one')).toBeInTheDocument();
    expect(screen.getByText('First schema')).toBeInTheDocument();
    expect(screen.getByText('schema-two')).toBeInTheDocument();
    expect(screen.getByText('Second schema')).toBeInTheDocument();
  });

  it('shows a message and no table when there are no schemas', async () => {
    renderApplication(<SchemaList schemas={[]} />, {});

    expect(await screen.findByText('No schemas found')).toBeInTheDocument();
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Create a new bundle schema' })
    ).toBeInTheDocument();
  });

  it('opens a schema when its row is pressed', async () => {
    const { history } = renderApplication(<SchemaList schemas={schemas} />, {});

    pressLikeAUser(await screen.findByText('Second schema'));

    await waitFor(() =>
      expect(history.location.pathname).toMatch(/\/schema\/schema-two$/)
    );
  });

  it('goes to the create page from the button', async () => {
    const { history } = renderApplication(<SchemaList schemas={schemas} />, {});

    fireEvent.click(
      await screen.findByRole('button', { name: 'Create a new bundle schema' })
    );

    await waitFor(() =>
      expect(history.location.pathname).toMatch(/\/schema\/new$/)
    );
  });
});
