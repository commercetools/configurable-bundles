import ContainerForm from './schema-details-form';
import SchemaModalPage from './schema-modal-page';
import { Schema, SchemaResponse } from '../../../hooks/use-schema/types';
import { CONTAINER, useSchema } from '../../../hooks/use-schema';
import { useHistory } from 'react-router-dom';

export type SchemaFormValues = Partial<Schema> & {
  key: string;
};

const SchemaDetails = ({ schema }: { schema: SchemaResponse }) => {
  const { updateSchema, deleteSchema } = useSchema();
  const { goBack } = useHistory();
  const onSubmit = async (values: SchemaFormValues) => {
    await updateSchema(schema.key, {
      name: values.name || '',
      ...(values.targetProductTypes && {
        targetProductTypes: values.targetProductTypes,
      }),
      attributes: values.attributes,
      bundleUISettings: values.bundleUISettings,
      addToCartConfiguration: values.addToCartConfiguration,
    } as Schema);
    goBack();
  };

  const onClose = () => {
    goBack();
  };

  const onDelete = async () => {
    await deleteSchema(schema.key);
    goBack();
  };

  return (
    <ContainerForm
      onSubmit={onSubmit}
      initialValues={{
        key: CONTAINER,
        ...schema.value,
      }}
    >
      {(formProps) => {
        return (
          <SchemaModalPage
            title={'Bundle schema details'}
            isDirty={formProps.isDirty}
            isSubmitting={formProps.isSubmitting}
            isSaveDisabled={!formProps.isDirty}
            onClose={onClose}
            onSave={() => formProps.submitForm()}
            onDelete={() => onDelete()}
          >
            {formProps.formElements}
          </SchemaModalPage>
        );
      }}
    </ContainerForm>
  );
};

export default SchemaDetails;
