import { FC } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { FieldArray } from 'formik';
import {
  Accordion,
  Box,
  Button,
  Card,
  Grid,
  Stack,
} from '@commercetools/nimbus';
import { Add } from '@commercetools/nimbus-icons';
import { emptyAttribute } from '../../../utils/contants';
import AttributeGroup from '../schema-attribute/attribute-group';
import { FieldTitle } from '../schema-attribute/schema-form-parts';
import messages from './messages';
import { SchemaFormValues } from '.';
import TargetProductTypes from '../../molecules/target-product-types';
import BundleUIAttributes from '../../molecules/bundle-ui-attributes';
import { SchemaConfiguration } from '../schema-configuration';

const GENERAL_INFORMATION = 'general-information';
const CONTAINER_INFORMATION = 'container-information';

/**
 * Only `values` is needed: the fields read and write the Formik state themselves, through the
 * surrounding `<FormikProvider>` (`<Form {...formik} />` still passes everything else along).
 */
type Props = {
  values: SchemaFormValues;
};

const Form: FC<Props> = ({ values }) => {
  const intl = useIntl();
  return (
    <Accordion.Root
      allowsMultipleExpanded
      defaultExpandedKeys={[GENERAL_INFORMATION, CONTAINER_INFORMATION]}
    >
      <Accordion.Item value={GENERAL_INFORMATION}>
        <Accordion.Header>
          <FormattedMessage {...messages.generalInformationTitle} />
        </Accordion.Header>
        <Accordion.Content>
          {/* Two columns of half the container each; the settings below span both. */}
          <Grid
            templateColumns={{
              base: 'minmax(0, 1fr)',
              lg: 'repeat(2, minmax(0, 1fr))',
            }}
            alignItems="start"
            gap="400"
            w="full"
          >
            <Card.Root variant="outlined" colorPalette="neutral" w="full">
              <Card.Body>
                <SchemaConfiguration />
              </Card.Body>
            </Card.Root>
            <TargetProductTypes />
            <Box gridColumn="1 / -1" w="full">
              <BundleUIAttributes />
            </Box>
          </Grid>
        </Accordion.Content>
      </Accordion.Item>
      <Accordion.Item value={CONTAINER_INFORMATION}>
        <Accordion.Header>
          <FormattedMessage {...messages.containerInformationTitle} />
        </Accordion.Header>
        <Accordion.Content>
          <Card.Root variant="outlined" colorPalette="neutral">
            <Card.Body>
              <FieldArray
                validateOnChange={false}
                name="attributes"
                render={({ push, remove }) => (
                  <Stack direction="column" gap="400">
                    <FieldTitle isRequired>
                      <FormattedMessage {...messages.attributesTitle} />
                    </FieldTitle>
                    <Stack direction="row">
                      <Button
                        type="button"
                        variant="outline"
                        colorPalette="primary"
                        onPress={() => push(emptyAttribute)}
                      >
                        <Add />
                        {intl.formatMessage(messages.addAttributeButton)}
                      </Button>
                    </Stack>
                    {values.attributes?.map((_attribute, index) => (
                      <Card.Root
                        key={index}
                        variant="outlined-muted"
                        colorPalette="neutral"
                      >
                        <Card.Body>
                          <AttributeGroup
                            name={`attributes.${index}`}
                            value={values.attributes?.[index]!}
                            remove={() => remove(index)}
                            removeDisabled={
                              index === 0 && values.attributes?.length === 1
                            }
                            isFirstLevel={true}
                          />
                        </Card.Body>
                      </Card.Root>
                    ))}
                  </Stack>
                )}
              />
            </Card.Body>
          </Card.Root>
        </Accordion.Content>
      </Accordion.Item>
    </Accordion.Root>
  );
};
Form.displayName = 'Form';

export default Form;
