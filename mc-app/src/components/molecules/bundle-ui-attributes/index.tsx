import { FC, useMemo } from 'react';
import { FormattedMessage } from 'react-intl';
import { Box, Card, Checkbox, Stack } from '@commercetools/nimbus';
import messages from '../../organisms/schema-details/messages';
import {
  BUNDLE_UI_CONFIGURATION_TYPES,
  BUNDLE_UI_DISPLAY_MODES,
} from '../../../utils/contants';
import { useNimbusField } from '../../../hooks/use-nimbus-field';
import { SelectField } from '../../organisms/schema-attribute/schema-form-parts';

/**
 * The "bundle UI settings" of a schema. The fields read and write the Formik state through the
 * surrounding `<FormikProvider>`.
 */
const BundleUIAttributes: FC = () => {
  const configurationTypeField = useNimbusField<string | undefined>(
    'bundleUISettings.configurationType'
  );
  const displayModeField = useNimbusField<string | undefined>(
    'bundleUISettings.displayMode'
  );
  const showProgressBarField = useNimbusField<boolean | undefined>(
    'bundleUISettings.displayModeProperties.showProgressBar'
  );
  const allowSkipStepsField = useNimbusField<boolean | undefined>(
    'bundleUISettings.displayModeProperties.allowSkipSteps'
  );

  const configurationTypeOptions = useMemo(
    () =>
      Object.keys(BUNDLE_UI_CONFIGURATION_TYPES).map((type) => ({
        label: type,
        value: BUNDLE_UI_CONFIGURATION_TYPES[type],
      })),
    []
  );
  const displayModeOptions = useMemo(
    () =>
      Object.keys(BUNDLE_UI_DISPLAY_MODES).map((type) => ({
        label: type,
        value: BUNDLE_UI_DISPLAY_MODES[type],
      })),
    []
  );

  return (
    <Card.Root variant="elevated" colorPalette="neutral">
      <Card.Body>
        <Stack direction="column" gap="500">
          <Stack direction="row" gap="400" alignItems="flex-start">
            <Box flex="1">
              <SelectField
                name={configurationTypeField.name}
                label={
                  <FormattedMessage
                    {...messages.bundleUISettingsConfigurationTypes}
                  />
                }
                description={
                  <FormattedMessage
                    {...messages.bundleUISettingsConfigurationTypesHint}
                  />
                }
                options={configurationTypeOptions}
                value={configurationTypeField.value || ''}
                onChange={configurationTypeField.onChange}
                onBlur={configurationTypeField.onBlur}
              />
            </Box>
            <Box flex="1">
              <SelectField
                name={displayModeField.name}
                label={
                  <FormattedMessage {...messages.bundleUISettingsDisplayMode} />
                }
                description={
                  <FormattedMessage
                    {...messages.bundleUISettingsDisplayModeHint}
                  />
                }
                options={displayModeOptions}
                value={displayModeField.value || ''}
                onChange={displayModeField.onChange}
                onBlur={displayModeField.onBlur}
              />
            </Box>
          </Stack>
          <Stack direction="row" gap="600" alignItems="center">
            <Checkbox
              name={showProgressBarField.name}
              isSelected={Boolean(showProgressBarField.value)}
              onChange={showProgressBarField.onChange}
            >
              <FormattedMessage {...messages.bundleUISettingsShowProgressBar} />
            </Checkbox>
            <Checkbox
              name={allowSkipStepsField.name}
              isSelected={Boolean(allowSkipStepsField.value)}
              onChange={allowSkipStepsField.onChange}
            >
              <FormattedMessage {...messages.bundleUISettingsAllowSkipSteps} />
            </Checkbox>
          </Stack>
        </Stack>
      </Card.Body>
    </Card.Root>
  );
};

BundleUIAttributes.displayName = 'BundleUIAttributes';

export default BundleUIAttributes;
