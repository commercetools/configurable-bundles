import { FC, Key, useEffect, useMemo, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useFormikContext } from 'formik';
import {
  Card,
  ComboBox,
  FormField,
  IconButton,
  Stack,
} from '@commercetools/nimbus';
import { Delete } from '@commercetools/nimbus-icons';
import { useProductTypeConnector } from '../../../hooks/use-product-type-connector';
import ReferenceInput from '../../organisms/reference-input';
import messages from '../../organisms/schema-details/messages';
import { FieldTitle } from '../../organisms/schema-attribute/schema-form-parts';
import { Schema } from '../../../hooks/use-schema/types';
import type { SchemaFormValues } from '../../organisms/schema-details';

type TargetItemProps = {
  index: number;
  value: Schema['targetProductTypes'][0];
  onRemove: () => void;
};

type AttributeItem = { id: string; label: string };

const TargetItem: FC<TargetItemProps> = ({ index, value, onRemove }) => {
  const intl = useIntl();
  const { handleChange, handleBlur, setFieldValue } =
    useFormikContext<SchemaFormValues>();
  const { getProductTypeAttributeDefinitions } = useProductTypeConnector();
  const [loadedItems, setLoadedItems] = useState<AttributeItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const productTypeId = value.productType?.id;

  // The attributes of the selected product type. A response that arrives after the product
  // type was changed (or the item was removed) is ignored.
  useEffect(() => {
    let isCancelled = false;
    if (!productTypeId) {
      setLoadedItems([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    getProductTypeAttributeDefinitions(productTypeId)
      .then((attributes) => {
        if (!isCancelled) {
          setLoadedItems(
            attributes?.map((attr) => ({ id: attr.name, label: attr.name })) ??
              []
          );
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setLoadedItems([]);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      isCancelled = true;
    };
    // `getProductTypeAttributeDefinitions` changes on every render, the product type is the trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productTypeId]);

  // The stored attribute is always selectable, also while the attributes are loading or when
  // the product type does not have it (anymore).
  const items = useMemo(
    () =>
      value.attribute &&
      !loadedItems.some((item) => item.id === value.attribute)
        ? [{ id: value.attribute, label: value.attribute }, ...loadedItems]
        : loadedItems,
    [loadedItems, value.attribute]
  );

  const onSelectionChange = (keys: Key[]) => {
    void setFieldValue(
      `targetProductTypes.${index}.attribute`,
      keys.length > 0 ? String(keys[0]) : ''
    );
  };

  return (
    <Stack direction="row" alignItems="center" gap="100">
      <Card.Root variant="outlined" colorPalette="neutral" flex="1" minW="0">
        <Card.Body>
          <Stack direction="column" gap="200">
            <Stack direction="column" gap="100">
              <FieldTitle isRequired>
                <FormattedMessage {...messages.productTypeTitle} />
              </FieldTitle>
              <ReferenceInput
                name={`targetProductTypes.${index}.productType`}
                value={value.productType}
                onChange={handleChange}
                onBlur={handleBlur}
                reference={{
                  by: 'id',
                  type: 'product-type',
                }}
              />
            </Stack>
            <FormField.Root isRequired>
              <FormField.Label>
                <FormattedMessage {...messages.attributeTitle} />
              </FormField.Label>
              <FormField.Input>
                <ComboBox.Root
                  w="full"
                  name={`targetProductTypes.${index}.attribute`}
                  items={items}
                  selectedKeys={value.attribute ? [value.attribute] : []}
                  onSelectionChange={onSelectionChange}
                  isLoading={isLoading}
                  validationBehavior="aria"
                >
                  <ComboBox.Trigger />
                  <ComboBox.Popover>
                    <ComboBox.ListBox>
                      {(item: AttributeItem) => (
                        <ComboBox.Option>{item.label}</ComboBox.Option>
                      )}
                    </ComboBox.ListBox>
                  </ComboBox.Popover>
                </ComboBox.Root>
              </FormField.Input>
            </FormField.Root>
          </Stack>
        </Card.Body>
      </Card.Root>
      <IconButton
        variant="outline"
        colorPalette="primary"
        aria-label={intl.formatMessage(messages.removeAttributeButton)}
        onPress={onRemove}
      >
        <Delete />
      </IconButton>
    </Stack>
  );
};

export default TargetItem;
