import { DocumentNode, OperationVariables } from '@apollo/client';
import { ReactNode } from 'react';
import { TEntity } from '../types';

export interface SearchSingleValueProps<T> {
  referenceBy: 'key' | 'id';
  referenceType: string;
  singleValueQueryDataObject: string;
  byKeyQuery: DocumentNode;
  byIdQuery: DocumentNode;
  localizePath: (value: T, ...args: any[]) => string | undefined;
}

export interface GenericSearchInputProps<T> extends ReferenceInputProps {
  value?: T | null;
  referenceBy: 'key' | 'id';
  referenceType: string;
  singleValueQueryDataObject: string;
  renderText?: boolean;
  loadingFallback?: ReactNode;
}

export interface AsyncSearchInputProps<T, R>
  extends GenericSearchInputProps<T> {
  value?: T | null;
  byIdQuery: DocumentNode;
  byKeyQuery: DocumentNode;
  searchQuery: DocumentNode;
  allQuery?: DocumentNode;
  optionMapper: (data: R) => TEntity[];
  variableBuilder: (text: string) => OperationVariables;
  localizePath: (value: T, ...args: any[]) => string | undefined;
}

export interface ReferenceInputProps {
  name: string;
  value?: any;
  placeholder?: string;
  hasError?: boolean;
  where?: any;
  onChange(...args: unknown[]): unknown;
  onBlur(...args: unknown[]): unknown;
  reference?: {
    by?: string;
    type?: string;
  };
}

export interface Result<T> {
  [key: string]: {
    results: T[];
  };
}

/**
 * One entry of the options list of the search input. Nimbus keys every item by its `id`, so for
 * a selectable entity `id` is the value that gets stored (`entity[referenceBy]`).
 */
export interface SearchItem {
  id: string;
  /** The text the input shows while this item is the selected one. */
  textValue: string;
  /** What the option shows in the list. */
  name: string;
  disabled: boolean;
  /**
   * The selected entity, when it is not part of the loaded options. It keeps the selection
   * resolvable, and is left out of the list while the user is searching.
   */
  isSelectedOnly?: boolean;
}
