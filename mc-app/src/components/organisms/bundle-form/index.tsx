import React, { useEffect, useMemo, useState } from 'react';
import { Formik } from 'formik';
import { Button, FormActionBar, ModalPage, Stack } from '@commercetools/nimbus';
import { ChevronLeft, ChevronRight } from '@commercetools/nimbus-icons';
import DrawerContent from '../new-bundle/drawer-content';
import { BundleFormikValues } from '../../molecules/add-new-bundle-button';
import { useCloseModalConfirmation } from '../../../hooks/use-close-modal-confirmation';

interface BundleFormProps {
  initialValues: BundleFormikValues;
  isModalOpen: boolean;
  closeModal: () => void;
  onSubmit: (values: BundleFormikValues) => Promise<void>;
}

const BundleForm: React.FC<React.PropsWithChildren<BundleFormProps>> = ({
  initialValues,
  isModalOpen,
  children,
  closeModal,
  onSubmit,
}) => {
  const [currentStep, setCurrentStep] = useState(1);

  const title = useMemo(() => {
    return initialValues.mainProductReference?.id
      ? 'Edit bundle'
      : 'Add new bundle';
  }, [initialValues.mainProductReference?.id]);

  const nextStep = () => {
    setCurrentStep((prev) => Math.min(prev + 1, 4));
  };

  const prevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const { ConfirmationModal, showConfirmationModal } =
    useCloseModalConfirmation();

  useEffect(() => {
    if (initialValues.mainProductReference?.id) {
      setCurrentStep(3);
    }
  }, [initialValues.mainProductReference?.id]);

  return (
    <Formik<BundleFormikValues>
      initialValues={initialValues}
      onSubmit={onSubmit}
      enableReinitialize
    >
      {({
        values,
        isValid,
        errors,
        dirty,
        touched,
        isSubmitting,
        resetForm,
        handleChange,
        handleBlur,
        submitForm,
        setFieldValue,
      }) => {
        // Escape, the back control of the top bar and Cancel all go through the same guard: a form
        // with unsaved changes asks for confirmation first.
        const requestClose = () => showConfirmationModal(dirty, closeModal);

        return (
          <>
            {children}
            <ModalPage.Root isOpen={isModalOpen} onClose={requestClose}>
              <ModalPage.TopBar
                // Nimbus shows this as the breadcrumb of the page `onClose` goes back to: the bundle
                // list, which the app's menu (custom-application-config.mjs) calls "Bundles".
                previousPathLabel="Bundles"
                currentPathLabel={title}
              />
              <ModalPage.Header>
                <ModalPage.Title>{title}</ModalPage.Title>
              </ModalPage.Header>
              <ModalPage.Content>
                <DrawerContent
                  currentStep={currentStep}
                  nextStep={nextStep}
                  prevStep={prevStep}
                  setFieldValue={setFieldValue}
                  handleChange={handleChange}
                  handleBlur={handleBlur}
                  touched={touched}
                  values={values}
                  errors={errors}
                />
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  borderTopWidth="1px"
                  borderTopStyle="solid"
                  borderTopColor="neutral.6"
                  p="400"
                >
                  <Button
                    type="button"
                    variant="outline"
                    colorPalette="primary"
                    onPress={prevStep}
                    isDisabled={currentStep === 1}
                  >
                    <ChevronLeft />
                    Back
                  </Button>
                  {currentStep < 4 && (
                    <Button
                      type="button"
                      variant="solid"
                      colorPalette="primary"
                      onPress={nextStep}
                    >
                      Next
                      <ChevronRight />
                    </Button>
                  )}
                </Stack>
              </ModalPage.Content>
              <ModalPage.Footer>
                <FormActionBar
                  saveLabel="Confirm"
                  isSaveDisabled={
                    isSubmitting || !dirty || !isValid || currentStep !== 4
                  }
                  isSaveLoading={isSubmitting}
                  onSave={() => {
                    void submitForm();
                  }}
                  onCancel={requestClose}
                />
              </ModalPage.Footer>
            </ModalPage.Root>
            <ConfirmationModal
              onCloseConfirmation={() => {
                resetForm();
                closeModal();
              }}
            />
          </>
        );
      }}
    </Formik>
  );
};

export default BundleForm;
