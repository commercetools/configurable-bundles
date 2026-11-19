import {
  ApolloClient,
  ApolloLink,
  ApolloProvider,
  InMemoryCache,
  Observable,
  gql,
} from '@apollo/client';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { renderApplication } from '../../../../test-utils';
import AsyncSearchInput, { SEARCH_DEBOUNCE_MS } from './async-search-input';
import { TEntity } from '../types';

type Thing = TEntity;
type Results = { results: Thing[] };
type Data = { searchThings?: Results; allThings?: Results };

const THINGS = [
  { __typename: 'Thing', id: 'id-1', key: 'key-1', name: 'Alpha' },
  { __typename: 'Thing', id: 'id-2', key: 'key-2', name: 'Beta' },
  { __typename: 'Thing', id: 'id-3', key: null, name: 'Gamma without key' },
];

const SEARCH = gql`
  query Search($limit: Int, $offset: Int, $locale: String, $text: String) {
    searchThings(limit: $limit, offset: $offset, locale: $locale, text: $text) {
      results {
        id
        key
        name
      }
    }
  }
`;
const ALL = gql`
  query All($locale: String) {
    allThings(locale: $locale) {
      results {
        id
        key
        name
      }
    }
  }
`;
const BY_ID = gql`
  query ById($id: String, $locale: String) {
    thing(id: $id, locale: $locale) {
      id
      key
      name
    }
  }
`;
const BY_KEY = gql`
  query ByKey($key: String, $locale: String) {
    thing(key: $key, locale: $locale) {
      id
      key
      name
    }
  }
`;

type Operation = { name: string; variables: Record<string, unknown> };

const createClient = (operations: Operation[]) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          const { operationName: name, variables } = operation;
          operations.push({ name, variables });
          const timer = setTimeout(() => {
            if (name === 'Search' && variables.text === 'boom') {
              observer.error(new Error('Search is broken'));
              return;
            }
            const data: Data = {
              Search: {
                searchThings: {
                  __typename: 'ThingQueryResult',
                  results: THINGS.filter((thing) =>
                    thing.name
                      .toLowerCase()
                      .includes(String(variables.text).toLowerCase())
                  ),
                },
              },
              All: {
                allThings: { __typename: 'ThingQueryResult', results: THINGS },
              },
              ById: {
                thing:
                  THINGS.find((thing) => thing.id === variables.id) ?? null,
              },
              ByKey: {
                thing:
                  THINGS.find((thing) => thing.key === variables.key) ?? null,
              },
            }[name] as unknown as Data;
            observer.next({ data });
            observer.complete();
          }, 0);
          return () => clearTimeout(timer);
        })
    ),
  });

type RenderOptions = {
  initialValue?: { typeId: string; id?: string; key?: string };
  referenceBy?: 'id' | 'key';
  hasAllQuery?: boolean;
  renderText?: boolean;
};

/** Lets the requests that start on mount (and their state updates) finish inside `act`. */
const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));

const renderInput = async ({
  initialValue,
  referenceBy = 'id',
  hasAllQuery = true,
  renderText,
}: RenderOptions = {}) => {
  const operations: Operation[] = [];
  const onChange = jest.fn();
  const onBlur = jest.fn();

  const Harness = () => {
    const [value, setValue] = useState(initialValue);
    return (
      <AsyncSearchInput<Thing, Data>
        name="ref"
        data-testid="search-input"
        value={value as Thing | undefined}
        referenceBy={referenceBy}
        referenceType="thing"
        singleValueQueryDataObject="thing"
        byIdQuery={BY_ID}
        byKeyQuery={BY_KEY}
        searchQuery={SEARCH}
        allQuery={hasAllQuery ? ALL : undefined}
        renderText={renderText}
        optionMapper={(data) =>
          (data.searchThings ?? data.allThings)?.results.map(
            ({ id, key, name }) => ({ id, key, name })
          ) ?? []
        }
        variableBuilder={(text) => ({ text })}
        localizePath={(thing, long) =>
          long ? `${thing.name} (selected)` : thing.name
        }
        onChange={(event: { target: { value?: string } }) => {
          onChange(event);
          setValue({ typeId: 'thing', [referenceBy]: event.target.value });
        }}
        onBlur={onBlur}
      />
    );
  };

  renderApplication(
    <ApolloProvider client={createClient(operations)}>
      <Harness />
    </ApolloProvider>,
    {}
  );
  await settle();

  return {
    onChange,
    onBlur,
    operations,
    input: () => screen.getByRole('combobox') as HTMLInputElement,
    searches: () => operations.filter(({ name }) => name === 'Search'),
  };
};

const optionNames = () =>
  screen.queryAllByRole('option').map((option) => option.textContent);

