import { useEffect, useState } from 'react';
import { Heading, LoadingSpinner, Stack, Text } from '@commercetools/nimbus';
import AddNewBundleButton from '../molecules/add-new-bundle-button';
import BundlesTable from '../organisms/bundles-table';
import { useFeatureFlags } from '../../hooks/use-feature-flags';
import { useConfigurableBundles } from '../../hooks/use-configurable-bundles';
import { BundleResponse } from '../../hooks/use-configurable-bundles/types';

const BundleListPage = ({ parentUrl }: { parentUrl: string }) => {
  const { customObjectBundle } = useFeatureFlags();
  const { getBundles } = useConfigurableBundles();

  const [bundles, setBundles] = useState<BundleResponse[]>([]);
  const [loading, setLoading] = useState(true);

  const reloadBundles = () => {
    getBundles().then((bundles) => {
      setBundles(bundles);
      setLoading(false);
    });
  };

  useEffect(() => {
    reloadBundles();
  }, []);

  return (
    <Stack direction="column" gap="400" w="full">
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Stack direction="row" gap="400" alignItems="center">
          <Heading as="h2" size="lg">
            Bundles
          </Heading>
          <Text textStyle="xs">{bundles.length} results</Text>
        </Stack>
        <Stack direction="row" gap="400">
          <AddNewBundleButton onSuccess={reloadBundles} />
        </Stack>
      </Stack>
      <Stack direction="column" w="full">
        {customObjectBundle ? (
          <>
            {loading ? (
              <Stack
                direction="row"
                gap="400"
                alignItems="center"
                justifyContent="center"
              >
                <LoadingSpinner />
              </Stack>
            ) : (
              <BundlesTable
                parentUrl={parentUrl}
                bundles={bundles}
                onDeleted={reloadBundles}
              />
            )}
          </>
        ) : (
          <Heading as="h2" size="lg">
            Start creating a bundle by clicking the button above.
          </Heading>
        )}
      </Stack>
    </Stack>
  );
};

export default BundleListPage;
