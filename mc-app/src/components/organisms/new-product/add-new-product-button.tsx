import { Button, Drawer, Heading, Stack, Text } from '@commercetools/nimbus';
import { CreateNewFolder } from '@commercetools/nimbus-icons';
import { Formik, useFormik } from 'formik';
import { useCloseModalConfirmation } from '../../../hooks/use-close-modal-confirmation';
import {
  DOMAINS,
  NOTIFICATION_KINDS_SIDE,
} from '@commercetools-frontend/constants';
import { useShowNotification } from '@commercetools-frontend/actions-global';
import { Product, ProductDraft } from '@commercetools/platform-sdk';
import CreateProductForm from '../../molecules/product-form/create-product-form';
import { useApplicationContext } from '@commercetools-frontend/application-shell-connectors';
import { DEFAULT_DATALOCALE } from '../../../utils/contants';
import { useProductUpdater } from '../../../hooks/use-product-connector';
import { ExternalLink } from '../reference-input/external-link';
import { BundleFormikValues } from '../../molecules/add-new-bundle-button';
import { convertAttributeMapToAttributes } from '../../../utils/attributes';
import { useState } from 'react';
import { SchemaResponse } from '../../../hooks/use-schema/types';
import { useProductTypeConnector } from '../../../hooks/use-product-type-connector';

type Formik = ReturnType<typeof useFormik>;
export type ProductFormikValues = {
  productDraft: ProductDraft;
};

interface Props {
  name: string;
  hideSuccessMessage?: boolean;
  showMinimalSuccessMessage?: boolean;
  schema?: SchemaResponse;
  handleChange?: Formik['handleChange'];
  setFieldValue: Formik['setFieldValue'];
  values?: BundleFormikValues;
  errors?: Formik['errors'];
}

const AddNewProductButton = ({
  schema,
  setFieldValue,
  name,
  hideSuccessMessage,
  showMinimalSuccessMessage = false,
}: Props) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);
  const { ConfirmationModal, showConfirmationModal } =
    useCloseModalConfirmation();
  const showNotification = useShowNotification();
  const { dataLocale, project } = useApplicationContext();
  const { createProduct } = useProductUpdater();
  const { getProductTypeAttributeDefinitions } = useProductTypeConnector();
  const [createdProduct, setCreatedProduct] = useState<Product | null>();

  const hanldeCreateProduct = async (
    values: ProductFormikValues
  ): Promise<Product | undefined> => {
    const attributes = values?.productDraft?.masterVariant?.attributes || {};
    const productTypeAttributeDefinitions =
      await getProductTypeAttributeDefinitions(
        values?.productDraft?.productType?.id
      );
    const convertedAttributes = convertAttributeMapToAttributes(
      attributes,
      productTypeAttributeDefinitions
    );
    const productDraft: ProductDraft = {
      ...values?.productDraft,
      masterVariant: {
        ...values?.productDraft?.masterVariant,
        attributes: convertedAttributes,
      },
      publish: true,
    };
    const result = await createProduct(productDraft);
    return result;
  };

  const getExternalUrl = (id: string) => `/${project?.key}/products/${id}`;

  const handleSubmit = async (values: ProductFormikValues) => {
    const newProduct = await hanldeCreateProduct(values)
      .then((product?: Product) => {
        if (!product) {
          throw new Error('Failed to create Product');
        }
        showNotification({
          kind: NOTIFICATION_KINDS_SIDE.success,
          domain: DOMAINS.SIDE,
          text: 'Product created successfully',
        });
        closeModal();
        return product;
      })
      .catch((err) => {
        showNotification({
          kind: NOTIFICATION_KINDS_SIDE.error,
          domain: DOMAINS.SIDE,
          text: err.message || 'Failed to create Product',
        });
        return null;
      });
    setFieldValue(name, newProduct?.id);
    setCreatedProduct(newProduct);
  };

  return (
    <Formik<ProductFormikValues>
      initialValues={{
        productDraft: {
          name: {},
          slug: {},
          key: '',
          description: {},
          productType: {
            typeId: 'product-type',
          },
          masterVariant: {
            attributes: [],
            sku: '',
          },
        },
      }}
      onSubmit={handleSubmit}
    >
      {({
        values,
        isValid,
        errors,
        dirty,
        isSubmitting,
        resetForm,
        handleChange,
        submitForm,
        handleBlur,
        touched,
        setFieldValue,
      }) => {
        const productName =
          createdProduct?.masterData?.current.name[
            dataLocale || DEFAULT_DATALOCALE
          ];
        // Every way to close the drawer (Escape, its close control, Cancel) asks first when there
        // are unsaved changes.
        const requestClose = () => showConfirmationModal(dirty, closeModal);

        return (
          <>
            {!hideSuccessMessage && createdProduct?.id && (
              <Stack direction="column" gap="400">
                <Heading as="h2" size="md">
                  Product created successfully!
                </Heading>
                <ExternalLink to={getExternalUrl(createdProduct.id)}>
                  {`View product in a new tab: ${productName}`}
                </ExternalLink>
                <Text>Please continue to the next step.</Text>
              </Stack>
            )}
            {showMinimalSuccessMessage && createdProduct?.id && (
              <Stack direction="column" gap="400">
                <ExternalLink to={getExternalUrl(createdProduct.id)}>
                  {`View product in a new tab: ${productName}`}
                </ExternalLink>
              </Stack>
            )}
            {!createdProduct?.id && (
              <>
                <Button
                  type="button"
                  variant="solid"
                  colorPalette="primary"
                  onPress={openModal}
                >
                  <CreateNewFolder />
                  Start creating a product
                </Button>
                <Drawer.Root
                  isOpen={isModalOpen}
                  isDismissable={false}
                  onOpenChange={(isOpen) => {
                    if (!isOpen) {
                      requestClose();
                    }
                  }}
                >
                  <Drawer.Content w="720px" maxW="100vw">
                    <Drawer.Header>
                      <Drawer.Title>Create a product</Drawer.Title>
                      <Drawer.CloseTrigger />
                    </Drawer.Header>
                    <Drawer.Body>
                      <CreateProductForm
                        handleChange={handleChange}
                        handleBlur={handleBlur}
                        setFieldValue={setFieldValue as any}
                        touched={touched}
                        values={values}
                        errors={errors}
                        schema={schema}
                      />
                    </Drawer.Body>
                    <Drawer.Footer>
                      <Button
                        type="button"
                        variant="outline"
                        colorPalette="primary"
                        isDisabled={isSubmitting}
                        onPress={requestClose}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="solid"
                        colorPalette="primary"
                        isDisabled={isSubmitting || !dirty || !isValid}
                        onPress={submitForm}
                      >
                        Confirm
                      </Button>
                    </Drawer.Footer>
                  </Drawer.Content>
                </Drawer.Root>
                <ConfirmationModal
                  onCloseConfirmation={() => {
                    resetForm();
                    closeModal();
                  }}
                />
              </>
            )}
          </>
        );
      }}
    </Formik>
  );
};

export default AddNewProductButton;