describe('AsyncSearchInput', () => {
  describe('the stored value', () => {
    it('shows the entity of a stored id, in its long form', async () => {
      const { input, operations } = await renderInput({
        initialValue: { typeId: 'thing', id: 'id-1' },
      });

      await waitFor(() => expect(input()).toHaveValue('Alpha (selected)'));
      expect(operations).toContainEqual({
        name: 'ById',
        variables: { id: 'id-1', locale: 'en' },
      });
    });

    it('resolves a stored key by key', async () => {
      const { input, operations } = await renderInput({
        referenceBy: 'key',
        initialValue: { typeId: 'thing', key: 'key-2' },
      });

      await waitFor(() => expect(input()).toHaveValue('Beta (selected)'));
      expect(operations).toContainEqual({
        name: 'ByKey',
        variables: { key: 'key-2', locale: 'en' },
      });
    });

    it('shows the empty input with its placeholder when nothing is stored', async () => {
      const { input } = await renderInput();

      expect(input()).toHaveValue('');
      expect(input()).toHaveAttribute('placeholder', 'Select...');
    });

    it('shows a notification when the stored value does not exist', async () => {
      await renderInput({ initialValue: { typeId: 'thing', id: 'id-404' } });

      expect(await screen.findByText('Invalid value')).toBeInTheDocument();
    });

    it('renders only the text with renderText', async () => {
      await renderInput({
        initialValue: { typeId: 'thing', id: 'id-2' },
        renderText: true,
      });

      expect(await screen.findByText('Beta')).toBeInTheDocument();
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    });
  });

  describe('options', () => {
    it('lists the default options when the input is opened, and disables entities without a value to reference by', async () => {
      const { input } = await renderInput({ referenceBy: 'key' });

      fireEvent.focus(input());
      await screen.findByRole('option', { name: 'Alpha' });

      expect(optionNames()).toEqual(['Alpha', 'Beta', 'Gamma without key']);
      expect(
        screen.getByRole('option', { name: 'Gamma without key' })
      ).toHaveAttribute('aria-disabled', 'true');
    });

    it('lists the options of the search only after the typing stopped', async () => {
      const { input, searches } = await renderInput();

      fireEvent.change(input(), { target: { value: 'b' } });
      fireEvent.change(input(), { target: { value: 'be' } });
      fireEvent.change(input(), { target: { value: 'bet' } });
      expect(searches()).toHaveLength(0);

      await screen.findByRole('option', { name: 'Beta' });

      expect(searches()).toEqual([
        {
          name: 'Search',
          variables: { limit: 20, offset: 0, locale: 'en', text: 'bet' },
        },
      ]);
      expect(optionNames()).toEqual(['Beta']);
      expect(input()).toHaveValue('bet');
    });

    it('does not list the options of the last search while the next one is loading', async () => {
      const { input } = await renderInput();

      fireEvent.change(input(), { target: { value: 'a' } });
      await screen.findByRole('option', { name: 'Alpha' });
      fireEvent.change(input(), { target: { value: 'al' } });

      expect(optionNames()).not.toContain('Beta');
      await waitFor(() => expect(optionNames()).toEqual(['Alpha']));
    });

    it('does not replace the typed text with the selected entity found by the search', async () => {
      const { input } = await renderInput({
        initialValue: { typeId: 'thing', id: 'id-1' },
      });
      await waitFor(() => expect(input()).toHaveValue('Alpha (selected)'));

      fireEvent.change(input(), { target: { value: 'a' } });
      await screen.findByRole('option', { name: 'Alpha' });

      expect(input()).toHaveValue('a');
    });

    it('works without a query for default options', async () => {
      const { input, operations } = await renderInput({ hasAllQuery: false });

      fireEvent.focus(input());
      fireEvent.change(input(), { target: { value: 'alp' } });
      await screen.findByRole('option', { name: 'Alpha' });

      expect(operations.map(({ name }) => name)).toEqual(['Search']);
    });

    it('shows the error of a failed search, and no options', async () => {
      const { input } = await renderInput();

      fireEvent.change(input(), { target: { value: 'boom' } });

      expect(await screen.findByText('Search is broken')).toBeInTheDocument();
      expect(optionNames()).not.toContain('Alpha');
    });

    it('says when there is nothing to pick', async () => {
      const { input } = await renderInput();

      fireEvent.change(input(), { target: { value: 'nothing like this' } });

      expect(await screen.findByText('No options')).toBeInTheDocument();
    });
  });

  describe('selecting', () => {
    it('calls onChange with the id of the picked option, in the event shape of the field', async () => {
      const { input, onChange } = await renderInput();

      fireEvent.focus(input());
      fireEvent.click(await screen.findByRole('option', { name: 'Beta' }));

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith({
        target: { id: undefined, name: 'ref.id', value: 'id-2' },
        persist: expect.any(Function),
      });
      await waitFor(() => expect(input()).toHaveValue('Beta (selected)'));
    });

    it('calls onChange with the key, when the reference is by key', async () => {
      const { input, onChange } = await renderInput({ referenceBy: 'key' });

      fireEvent.focus(input());
      fireEvent.click(await screen.findByRole('option', { name: 'Beta' }));

      expect(onChange).toHaveBeenCalledWith({
        target: { id: undefined, name: 'ref.key', value: 'key-2' },
        persist: expect.any(Function),
      });
    });

    it('picks with the keyboard', async () => {
      const { input, onChange } = await renderInput();

      fireEvent.change(input(), { target: { value: 'alp' } });
      await screen.findByRole('option', { name: 'Alpha' });
      fireEvent.keyDown(input(), { key: 'ArrowDown' });
      fireEvent.keyDown(input(), { key: 'Enter' });

      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({
          target: expect.objectContaining({ value: 'id-1' }),
        })
      );
    });

    it('does not pick an option without a value to reference by', async () => {
      const { input, onChange } = await renderInput({ referenceBy: 'key' });

      fireEvent.focus(input());
      fireEvent.click(
        await screen.findByRole('option', { name: 'Gamma without key' })
      );

      expect(onChange).not.toHaveBeenCalled();
    });

    it('keeps the selection when the selected option is clicked again', async () => {
      const { input, onChange } = await renderInput({
        initialValue: { typeId: 'thing', id: 'id-1' },
      });
      await waitFor(() => expect(input()).toHaveValue('Alpha (selected)'));

      fireEvent.focus(input());
      fireEvent.click(await screen.findByRole('option', { name: /Alpha/ }));
      await settle();

      expect(onChange).not.toHaveBeenCalled();
      await waitFor(() => expect(input()).toHaveValue('Alpha (selected)'));
    });
  });

  describe('clearing', () => {
    it('calls onChange with undefined and empties the input', async () => {
      const { input, onChange } = await renderInput({
        initialValue: { typeId: 'thing', id: 'id-1' },
      });
      await waitFor(() => expect(input()).toHaveValue('Alpha (selected)'));

      fireEvent.click(screen.getByRole('button', { name: /clear/i }));

      await waitFor(() =>
        expect(onChange).toHaveBeenCalledWith({
          target: { id: undefined, name: 'ref.id', value: undefined },
          persist: expect.any(Function),
        })
      );
      await waitFor(() => expect(input()).toHaveValue(''));
    });

    it('clears with Backspace in an empty input', async () => {
      const { input, onChange } = await renderInput({
        initialValue: { typeId: 'thing', id: 'id-1' },
      });
      await waitFor(() => expect(input()).toHaveValue('Alpha (selected)'));

      fireEvent.change(input(), { target: { value: '' } });
      expect(onChange).not.toHaveBeenCalled();
      fireEvent.keyDown(input(), { key: 'Backspace' });

      await waitFor(() =>
        expect(onChange).toHaveBeenCalledWith({
          target: { id: undefined, name: 'ref.id', value: undefined },
          persist: expect.any(Function),
        })
      );
    });
  });

  describe('leaving the input', () => {
    it('drops the typed text and shows the selection again when closed without picking', async () => {
      const { input, onChange } = await renderInput({
        initialValue: { typeId: 'thing', id: 'id-1' },
      });
      await waitFor(() => expect(input()).toHaveValue('Alpha (selected)'));

      fireEvent.change(input(), { target: { value: 'zzz' } });
      expect(input()).toHaveValue('zzz');
      fireEvent.keyDown(input(), { key: 'Escape' });

      await waitFor(() => expect(input()).toHaveValue('Alpha (selected)'));
      expect(onChange).not.toHaveBeenCalled();
    });

    it('does not search for what was typed when the input is left before the debounce', async () => {
      const { input, searches } = await renderInput();

      fireEvent.change(input(), { target: { value: 'alp' } });
      fireEvent.keyDown(input(), { key: 'Escape' });
      await act(
        () =>
          new Promise((resolve) => setTimeout(resolve, SEARCH_DEBOUNCE_MS + 50))
      );

      expect(searches()).toHaveLength(0);
      expect(input()).toHaveValue('');
    });

    it('calls onBlur with the name of the stored field when the focus leaves', async () => {
      const { input, onBlur } = await renderInput();

      fireEvent.blur(input(), { relatedTarget: document.body });

      expect(onBlur).toHaveBeenCalledWith({
        target: { id: undefined, name: 'ref.id' },
        persist: expect.any(Function),
      });
    });
  });
});
