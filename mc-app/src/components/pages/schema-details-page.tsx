import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Alert } from '@commercetools/nimbus';
import { useSchema } from '../../hooks/use-schema';
import { SchemaResponse } from '../../hooks/use-schema/types';
import SchemaDetails from '../organisms/schema-details';

export const SchemaDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const { getSchema } = useSchema();
  const [schema, setSchema] = useState<SchemaResponse | null>(null);
  useEffect(() => {
    getSchema(id).then((schema) => {
      setSchema(schema);
    });
  }, [id]);

  if (!schema) {
    return (
      <Alert.Root colorPalette="info" variant="outlined">
        <Alert.Description>Loading schema...</Alert.Description>
      </Alert.Root>
    );
  }

  return <SchemaDetails schema={schema} />;
};
