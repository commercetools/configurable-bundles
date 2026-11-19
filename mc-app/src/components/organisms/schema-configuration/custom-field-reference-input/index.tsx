import { FC, useMemo } from 'react';
import messages from '../../schema-details/messages';
import { FormattedMessage } from 'react-intl';
import { useQuery } from '@apollo/client';
import { GRAPHQL_TARGETS } from '@commercetools-frontend/constants';
import GetTypeById from './type-by-id.graphql';
import { useApplicationContext } from '@commercetools-frontend/application-shell-connectors';
import { useNimbusField } from '../../../../hooks/use-nimbus-field';
import { SelectField } from '../../schema-attribute/schema-form-parts';

type Props = {
  /** The Formik path of the field name, e.g. `addToCartConfiguration.customTypeField`. */
  name: string;
  value?: string;
  selectedType?: {
    id: string;
    typeId: string;
  };
};
export const CustomFieldReferenceInput: FC<Props> = ({
  name,
  selectedType,
}) => {
  const { dataLocale } = useApplicationContext((context) => context);
  const field = useNimbusField<string | undefined>(name);

  const { data } = useQuery<
    Record<string, unknown>,
    { locale: string; id?: string }
  >(GetTypeById, {
    variables: {
      id: selectedType?.id,
      locale: dataLocale || '',
    },
    context: {
      target: GRAPHQL_TARGETS.COMMERCETOOLS_PLATFORM,
    },
    skip: !selectedType?.id,
  });

  const options = useMemo(() => {
    const typeDefinition = data?.typeDefinition as
      | { fieldDefinitions?: Array<{ name: string }> }
      | undefined;
    return (
      typeDefinition?.fieldDefinitions?.map((item) => ({
        label: item.name,
        value: item.name,
      })) ?? []
    );
  }, [data]);

  return (
    <SelectField
      name={name}
      label={<FormattedMessage {...messages.customFieldReferenceInputTitle} />}
      options={options}
      value={field.value}
      onChange={field.onChange}
      onBlur={field.onBlur}
    />
  );
};
