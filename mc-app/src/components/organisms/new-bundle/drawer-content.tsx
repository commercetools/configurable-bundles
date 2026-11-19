import { useEffect, useState } from 'react';
import { Stepper } from './stepper';

import SelectBundleTypeStep from './steps/select-bundle-type-step';
import SelectProductStep from './steps/select-product-step';
import ReviewStep from './steps/review-step';
import { Box, Stack } from '@commercetools/nimbus';
import { BundleFormikValues } from '../../molecules/add-new-bundle-button';
import BundleConfigurationStep from './steps/bundle-configuration-step';
import { useFormik } from 'formik';
import { SchemaResponse } from '../../../hooks/use-schema/types';
import { useSchema } from '../../../hooks/use-schema';
import { CONFIGURATION_TYPES_ENUM } from '../../../utils/contants';

type Formik = ReturnType<typeof useFormik>;

interface Props {
  values: BundleFormikValues;
  touched: Formik['touched'];
  errors: Formik['errors'];
  handleChange: Formik['handleChange'];
  handleBlur: Formik['handleBlur'];
  setFieldValue: any;
  currentStep: number;
  nextStep: () => void;
  prevStep: () => void;
}
const DrawerContent = ({
  handleBlur,
  handleChange,
  setFieldValue,
  touched,
  values,
  errors,
  currentStep,
  nextStep,
}: Props) => {
  const [schema, setSchema] = useState<SchemaResponse | undefined>();
  const { getSchema } = useSchema();

  useEffect(() => {
    if (!values.bundleType?.value) {
      // The Bundle Type combobox can be emptied (UI Kit's select could not): drop the stale schema.
      setSchema(undefined);
      return;
    }
    let isStale = false;
    getSchema(values.bundleType?.value).then((schema) => {
      if (!isStale) {
        setSchema(schema);
      }
    });
    return () => {
      isStale = true;
    };
  }, [values.bundleType, getSchema]);

  useEffect(() => {
    if (values?.configurationType === CONFIGURATION_TYPES_ENUM.PRODUCT) {
      setSchema(undefined);
    }
  }, [values.configurationType]);

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <SelectBundleTypeStep
            nextStep={nextStep}
            setFieldValue={setFieldValue}
            values={values}
            errors={errors}
          />
        );
      case 2:
        return (
          <SelectProductStep
            setFieldValue={setFieldValue}
            values={values}
            handleChange={handleChange}
            errors={errors}
            schema={schema}
          />
        );
      case 3:
        return (
          <BundleConfigurationStep
            values={values}
            handleChange={handleChange}
            handleBlur={handleBlur}
            touched={touched}
            errors={errors}
            schema={schema}
          />
        );
      case 4:
        return <ReviewStep values={values} schema={schema} />;
      default:
        return null;
    }
  };

  return (
    <Stack
      direction="column"
      gap="0"
      mx="auto"
      bg="bg"
      borderRadius="200"
      shadow="1"
      px="400"
      pt="0"
      pb="800"
    >
      <Stepper currentStep={currentStep} values={values} />

      <Box display="flex" flexDirection="column" h="full">
        {renderCurrentStep()}
      </Box>
    </Stack>
  );
};

export default DrawerContent;
