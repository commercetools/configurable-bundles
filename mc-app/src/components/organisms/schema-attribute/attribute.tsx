import { FC, useMemo } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import {
  Checkbox,
  IconButton,
  Stack,
  Text,
  TextInputField,
} from '@commercetools/nimbus';
import { Delete } from '@commercetools/nimbus-icons';
import messages from '../schema-details/messages';
import { AttributeValue } from '../../../hooks/use-schema/types';
import { useNimbusField } from '../../../hooks/use-nimbus-field';
import { ARRAY_DISPLAY_MODE, ATTRIBUTES, TYPES } from '../../../utils/contants';
import { SelectField, VerticalDivider } from './schema-form-parts';

type Props = {
  /** The Formik path of the attribute, e.g. `attributes.0` or `attributes.0.attributes.1`. */
  name: string;
  value: AttributeValue;
  /**
   * Called with the new type. The parent writes it (and the defaults that belong to it) to the
   * form, see `AttributeGroup`.
   */
  onTypeChange: (type: string) => void;
  remove: () => void;
  removeDisabled?: boolean;
  isDisplayed?: boolean;
  isFirstLevel?: boolean;
};

const Attribute: FC<Props> = ({
  name,
  value,
  onTypeChange,
  remove,
  removeDisabled,
  isFirstLevel,
}) => {
  const intl = useIntl();
  // Every hook is called on every render, also for the settings that are only shown sometimes.
  const nameField = useNimbusField<string>(`${name}.${ATTRIBUTES.Name}`);
  const typeField = useNimbusField<string>(`${name}.${ATTRIBUTES.Type}`);
  const requiredField = useNimbusField<boolean | undefined>(
    `${name}.${ATTRIBUTES.Required}`
  );
  const setField = useNimbusField<boolean | undefined>(
    `${name}.${ATTRIBUTES.Set}`
  );
  const displayTabField = useNimbusField<boolean | undefined>(
    `${name}.${ATTRIBUTES.DisplayTab}`
  );
  const arrayDisplayModeField = useNimbusField<string | undefined>(
    `${name}.${ATTRIBUTES.ArrayDisplayMode}`
  );

  const typeOptions = useMemo(
    () => [
      {
        label: intl.formatMessage(messages.stringLabel),
        value: TYPES.String,
      },
      {
        label: intl.formatMessage(messages.localizedStringLabel),
        value: TYPES.LocalizedString,
      },
      {
        label: intl.formatMessage(messages.numberLabel),
        value: TYPES.Number,
      },
      {
        label: intl.formatMessage(messages.booleanLabel),
        value: TYPES.Boolean,
      },
      {
        label: intl.formatMessage(messages.moneyLabel),
        value: TYPES.Money,
      },
      {
        label: intl.formatMessage(messages.localizedMoneyLabel),
        value: TYPES.LocalizedMoney,
      },
      {
        label: intl.formatMessage(messages.dateLabel),
        value: TYPES.Date,
      },
      {
        label: intl.formatMessage(messages.timeLabel),
        value: TYPES.Time,
      },
      {
        label: intl.formatMessage(messages.dateTimeLabel),
        value: TYPES.DateTime,
      },
      {
        label: intl.formatMessage(messages.enumLabel),
        value: TYPES.Enum,
      },
      {
        label: intl.formatMessage(messages.localizedEnumLabel),
        value: TYPES.LocalizedEnum,
      },
      {
        label: intl.formatMessage(messages.objectLabel),
        value: TYPES.Object,
      },
      {
        label: intl.formatMessage(messages.referenceLabel),
        value: TYPES.Reference,
      },
    ],
    [intl]
  );

  const arrayDisplayModeOptions = useMemo(
    () =>
      Object.keys(ARRAY_DISPLAY_MODE).map((key) => ({
        label: key,
        value: ARRAY_DISPLAY_MODE[key],
      })),
    []
  );

  const isRequiredDisabled =
    value.type === TYPES.Object || value.type === TYPES.Boolean;
  const isArray = value.set;
  const isObject = value.type === TYPES.Object;

  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      gap="100"
    >
      <Stack direction="row" gap="200" w="full">
        <TextInputField
          label={<FormattedMessage {...messages.nameTitle} />}
          isRequired
          validationBehavior="aria"
          w="full"
          maxW="xs"
          name={nameField.name}
          value={nameField.value ?? ''}
          onChange={nameField.onChange}
          onBlur={nameField.onBlur}
          touched={nameField.touched}
          errors={nameField.errors}
          renderError={nameField.renderError}
        />
        <SelectField
          name={typeField.name}
          label={<FormattedMessage {...messages.typeTitle} />}
          isRequired
          w="full"
          maxW="xs"
          options={typeOptions}
          value={typeField.value}
          onChange={onTypeChange}
          onBlur={typeField.onBlur}
          isInvalid={typeField.isInvalid}
          errorMessage={typeField.errorMessage}
        />
        <Stack direction="column" gap="200">
          <Text fontWeight="700">
            <FormattedMessage {...messages.attributeSettingsTitle} />
          </Text>
          <Stack direction="row" alignItems="center" gap="300">
            <Checkbox
              data-testid="attribute-required"
              name={requiredField.name}
              isSelected={Boolean(requiredField.value)}
              isDisabled={isRequiredDisabled}
              onChange={requiredField.onChange}
            >
              <FormattedMessage {...messages.requiredTitle} />
            </Checkbox>
            <Checkbox
              name={setField.name}
              isSelected={Boolean(setField.value)}
              onChange={setField.onChange}
            >
              <FormattedMessage {...messages.setTitle} />
            </Checkbox>
            {isFirstLevel && (isArray || isObject) && (
              <Checkbox
                name={displayTabField.name}
                isSelected={Boolean(displayTabField.value)}
                onChange={displayTabField.onChange}
              >
                <FormattedMessage {...messages.displayTabTitle} />
              </Checkbox>
            )}
          </Stack>
        </Stack>
        {isArray && (
          <>
            <VerticalDivider />
            <Stack direction="column" gap="200">
              <Text fontWeight="700">
                <FormattedMessage {...messages.attributeUISettingsTitle} />
              </Text>
              <SelectField
                name={arrayDisplayModeField.name}
                aria-label={intl.formatMessage(messages.arrayDisplayModeTitle)}
                placeholder={intl.formatMessage(messages.arrayDisplayModeTitle)}
                size="sm"
                w="full"
                maxW="2xs"
                options={arrayDisplayModeOptions}
                value={arrayDisplayModeField.value}
                onChange={arrayDisplayModeField.onChange}
                onBlur={arrayDisplayModeField.onBlur}
              />
            </Stack>
          </>
        )}
      </Stack>
      <IconButton
        variant="outline"
        colorPalette="primary"
        aria-label={intl.formatMessage(messages.removeAttributeButton)}
        onPress={remove}
        isDisabled={removeDisabled}
      >
        <Delete />
      </IconButton>
    </Stack>
  );
};
Attribute.displayName = 'Attribute';

export default Attribute;
