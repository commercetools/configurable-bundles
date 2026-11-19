import { ComboBox, Text } from '@commercetools/nimbus';
import { SearchItem } from './types';

/**
 * Renders one option of the search list, for `ComboBox.ListBox`. Entities without a value for
 * the reference (`referenceBy`) cannot be selected and are shown disabled.
 */
export const renderSearchOption = (item: SearchItem) => (
  <ComboBox.Option
    id={item.id}
    textValue={item.textValue}
    isDisabled={item.disabled}
  >
    <Text textStyle="sm">{item.name}</Text>
  </ComboBox.Option>
);
