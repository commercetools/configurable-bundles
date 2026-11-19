import { useHistory } from 'react-router-dom';
import { CONTAINER, useSchema } from '../../hooks/use-schema';
import ContainerForm from '../organisms/schema-details/schema-details-form';
import SchemaModalPage from '../organisms/schema-details/schema-modal-page';
import type { Schema } from '../../hooks/use-schema/types';

type SchemaFormValues = Partial<Schema> & {
  key: string;
};

const CreateNewSchemaPage = () => {
  const { createScherma } = useSchema();
  const { goBack } = useHistory();

  const onSubmit = async (values: SchemaFormValues) => {
    await createScherma({
      name: values.name || '',
      ...(values.targetProductTypes && {
        targetProductTypes: values.targetProductTypes,
      }),
      attributes: values.attributes,
    } as Schema);
    goBack();
  };

  const onClose = () => {
    goBack();
  };

  return (
    <ContainerForm
      onSubmit={onSubmit}
      initialValues={
        {
          key: CONTAINER,
        } as SchemaFormValues
      }
    >
      {(formProps) => (
        <SchemaModalPage
          title="Create new bundle schema"
          isDirty={formProps.isDirty}
          isSubmitting={formProps.isSubmitting}
          saveLabel="Create"
          onClose={onClose}
          onSave={() => formProps.submitForm()}
        >
          {formProps.formElements}
        </SchemaModalPage>
      )}
    </ContainerForm>
  );
};

export default CreateNewSchemaPage;
