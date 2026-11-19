import {
  Card,
  FormField,
  Heading,
  LocalizedField,
  Select,
  Stack,
  TextInputField,
} from '@commercetools/nimbus';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApplicationContext } from '@commercetools-frontend/application-shell-connectors';
import { ProductFormikValues } from '../../organisms/new-product/add-new-product-button';
import { DEFAULT_DATALOCALE } from '../../../utils/contants';
import { useProductTypeConnector } from '../../../hooks/use-product-type-connector';
import { useFormik } from 'formik';
import ProductAttributeForm from './attribute-form';
import { SchemaResponse } from '../../../hooks/use-schema/types';
import { createLocalizedString } from '../../../utils/localized-string';
import debounce from 'lodash/debounce';

type Formik = ReturnType<typeof useFormik>;

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 256);
}

interface Props {
  handleChange: Formik['handleChange'];
  handleBlur: Formik['handleBlur'];
  setFieldValue: Formik['setFieldValue'];
  touched: Formik['touched'];
  values: ProductFormikValues;
  errors: Formik['errors'];
  schema?: SchemaResponse;
}

const CreateProductForm = ({
  handleChange,
  handleBlur,
  setFieldValue,
  touched,
  values,
  errors,
  schema,
}: Props) => {
  const { dataLocale, project } = useApplicationContext();
  const { getProductTypes } = useProductTypeConnector();
  const [productTypes, setProductTypes] = useState<
    { label: string; value: string }[]
  >([]);

  const where = useMemo(() => {
    if (!schema) {
      return undefined;
    }
    return `id in (${schema.value?.targetProductTypes
      .map((item) => `"${item.productType.id}"`)
      .join(',')})`;
  }, [schema]);

  useEffect(() => {
    getProductTypes(where, 100).then((productTypes) => {
      setProductTypes(
        productTypes.map((productType) => ({
          label: productType.name,
          value: productType.id,
        }))
      );
    });
  }, []);

  const updateDerived = useRef(
    debounce((nameMap: Record<string, string>, locale: string) => {
      const primaryName =
        nameMap[locale] ?? Object.values(nameMap).find(Boolean) ?? '';
      setFieldValue('productDraft.slug', { [locale]: toSlug(primaryName) });
      const derivedKey = toSlug(primaryName);
      setFieldValue('productDraft.key', derivedKey);
      setFieldValue('productDraft.masterVariant.sku', derivedKey);
    }, 300)
  ).current;

  useEffect(() => {
    return () => updateDerived.cancel();
  }, []);

  useEffect(() => {
    const nameMap = values.productDraft?.name as Record<string, string>;
    if (nameMap) {
      updateDerived(nameMap, dataLocale || DEFAULT_DATALOCALE);
    }
  }, [values.productDraft?.name]);

  const locale = dataLocale || DEFAULT_DATALOCALE;
  const languages = project?.languages || [];

  const localizedField = (
    field: 'name' | 'slug' | 'description',
    label: string,
    isRequired?: boolean
  ) => (
    <LocalizedField
      label={label}
      name={`productDraft.${field}`}
      defaultLocaleOrCurrency={locale}
      valuesByLocaleOrCurrency={createLocalizedString(
        languages,
        values.productDraft?.[field] as Record<string, string> | undefined
      )}
      isRequired={isRequired}
      onChange={(event) => {
        if (event.target.locale) {
          setFieldValue(
            `productDraft.${field}.${event.target.locale}`,
            event.target.value
          );
        }
      }}
    />
  );

  return (
    <Stack direction="column" gap="100">
      <Card.Root variant="elevated">
        <Card.Header>
          <Heading as="h2" size="md">
            General info
          </Heading>
        </Card.Header>
        <Card.Body>
          <Stack direction="column" gap="400">
            <FormField.Root w="full">
              <FormField.Label>Product Type</FormField.Label>
              <FormField.Input>
                <Select.Root
                  name="productDraft.productType.id"
                  placeholder="Select..."
                  value={values.productDraft?.productType?.id ?? null}
                  isClearable={false}
                  validationBehavior="aria"
                  onChange={(productTypeId) =>
                    setFieldValue('productDraft.productType.id', productTypeId)
                  }
                >
                  <Select.Options>
                    {productTypes.map((productType) => (
                      <Select.Option
                        key={productType.value}
                        id={productType.value}
                        textValue={productType.label}
                      >
                        {productType.label}
                      </Select.Option>
                    ))}
                  </Select.Options>
                </Select.Root>
              </FormField.Input>
            </FormField.Root>
            {localizedField('name', 'Name', true)}
            {localizedField('slug', 'Slug', true)}
            {localizedField('description', 'Description')}
            <TextInputField
              label="Key"
              name="productDraft.key"
              value={values.productDraft?.key || ''}
              onChange={(key) => setFieldValue('productDraft.key', key)}
            />
          </Stack>
        </Card.Body>
      </Card.Root>
      <Card.Root variant="elevated">
        <Card.Header>
          <Heading as="h2" size="md">
            Master variant
          </Heading>
        </Card.Header>
        <Card.Body>
          <Stack direction="column" gap="400">
            <TextInputField
              label="Sku"
              name="productDraft.masterVariant.sku"
              value={values.productDraft?.masterVariant?.sku || ''}
              onChange={(sku) =>
                setFieldValue('productDraft.masterVariant.sku', sku)
              }
            />
            <ProductAttributeForm
              values={values}
              errors={errors}
              handleChange={handleChange}
              handleBlur={handleBlur}
              touched={touched}
            />
          </Stack>
        </Card.Body>
      </Card.Root>
    </Stack>
  );
};

export default CreateProductForm;
