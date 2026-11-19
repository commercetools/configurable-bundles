import { SearchQuery } from './types';

/**
 * Combines Product Search query expressions with `and` / `or`.
 *
 * The Product Search API rejects a compound expression with a single child
 * ("Single expression in [or]"), so empty parts are dropped, a lone expression
 * is returned as-is, and the compound is only built for two or more.
 */
export const combineSearchQueries = (
  operator: 'and' | 'or',
  expressions: Array<SearchQuery | null | undefined>
): SearchQuery | undefined => {
  const present = expressions.filter((expression): expression is SearchQuery =>
    Boolean(expression)
  );
  if (present.length === 0) {
    return undefined;
  }
  if (present.length === 1) {
    return present[0];
  }
  return { [operator]: present };
};
