import { useApplicationContext } from '@commercetools-frontend/application-shell-connectors';
import { NO_VALUE_FALLBACK } from '@commercetools-frontend/constants';
import {
  Alert,
  ConfirmationDialog,
  DataTable,
  Icon,
  IconButton,
  Link,
  Skeleton,
  Text,
  type DataTableColumnItem,
  type DataTableRowItem,
} from '@commercetools/nimbus';
import { Delete, OpenInNew } from '@commercetools/nimbus-icons';
import { useState } from 'react';
import { useHistory } from 'react-router-dom';
import { useConfigurableBundles } from '../../../hooks/use-configurable-bundles';
import { BundleResponse } from '../../../hooks/use-configurable-bundles/types';
import ReferenceText from '../reference-input/reference-text';

const BundlesTable = ({
  parentUrl,
  bundles,
  onDeleted,
}: {
  parentUrl: string;
  bundles: BundleResponse[];
  onDeleted?: () => void;
}) => {
  const { push } = useHistory();
  const context = useApplicationContext();
  const { deleteBundleObject } = useConfigurableBundles();
  const [pendingDeleteKey, setPendingDeleteKey] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const getExternalUrl = (id: string) =>
    `/${context.project?.key}/products/${id}`;

  const handleDeleteClick = (key: string) => {
    setPendingDeleteKey(key);
  };

  const handleConfirm = async () => {
    const key = pendingDeleteKey;
    if (!key) return;
    setIsDeleting(true);
    try {
      await deleteBundleObject(key);
    } finally {
      setIsDeleting(false);
    }
    setPendingDeleteKey(null);
    onDeleted?.();
  };

  const handleClose = () => {
    setPendingDeleteKey(null);
  };

  // The delete and link controls need no `stopPropagation`: Nimbus `DataTable` does not call
  // `onRowAction` for clicks that land on a button or another focusable element inside a cell.
  const columns: DataTableColumnItem<BundleResponse>[] = [
    {
      id: 'product',
      header: 'Product',
      accessor: (row) => {
        const id = row.value?.mainProductReference?.id;
        if (!id) return NO_VALUE_FALLBACK;
        return (
          <ReferenceText
            value={{ id, typeId: 'product' }}
            loadingFallback={<Skeleton w="120px" h="14px" />}
          />
        );
      },
    },
    {
      id: 'type',
      header: 'Type',
      accessor: (row) => row.value?.bundleType?.label || NO_VALUE_FALLBACK,
    },
    {
      id: 'key',
      header: 'key',
      accessor: (row) => row.key || NO_VALUE_FALLBACK,
    },
    {
      id: 'mainProduct',
      header: 'Main Product',
      accessor: (row) => (
        <Link
          href={getExternalUrl(row.value?.mainProductReference?.id || '')}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open main product"
        >
          <Icon as={OpenInNew} size="xs" />
        </Link>
      ),
    },
    {
      id: 'delete',
      header: '',
      accessor: (row) => (
        <IconButton
          aria-label="Delete bundle"
          variant="ghost"
          colorPalette="neutral"
          size="md"
          onPress={() => handleDeleteClick(row.key)}
        >
          <Delete />
        </IconButton>
      ),
    },
  ];

  if (!bundles?.length) {
    return (
      <Alert.Root colorPalette="critical" variant="outlined">
        <Alert.Description>No bundles found</Alert.Description>
      </Alert.Root>
    );
  }

  return (
    <>
      <DataTable<BundleResponse>
        size="md"
        allowsPinning={false}
        columns={columns}
        rows={bundles as DataTableRowItem<BundleResponse>[]}
        onRowAction={(row) => push(`${parentUrl}/bundle/${row.key}`)}
      />
      <ConfirmationDialog
        title="Delete bundle"
        intent="destructive"
        isOpen={pendingDeleteKey !== null}
        isConfirmLoading={isDeleting}
        onCancel={handleClose}
        onConfirm={handleConfirm}
      >
        <Text>
          Are you sure you want to delete this bundle? This action cannot be
          undone.
        </Text>
      </ConfirmationDialog>
    </>
  );
};

export default BundlesTable;
