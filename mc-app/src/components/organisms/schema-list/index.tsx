import React from 'react';
import {
  Alert,
  Button,
  DataTable,
  Stack,
  type DataTableColumnItem,
  type DataTableRowItem,
} from '@commercetools/nimbus';
import { SchemaResponse } from '../../../hooks/use-schema/types';
import { useHistory } from 'react-router';

type Props = {
  schemas: SchemaResponse[];
};

const columns: DataTableColumnItem<SchemaResponse>[] = [
  {
    id: 'key',
    header: 'Key',
    accessor: (item) => item.key,
  },
  {
    id: 'name',
    header: 'Name',
    accessor: (item) => item.value?.name,
  },
];

const SchemaList: React.FC<Props> = ({ schemas }) => {
  const { push } = useHistory();

  return (
    <Stack direction="column" gap="400">
      <Stack direction="row" alignItems="center" justifyContent="flex-end">
        <Button
          variant="solid"
          colorPalette="primary"
          type="button"
          mb="400"
          onPress={() => push('schema/new')}
        >
          Create a new bundle schema
        </Button>
      </Stack>
      {!schemas?.length && (
        <Alert.Root colorPalette="info" variant="outlined">
          <Alert.Description>No schemas found</Alert.Description>
        </Alert.Root>
      )}
      {schemas?.length > 0 && (
        <DataTable<SchemaResponse>
          // `SchemaResponse` is an interface, which TypeScript does not treat as having the index
          // signature of `DataTableRowItem`. It does have the required `id`.
          rows={schemas as DataTableRowItem<SchemaResponse>[]}
          columns={columns}
          allowsPinning={false}
          onRowAction={(row) => push(`schema/${row.key}`)}
        />
      )}
    </Stack>
  );
};

export default SchemaList;
