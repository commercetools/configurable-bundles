import { useEffect, useState } from 'react';
import { Alert } from '@commercetools/nimbus';
import { useSchema } from '../hooks/use-schema';
import { SchemaResponse } from '../hooks/use-schema/types';
import SchemaList from '../components/organisms/schema-list';
import { useFeatureFlags } from '../hooks/use-feature-flags';
type Props = {
  linkToWelcome: string;
};

const SchemasRoute = (_props: Props) => {
  const { getSchemas } = useSchema();
  const { customObjectBundle } = useFeatureFlags();
  const [schemas, setSchemas] = useState<SchemaResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    setIsLoading(true);
    getSchemas().then((schemas) => {
      setSchemas(schemas);
      setIsLoading(false);
    });
  }, []);

  if (!customObjectBundle) {
    // Same as before the migration: the element is created but never returned, so the page is
    // still rendered when the feature flag is off.
    <Alert.Root colorPalette="info" variant="outlined">
      <Alert.Description>
        Your project is not configured to use this page.
      </Alert.Description>
    </Alert.Root>;
  }

  if (isLoading) {
    return (
      <Alert.Root colorPalette="info" variant="outlined">
        <Alert.Description>Loading schemas...</Alert.Description>
      </Alert.Root>
    );
  }

  return <SchemaList schemas={schemas} />;
};

export default SchemasRoute;
