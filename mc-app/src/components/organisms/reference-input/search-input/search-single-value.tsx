import { useQuery } from '@apollo/client';
import { useApplicationContext } from '@commercetools-frontend/application-shell-connectors';
import { GRAPHQL_TARGETS } from '@commercetools-frontend/constants';
import { Alert, Text } from '@commercetools/nimbus';
import { ApolloError } from '@apollo/client';
import { TEntity } from '../types';
import { SearchSingleValueProps } from './types';
import { getErrorMessage } from '../../../../helpers';

type UseSearchSingleValueProps<T extends TEntity> =
  SearchSingleValueProps<T> & {
    /** The stored id or key. Nothing is fetched while it is empty. */
    idOrKey?: string;
  };

/**
 * Resolves the stored id/key to the text the search input shows for it: the entity is fetched
 * by id or key, and `localizePath(entity, true)` renders it.
 */
export const useSearchSingleValue = <T extends TEntity>({
  idOrKey,
  referenceBy,
  byIdQuery,
  byKeyQuery,
  singleValueQueryDataObject,
  localizePath,
}: UseSearchSingleValueProps<T>) => {
  const { dataLocale } = useApplicationContext((context) => ({
    dataLocale: context.dataLocale ?? '',
  }));

  const { data, loading, error } = useQuery<Record<string, any>>(
    referenceBy === 'key' ? byKeyQuery : byIdQuery,
    {
      variables: {
        [referenceBy]: idOrKey,
        locale: dataLocale,
      },
      context: {
        target: GRAPHQL_TARGETS.COMMERCETOOLS_PLATFORM,
      },
      skip: !idOrKey,
    }
  );

  const entity: T | undefined = idOrKey
    ? data?.[singleValueQueryDataObject]
    : undefined;

  return {
    /** `undefined` until the entity is loaded, and when it could not be loaded. */
    text: entity ? localizePath(entity, true) ?? '' : undefined,
    isLoading: Boolean(idOrKey) && loading,
    error: idOrKey ? error : undefined,
    /** The query worked, but there is no entity with that id/key. */
    isInvalid: Boolean(idOrKey) && !loading && !error && !entity,
  };
};

interface SearchSingleValueStatusProps {
  error?: Error;
  isInvalid: boolean;
}

/** The error notification that used to replace the selected value. */
export const SearchSingleValueStatus = ({
  error,
  isInvalid,
}: SearchSingleValueStatusProps) => {
  if (!error && !isInvalid) {
    return null;
  }
  return (
    <Alert.Root colorPalette="critical" variant="outlined">
      <Alert.Description>
        <Text>
          {error ? getErrorMessage(error as ApolloError) : 'Invalid value'}
        </Text>
      </Alert.Description>
    </Alert.Root>
  );
};
