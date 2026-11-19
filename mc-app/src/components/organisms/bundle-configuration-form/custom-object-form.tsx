import { useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useFormik } from 'formik';
import {
  Accordion,
  Card,
  Stack,
  ToggleButtonGroup,
} from '@commercetools/nimbus';

import messages from './messages';
import {
  AttributeValue,
  SchemaResponse,
} from '../../../hooks/use-schema/types';
import AttributeField from './attribute-field';
import get from 'lodash/get';
import startCase from 'lodash/startCase';

type Formik = ReturnType<typeof useFormik>;

type Props<T> = {
  schema: SchemaResponse;
  values: T;
  name: string;
  handleChange: Formik['handleChange'];
  touched: Formik['touched'];
  errors: Formik['errors'];
  handleBlur: Formik['handleBlur'];
};

const GENERIC_TAB = '__generic__';
const PANEL_KEY = 'custom-object-information';

function CustomObjectForm<T>({
  values,
  schema,
  touched,
  errors,
  name: parentName,
  handleChange,
  handleBlur,
}: Props<T>) {
  const intl = useIntl();
  const [activeTab, setActiveTab] = useState<string>(GENERIC_TAB);

  const attributes: AttributeValue[] = schema.value?.attributes ?? [];
  const tabAttributes = attributes.filter((a) => a.displayTab);
  const hasTabs = tabAttributes.length > 0;
  const genericAttributes = attributes.filter((a) => !a.displayTab);

  const renderAttributeField = (attribute: AttributeValue, index: number) => {
    const name = `${parentName}.${attribute.name}`;
    return (
      <Card.Root key={index} variant="outlined" size="sm">
        <Card.Body>
          <AttributeField
            type={attribute.type}
            attributes={attribute.attributes}
            reference={attribute.reference}
            options={attribute.enum || attribute.lenum}
            name={name}
            title={attribute.name}
            isRequired={attribute.required}
            isSet={attribute.set}
            value={get(values, name)}
            touched={get(touched, name)}
            errors={get(errors, name)}
            onBlur={handleBlur}
            onChange={handleChange}
          />
        </Card.Body>
      </Card.Root>
    );
  };

  const renderTabButtons = (tabAttributes: AttributeValue[]) => {
    return tabAttributes.map((attr) => (
      <ToggleButtonGroup.Button key={attr.name} id={attr.name}>
        {startCase(attr.name)}
      </ToggleButtonGroup.Button>
    ));
  };

  return (
    <Stack direction="column" gap="400">
      {attributes.length > 0 && (
        <Accordion.Root size="sm" defaultExpandedKeys={[PANEL_KEY]}>
          <Accordion.Item value={PANEL_KEY}>
            <Accordion.Header>
              <FormattedMessage {...messages.customObjectInformationTitle} />
            </Accordion.Header>
            <Accordion.Content>
              {hasTabs ? (
                <Stack direction="column" gap="400">
                  <ToggleButtonGroup.Root
                    aria-label={intl.formatMessage(
                      messages.customObjectInformationTitle
                    )}
                    selectionMode="single"
                    disallowEmptySelection
                    selectedKeys={[activeTab]}
                    onSelectionChange={(keys) => {
                      const [key] = Array.from(keys);
                      if (key !== undefined) {
                        setActiveTab(String(key));
                      }
                    }}
                  >
                    <ToggleButtonGroup.Button id={GENERIC_TAB}>
                      {intl.formatMessage(messages.genericAttributesTab)}
                    </ToggleButtonGroup.Button>
                    {renderTabButtons(tabAttributes)}
                  </ToggleButtonGroup.Root>
                  <Stack direction="column" gap="200">
                    {activeTab === GENERIC_TAB &&
                      genericAttributes.map((attr) =>
                        renderAttributeField(attr, attributes.indexOf(attr))
                      )}
                    {tabAttributes.map(
                      (attr) =>
                        activeTab === attr.name &&
                        renderAttributeField(attr, attributes.indexOf(attr))
                    )}
                  </Stack>
                </Stack>
              ) : (
                <Stack direction="column" gap="200">
                  {attributes.map((attribute, index) =>
                    renderAttributeField(attribute, index)
                  )}
                </Stack>
              )}
            </Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>
      )}
    </Stack>
  );
}
CustomObjectForm.displayName = 'CustomObjectForm';

export default CustomObjectForm;
