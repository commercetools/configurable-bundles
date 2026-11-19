import { useApplicationContext } from '@commercetools-frontend/application-shell-connectors';
import { Stack } from '@commercetools/nimbus';
import { useFormikContext } from 'formik';
import get from 'lodash/get';
import { FC } from 'react';
import { AttributeValue } from '../../../hooks/use-schema/types';
import { createLocalizedString } from '../../../utils/localized-string';
import { ATTRIBUTES, REFERENCE_BY, TYPES } from '../../../utils/contants';
import Attribute from './attribute';
import EnumAttributes from './enum-attributes';
import LocalizedEnumAttributes from './localized-enum-attributes';
import ObjectAttributes from './object-attributes';
import ReferenceAttribute from './reference-attribute';
import ReferenceUISettings from './reference-ui-settings';

type Props = {
  /** The Formik path of the attribute, e.g. `attributes.0`. */
  name: string;
  value: AttributeValue;
  remove: () => void;
  removeDisabled?: boolean;
  isDisplayed?: boolean;
  isFirstLevel?: boolean;
};

const AttributeGroup: FC<Props> = ({
  name,
  value,
  remove,
  removeDisabled,
  isDisplayed,
  isFirstLevel,
}) => {
  const { setFieldValue } = useFormikContext();
  const { projectLanguages } = useApplicationContext((context) => ({
    projectLanguages: context.project?.languages ?? [],
  }));

  /**
   * Picking a type that has sub-forms (object, reference, enum, localized enum) first seeds the
   * data of that sub-form, then stores the type. Same two writes, in the same order, as before.
   */
  function onTypeChange(type: string) {
    if (type === TYPES.Object) {
      void setFieldValue(`${name}.${ATTRIBUTES.Attributes}`, [
        {
          name: '',
          type: '',
          set: false,
          required: false,
        },
      ]);
    } else if (type === TYPES.Reference) {
      void setFieldValue(`${name}.${ATTRIBUTES.Reference}`, {
        by: REFERENCE_BY.Id,
        type: '',
      });
    } else if (type === TYPES.Enum) {
      void setFieldValue(`${name}.${ATTRIBUTES.Enum}`, [
        { value: '', label: '' },
      ]);
    } else if (type === TYPES.LocalizedEnum) {
      void setFieldValue(`${name}.${ATTRIBUTES.LocalizedEnum}`, [
        {
          value: '',
          label: createLocalizedString(projectLanguages),
        },
      ]);
    }

    void setFieldValue(`${name}.${ATTRIBUTES.Type}`, type);
  }

  return (
    <Stack direction="column" gap="400">
      <Attribute
        name={name}
        value={value}
        onTypeChange={onTypeChange}
        remove={remove}
        removeDisabled={removeDisabled}
        isDisplayed={isDisplayed}
        isFirstLevel={isFirstLevel}
      />
      {value.type === TYPES.Object && (
        <ObjectAttributes
          object={value.name}
          isDisplayed={get(value, ATTRIBUTES.Display)}
          name={`${name}.${ATTRIBUTES.Attributes}`}
          value={get(value, ATTRIBUTES.Attributes)}
        />
      )}
      {value.type === TYPES.Reference && (
        <Stack direction="row" gap="200">
          <ReferenceAttribute
            name={`${name}.${ATTRIBUTES.Reference}`}
            value={get(value, ATTRIBUTES.Reference)}
          />
          <ReferenceUISettings name={name} value={value} />
        </Stack>
      )}
      {value.type === TYPES.Enum && (
        <EnumAttributes
          name={`${name}.${ATTRIBUTES.Enum}`}
          value={get(value, ATTRIBUTES.Enum)}
        />
      )}
      {value.type === TYPES.LocalizedEnum && (
        <LocalizedEnumAttributes
          name={`${name}.${ATTRIBUTES.LocalizedEnum}`}
          value={get(value, ATTRIBUTES.LocalizedEnum)}
        />
      )}
    </Stack>
  );
};
AttributeGroup.displayName = 'AttributeGroup';

export default AttributeGroup;
