import {
  Accordion,
  Box,
  ComboBox,
  FormField,
  Heading,
  RadioInput,
  Stack,
  Text,
} from '@commercetools/nimbus';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSchema } from '../../../../hooks/use-schema';
import { CONFIGURATION_TYPES_ENUM } from '../../../../utils/contants';
import { getErrorMessage } from '../../../../utils/field-errors';
import { BundleFormikValues } from '../../../molecules/add-new-bundle-button';
import { useFeatureFlags } from '../../../../hooks/use-feature-flags';

type BundleTypeOption = { label: string; value: string };

interface Props {
  setFieldValue: (field: string, value: any) => void;
  nextStep: () => void;
  values: BundleFormikValues;
  errors: any;
}

interface BundleTypeComboBoxProps {
  options: BundleTypeOption[];
  value?: BundleTypeOption;
  isDisabled: boolean;
  errorMessage?: string;
  onChange: (value: BundleTypeOption | undefined) => void;
}

/**
 * The "Bundle Type" picker. It lists the schemas (loaded once by the step) and stores the picked one as
 * `{ label, value }`, the shape UI Kit's `AsyncSelectField` handed to Formik. UI Kit's `loadOptions`
 * ignored what was typed (it always returned every schema), so the Nimbus default client-side
 * filtering is used here instead of an async search.
 */
const BundleTypeComboBox = ({
  options,
  value,
  isDisabled,
  errorMessage,
  onChange,
}: BundleTypeComboBoxProps) => {
  // Keep the current value selectable while the options are still loading.
  const items = useMemo(() => {
    const list = options.map((option) => ({
      id: option.value,
      name: option.label,
    }));
    if (value?.value && !list.some((item) => item.id === value.value)) {
      list.unshift({ id: value.value, name: value.label });
    }
    return list;
  }, [options, value]);

  return (
    // Arrow keys inside the combobox must not reach the surrounding radio group, which would
    // move the radio selection.
    <Box w="full" maxW="3xl" onKeyDown={(event) => event.stopPropagation()}>
      <FormField.Root
        isInvalid={Boolean(errorMessage)}
        isDisabled={isDisabled}
        data-testid="bundle-type-field"
      >
        <FormField.Label>Bundle Type</FormField.Label>
        <FormField.Input>
          <ComboBox.Root
            items={items}
            selectionMode="single"
            selectedKeys={value?.value ? [value.value] : []}
            onSelectionChange={(keys) => {
              const item = items.find((candidate) => candidate.id === keys[0]);
              onChange(
                item ? { label: item.name, value: String(item.id) } : undefined
              );
            }}
            isDisabled={isDisabled}
            isInvalid={Boolean(errorMessage)}
          >
            <ComboBox.Trigger />
            <ComboBox.Popover>
              <ComboBox.ListBox>
                {(item: { id: string; name: string }) => (
                  <ComboBox.Option id={item.id}>{item.name}</ComboBox.Option>
                )}
              </ComboBox.ListBox>
            </ComboBox.Popover>
          </ComboBox.Root>
        </FormField.Input>
        <FormField.Error>{errorMessage}</FormField.Error>
      </FormField.Root>
    </Box>
  );
};

const SelectBundleTypeStep = ({
  setFieldValue,
  nextStep,
  values,
  errors,
}: Props) => {
  const featureFlags = useFeatureFlags();
  const [defaultOptions, setDefaultOptions] = useState<BundleTypeOption[]>([]);
  const { getSchemas } = useSchema();
  // React StrictMode runs effects twice in development: advance the wizard only once.
  const hasAdvanced = useRef(false);

  const loadOptions = () =>
    getSchemas().then((schemas) => {
      return schemas.map((schema) => ({
        label: schema.value?.name,
        value: schema.key,
      }));
    });

  useEffect(() => {
    loadOptions().then((options) => {
      setDefaultOptions(options as BundleTypeOption[]);
    });
  }, []);

  useEffect(() => {
    if (
      (featureFlags.customObjectBundle &&
        !featureFlags.productAttributeBundle) ||
      (!featureFlags.customObjectBundle && featureFlags.productAttributeBundle)
    ) {
      if (featureFlags.customObjectBundle) {
        setFieldValue(
          'configurationType',
          CONFIGURATION_TYPES_ENUM.CUSTOM_OBJECT
        );
      } else {
        setFieldValue('configurationType', CONFIGURATION_TYPES_ENUM.PRODUCT);
        if (!hasAdvanced.current) {
          hasAdvanced.current = true;
          nextStep();
        }
      }
    }
  }, [featureFlags]);

  const isCustomObject =
    values.configurationType === CONFIGURATION_TYPES_ENUM.CUSTOM_OBJECT;
  const bundleTypeErrorMessage = getErrorMessage(errors.bundleType);

  const renderBundleTypeComboBox = () => (
    <BundleTypeComboBox
      options={defaultOptions}
      value={values.bundleType}
      isDisabled={!isCustomObject}
      errorMessage={bundleTypeErrorMessage}
      onChange={(bundleType) => setFieldValue('bundleType', bundleType)}
    />
  );

  return (
    <>
      {featureFlags.productAttributeBundle &&
        featureFlags.customObjectBundle && (
          <Stack direction="column" gap="400">
            <Heading as="h2" size="md">
              Select Configuration
            </Heading>

            <RadioInput.Root
              name="configurationType"
              aria-label="Select Configuration"
              onChange={(configurationType) =>
                setFieldValue('configurationType', configurationType)
              }
              value={values.configurationType ?? null}
            >
              <Stack direction="column" gap="400">
                <RadioInput.Option value={CONFIGURATION_TYPES_ENUM.PRODUCT}>
                  Product with attributes
                </RadioInput.Option>
                <Accordion.Root
                  size="sm"
                  expandedKeys={
                    values.configurationType ===
                    CONFIGURATION_TYPES_ENUM.PRODUCT
                      ? [CONFIGURATION_TYPES_ENUM.PRODUCT]
                      : []
                  }
                >
                  <Accordion.Item value={CONFIGURATION_TYPES_ENUM.PRODUCT}>
                    <Accordion.Content pl="400">
                      {/* `slot={null}`: inside a React Aria radio group a `Text` needs a slot name, unless
                          it opts out of the group's text context like this. */}
                      <Text slot={null}>Please continue to the next step</Text>
                    </Accordion.Content>
                  </Accordion.Item>
                </Accordion.Root>

                <RadioInput.Option
                  value={CONFIGURATION_TYPES_ENUM.CUSTOM_OBJECT}
                >
                  Custom object
                </RadioInput.Option>
                <Accordion.Root
                  size="sm"
                  expandedKeys={
                    isCustomObject
                      ? [CONFIGURATION_TYPES_ENUM.CUSTOM_OBJECT]
                      : []
                  }
                >
                  <Accordion.Item
                    value={CONFIGURATION_TYPES_ENUM.CUSTOM_OBJECT}
                  >
                    <Accordion.Content pl="400" pb="400">
                      {renderBundleTypeComboBox()}
                    </Accordion.Content>
                  </Accordion.Item>
                </Accordion.Root>
              </Stack>
            </RadioInput.Root>
          </Stack>
        )}
      {featureFlags.customObjectBundle &&
        !featureFlags.productAttributeBundle &&
        renderBundleTypeComboBox()}
    </>
  );
};

export default SelectBundleTypeStep;
