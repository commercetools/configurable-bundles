import { Box, Card, Heading, Icon, Stack, Text } from '@commercetools/nimbus';
import { Add, Inventory2 } from '@commercetools/nimbus-icons';
import { useFormik } from 'formik';
import { SchemaResponse } from '../../../../hooks/use-schema/types';
import { BundleFormikValues } from '../../../molecules/add-new-bundle-button';
import SelectProductForm from '../../../molecules/select-product-form';
import AddNewProductButton from '../../new-product/add-new-product-button';
type Formik = ReturnType<typeof useFormik>;

interface Props {
  handleChange: Formik['handleChange'];
  setFieldValue: Formik['setFieldValue'];
  values: BundleFormikValues;
  errors: Formik['errors'];
  schema?: SchemaResponse;
}

const SelectProductStep = ({
  handleChange,
  setFieldValue,
  values,
  errors,
  schema,
}: Props) => {
  // `createProduct` is stored with the bundle, and it follows the card the user last interacted
  // with. Nimbus buttons stop the propagation of their clicks, so the cards listen in the capture
  // phase: a click anywhere inside a card (also on the buttons in it) still selects it.
  return (
    <Stack direction="column" gap="400">
      <Heading as="h2" size="md">
        Select or create the main product
      </Heading>
      <Stack direction="row" gap="400" flexWrap="wrap">
        <Card.Root
          variant="elevated"
          w="500px"
          bg={!values.createProduct ? 'neutral.4' : 'bg'}
          onClickCapture={() => setFieldValue('createProduct', false)}
          data-testid="select-existing-product-card"
        >
          <Card.Body>
            <Stack direction="column" gap="400" alignItems="flex-start">
              <Stack direction="row" gap="0">
                <Box boxSize="80px" color="primary.9" flexShrink={0}>
                  <Icon boxSize="full" aria-hidden="true">
                    <Inventory2 />
                  </Icon>
                </Box>
                <Stack direction="column" gap="100">
                  <Heading as="h2" size="md">
                    Select an existing product
                  </Heading>
                  <Text textStyle="xs">
                    Select an existing product from the list of products to use
                    as the main bundle product.
                  </Text>
                </Stack>
              </Stack>

              <Box w="full" maxW="3xl">
                <SelectProductForm
                  handleChange={handleChange}
                  values={values}
                  errors={errors}
                  schema={schema}
                />
              </Box>
            </Stack>
          </Card.Body>
        </Card.Root>
        <Card.Root
          variant="elevated"
          w="500px"
          bg={values.createProduct ? 'neutral.4' : 'bg'}
          onClickCapture={() => setFieldValue('createProduct', true)}
          data-testid="create-new-product-card"
        >
          <Card.Body>
            <Stack direction="column" gap="400" alignItems="flex-start">
              <Stack direction="row" gap="0">
                <Box boxSize="80px" color="primary.9" flexShrink={0}>
                  <Icon boxSize="full" aria-hidden="true">
                    <Add />
                  </Icon>
                </Box>
                <Stack direction="column" gap="100">
                  <Heading as="h2" size="md">
                    Create a new product
                  </Heading>
                  <Text textStyle="xs">
                    Create a new product from scratch and use it as the main
                    bundle product.
                  </Text>
                </Stack>
              </Stack>

              <Box w="full" maxW="3xl">
                <AddNewProductButton
                  schema={schema}
                  hideSuccessMessage
                  showMinimalSuccessMessage
                  name="mainProductReference.id"
                  setFieldValue={setFieldValue}
                  values={values}
                  errors={errors}
                  handleChange={handleChange}
                />
              </Box>
            </Stack>
          </Card.Body>
        </Card.Root>
      </Stack>
    </Stack>
  );
};

export default SelectProductStep;
