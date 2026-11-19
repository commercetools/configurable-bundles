import React from 'react';
import { useHistory, useParams } from 'react-router';
import { useConfigurableBundles } from '../../hooks/use-configurable-bundles';
import { Alert } from '@commercetools/nimbus';
import { BundleResponse } from '../../hooks/use-configurable-bundles/types';
import BundleForm from '../organisms/bundle-form';
import { BundleFormikValues } from '../molecules/add-new-bundle-button';
import {
  DOMAINS,
  NOTIFICATION_KINDS_SIDE,
} from '@commercetools-frontend/constants';
import { useShowNotification } from '@commercetools-frontend/actions-global';

const BundleDetailsPage = ({ linkToWelcome }: { linkToWelcome?: string }) => {
  const { key } = useParams<{ key: string }>();
  const { getBundle, updateBundle } = useConfigurableBundles();
  const history = useHistory();
  const [bundle, setBundle] = React.useState<BundleResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const showNotification = useShowNotification();

  const handleSubmit = async (values: BundleFormikValues) => {
    await updateBundle(key, values)
      .then(() => {
        showNotification({
          kind: NOTIFICATION_KINDS_SIDE.success,
          domain: DOMAINS.SIDE,
          text: 'Bundle created successfully',
        });
        history.replace(linkToWelcome ?? '/');
      })
      .catch((err) => {
        showNotification({
          kind: NOTIFICATION_KINDS_SIDE.error,
          domain: DOMAINS.SIDE,
          text: err.message || 'Failed to create bundle',
        });
      });
  };

  React.useEffect(() => {
    getBundle(key).then((bundleData) => {
      setBundle(bundleData);
      setLoading(false);
    });
  }, [key]);

  if (loading) {
    return (
      <Alert.Root colorPalette="info" variant="outlined">
        <Alert.Description>Loading bundle details...</Alert.Description>
      </Alert.Root>
    );
  }

  if (!bundle) {
    return (
      <Alert.Root colorPalette="critical" variant="outlined">
        <Alert.Description>Bundle not found</Alert.Description>
      </Alert.Root>
    );
  }

  return (
    <BundleForm
      initialValues={{
        ...bundle.value,
        createProduct: false,
        selectProduct: true,
      }}
      isModalOpen={true}
      closeModal={() => history.replace(linkToWelcome ?? '/')}
      onSubmit={handleSubmit}
    ></BundleForm>
  );
};

export default BundleDetailsPage;
