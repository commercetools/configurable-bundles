import { ApolloError, useApolloClient } from '@apollo/client';
import { useApplicationContext } from '@commercetools-frontend/application-shell-connectors';
import { GRAPHQL_TARGETS } from '@commercetools-frontend/constants';
import {
  Box,
  ComboBox,
  Stack,
  Text,
  type ComboBoxFilter,
} from '@commercetools/nimbus';
import { Search } from '@commercetools/nimbus-icons';
import {
  FocusEvent,
  Key,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { TEntity } from '../types';
import { renderSearchOption } from './search-option';
import { ReferenceTextValue } from './reference-text-value';
import {
  SearchSingleValueStatus,
  useSearchSingleValue,
} from './search-single-value';
import { AsyncSearchInputProps, SearchItem } from './types';

/** How long the user has to stop typing before the search request is sent. */
export const SEARCH_DEBOUNCE_MS = 300;

/** Entities without a value to reference by need an id of their own, as they are not selectable. */
const NOT_SELECTABLE_ID_PREFIX = '__not-selectable:';

/**
 * The server does the matching (a name match, but also an exact key or SKU), so the list must not
 * be narrowed down again by the typed text. Only the selected entity that is not part of the
 * loaded options (see `SearchItem.isSelectedOnly`) stays out of the list while searching.
 */
const keepServerResults: ComboBoxFilter<SearchItem> = (nodes) =>
  Array.from(nodes).filter((node) => !node.value?.isSelectedOnly);

const getItemKey = (item: SearchItem) => item.id;
const getItemTextValue = (item: SearchItem) => item.textValue;

const NO_OPTIONS: TEntity[] = [];

type SearchState = { text: string; seq: number };

const AsyncSearchInput = <T extends TEntity, R>({
  name,
  id,
  value,
  placeholder,
  hasError,
  referenceBy,
  referenceType,
  singleValueQueryDataObject,
  byIdQuery,
  byKeyQuery,
  searchQuery,
  allQuery,
  onChange,
  onBlur,
  optionMapper,
  variableBuilder,
  localizePath,
  renderText,
  loadingFallback,
  'aria-label': ariaLabel,
  'data-testid': dataTestId,
}: React.HTMLAttributes<HTMLDivElement> &
  AsyncSearchInputProps<T, R> & { 'data-testid'?: string }) => {
  const client = useApolloClient();
  const { dataLocale } = useApplicationContext((context) => ({
    dataLocale: context.dataLocale ?? '',
  }));

  // The callers build these inline: read the latest ones without restarting the effects.
  const latest = useRef({ optionMapper, variableBuilder, referenceBy });
  latest.current = { optionMapper, variableBuilder, referenceBy };
  const toOptions = useCallback(
    (data: R): TEntity[] =>
      latest.current.optionMapper(data).map((option) => ({
        ...option,
        disabled: !option[latest.current.referenceBy],
      })),
    []
  );

  // Options shown while nothing is typed.
  const [defaultOptions, setDefaultOptions] = useState<TEntity[]>([]);
  useEffect(() => {
    if (!allQuery) {
      return;
    }
    let isCurrent = true;
    client
      .query<R>({
        query: allQuery,
        variables: latest.current.variableBuilder(''),
        context: {
          target: GRAPHQL_TARGETS.COMMERCETOOLS_PLATFORM,
        },
        fetchPolicy: 'cache-first',
      })
      .then((response) => {
        if (isCurrent && response.data) {
          setDefaultOptions(toOptions(response.data));
        }
      })
      .catch(() => {
        // Without the default options the list stays empty until the user types.
      });
    return () => {
      isCurrent = false;
    };
  }, [allQuery, client, toOptions]);

  // The selected entity: stored as id/key, shown as text.
  const idOrKey: string | undefined = value?.[referenceBy] || undefined;
  const selected = useSearchSingleValue<T>({
    idOrKey,
    referenceBy,
    byIdQuery,
    byKeyQuery,
    singleValueQueryDataObject,
    referenceType,
    localizePath,
  });
  // Until the selected entity is loaded, the option that was just picked stands in for it.
  const [picked, setPicked] = useState<{ key: string; name: string }>();
  const displayText =
    selected.text ?? (idOrKey && picked?.key === idOrKey ? picked.name : '');

  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  // Searching: typing waits for `SEARCH_DEBOUNCE_MS`, then `search` changes and loads the options.
  const [search, setSearch] = useState<SearchState>({ text: '', seq: 0 });
  const [isPending, setIsPending] = useState(false);
  const [isLoadingSearch, setIsLoadingSearch] = useState(false);
  const [searchResult, setSearchResult] = useState<TEntity[]>([]);
  const [searchError, setSearchError] = useState<Error>();
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const ignoredInputChange = useRef<string | undefined>(undefined);
  const lastOpenChange = useRef<boolean | undefined>(undefined);

  const cancelPendingSearch = useCallback(() => {
    clearTimeout(debounceTimer.current);
    setIsPending(false);
  }, []);
  const resetSearch = useCallback(() => {
    cancelPendingSearch();
    setSearch((current) =>
      current.text ? { text: '', seq: current.seq + 1 } : current
    );
  }, [cancelPendingSearch]);

  useEffect(() => () => clearTimeout(debounceTimer.current), []);

  useEffect(() => {
    if (!search.text) {
      setIsLoadingSearch(false);
      setSearchResult([]);
      setSearchError(undefined);
      return;
    }
    // A newer search (or unmounting) cancels the request that is on its way.
    const controller = new AbortController();
    let isCurrent = true;
    setIsLoadingSearch(true);
    setSearchError(undefined);
    client
      .query<R>({
        query: searchQuery,
        variables: {
          limit: 20,
          offset: 0,
          locale: dataLocale,
          ...latest.current.variableBuilder(search.text),
        },
        context: {
          target: GRAPHQL_TARGETS.COMMERCETOOLS_PLATFORM,
          fetchOptions: { signal: controller.signal },
        },
        fetchPolicy: 'network-only',
      })
      .then((response) => {
        if (isCurrent) {
          setSearchResult(toOptions(response.data));
          setIsLoadingSearch(false);
        }
      })
      .catch((error: Error) => {
        if (isCurrent) {
          setSearchResult([]);
          setSearchError(error);
          setIsLoadingSearch(false);
        }
      });
    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [search, client, searchQuery, dataLocale, toOptions]);

  // While the menu is closed the input shows the selection (a typed text that was not picked is
  // dropped, like the select this replaces did).
  useEffect(() => {
    if (!isOpen) {
      setInputValue(displayText);
      resetSearch();
    }
  }, [isOpen, displayText, resetSearch]);

  const isSearching = isPending || isLoadingSearch;
  const options = isSearching
    ? NO_OPTIONS
    : search.text
    ? searchResult
    : defaultOptions;

  const items = useMemo(() => {
    const mapped = options.map((option): SearchItem => {
      const key = option[referenceBy];
      const itemId = key
        ? String(key)
        : `${NOT_SELECTABLE_ID_PREFIX}${option.id}`;
      const name = option.name ?? '';
      return {
        id: itemId,
        name,
        // The input shows the selected entity in its long form, whichever way it was found.
        textValue: itemId === idOrKey ? displayText || name : name,
        disabled: !key,
      };
    });
    if (idOrKey && displayText && !mapped.some((item) => item.id === idOrKey)) {
      mapped.unshift({
        id: idOrKey,
        name: displayText,
        textValue: displayText,
        disabled: false,
        isSelectedOnly: true,
      });
    }
    return mapped;
  }, [options, referenceBy, idOrKey, displayText]);

  const disabledKeys = useMemo(
    () => items.filter((item) => item.disabled).map((item) => item.id),
    [items]
  );
  const selectedKeys = useMemo(() => (idOrKey ? [idOrKey] : []), [idOrKey]);

  const fieldName = `${name}.${referenceBy}`;

  const handleInputChange = (text: string) => {
    setInputValue(text);
    // The combobox echoes the text of an option that was just picked: that is no search.
    if (text === ignoredInputChange.current || text === displayText) {
      ignoredInputChange.current = undefined;
      resetSearch();
      return;
    }
    // `menuTrigger="focus"` opens the menu on focus only: typing opens it as well.
    setIsOpen(true);
    if (!text) {
      resetSearch();
      return;
    }
    clearTimeout(debounceTimer.current);
    setIsPending(true);
    debounceTimer.current = setTimeout(() => {
      setIsPending(false);
      setSearch((current) => ({ text, seq: current.seq + 1 }));
    }, SEARCH_DEBOUNCE_MS);
  };

  const emitChange = (value: string | undefined) =>
    onChange({
      target: { id, name: fieldName, value },
      persist: () => {},
    });

  const handleOpenChange = (open: boolean) => {
    lastOpenChange.current = open;
    setIsOpen(open);
  };

  const handleSelectionChange = (keys: Key[]) => {
    const key = keys.length ? String(keys[0]) : undefined;
    if (key === undefined) {
      // The combobox also reports an empty selection when the selected option is clicked again
      // (it toggles it off): that must not clear the value. The clear button re-opens the menu after
      // it emptied the selection, and Backspace only clears in an empty input.
      const isEmptyInput = inputValue === '';
      lastOpenChange.current = undefined;
      queueMicrotask(() => {
        if (isEmptyInput || lastOpenChange.current === true) {
          setPicked(undefined);
          emitChange(undefined);
        }
      });
      return;
    }
    const item = items.find((candidate) => candidate.id === key);
    ignoredInputChange.current = item?.textValue;
    setPicked({ key, name: item?.textValue ?? '' });
    emitChange(key);
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }
    onBlur({
      target: { id, name: fieldName },
      persist: () => {},
    });
  };

  const isLoading = isSearching || selected.isLoading;
  const renderEmptyState = useCallback(
    () => (
      <Text textStyle="sm" padding="200">
        {isLoading ? 'Loading...' : 'No options'}
      </Text>
    ),
    [isLoading]
  );

  if (renderText) {
    return (
      <ReferenceTextValue<T>
        value={value}
        referenceBy={referenceBy}
        byIdQuery={byIdQuery}
        byKeyQuery={byKeyQuery}
        singleValueQueryDataObject={singleValueQueryDataObject}
        localizePath={localizePath}
        loadingFallback={loadingFallback}
      />
    );
  }

  return (
    <Box data-testid={dataTestId} w="full" onBlur={handleBlur}>
      <Stack direction="column" gap="100">
        <ComboBox.Root<SearchItem>
          id={id}
          aria-label={ariaLabel ?? `Search ${referenceType}`}
          placeholder={placeholder ?? 'Select...'}
          selectionMode="single"
          items={items}
          getKey={getItemKey}
          getTextValue={getItemTextValue}
          filter={keepServerResults}
          selectedKeys={selectedKeys}
          onSelectionChange={handleSelectionChange}
          disabledKeys={disabledKeys}
          inputValue={inputValue}
          onInputChange={handleInputChange}
          isOpen={isOpen}
          onOpenChange={handleOpenChange}
          menuTrigger="focus"
          allowsEmptyMenu
          renderEmptyState={renderEmptyState}
          isLoading={isLoading}
          isInvalid={hasError}
          leadingElement={<Search aria-hidden="true" />}
        >
          <ComboBox.Trigger />
          <ComboBox.Popover>
            <ComboBox.ListBox>{renderSearchOption}</ComboBox.ListBox>
          </ComboBox.Popover>
        </ComboBox.Root>
        <SearchSingleValueStatus
          error={(searchError ?? selected.error) as ApolloError | undefined}
          isInvalid={selected.isInvalid}
        />
      </Stack>
    </Box>
  );
};
AsyncSearchInput.displayName = 'AsyncSearchInput';

export default AsyncSearchInput;
