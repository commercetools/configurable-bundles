import { useState } from 'react';
import { useShowNotification } from '@commercetools-frontend/actions-global';
import {
  DOMAINS,
  NOTIFICATION_KINDS_SIDE,
} from '@commercetools-frontend/constants';
import { Button } from '@commercetools/nimbus';
import { Add } from '@commercetools/nimbus-icons';
import { useConfigurableBundles } from '../../hooks/use-configurable-bundles';
import { CONFIGURATION_TYPES_ENUM } from '../../utils/contants';
import BundleForm from '../organisms/bundle-form';

export type BundleFormikValues = {
  createProduct: boolean;
  selectProduct: boolean;
  configurationType?: CONFIGURATION_TYPES_ENUM;
  bundleType?: {
    label: string;
    value: string;
  };
  bundleConfiguration?: any;
  mainProductReference?: {
    id?: string;
    masterVariant?: {
      sku?: string;
      attributes?: any;
    };
  };
};

const AddNewBundleButton = ({ onSuccess }: { onSuccess?: () => void }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  const showNotification = useShowNotification();
  const { createBundle } = useConfigurableBundles();

  const handleSubmit = async (values: BundleFormikValues) => {
    await createBundle(values)
      .then(() => {
        showNotification({
          kind: NOTIFICATION_KINDS_SIDE.success,
          domain: DOMAINS.SIDE,
          text: 'Bundle created successfully',
        });
        closeModal();
        onSuccess?.();
      })
      .catch((err) => {
        showNotification({
          kind: NOTIFICATION_KINDS_SIDE.error,
          domain: DOMAINS.SIDE,
          text: err.message || 'Failed to create bundle',
        });
      });
  };

  return (
    <BundleForm
      initialValues={{
        createProduct: false,
        selectProduct: true,
        mainProductReference: {},
      }}
      isModalOpen={isModalOpen}
      closeModal={closeModal}
      onSubmit={handleSubmit}
    >
      <Button
        type="button"
        variant="outline"
        colorPalette="primary"
        onPress={openModal}
        data-testid="add-bundle-button"
      >
        <Add />
        Add new bundle
      </Button>
    </BundleForm>
  );
};

export default AddNewBundleButton;
