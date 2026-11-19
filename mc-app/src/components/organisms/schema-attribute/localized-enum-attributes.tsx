import React, { FC } from 'react';
import upperCase from 'lodash/upperCase';
import { FieldArray } from 'formik';
import { FormattedMessage, useIntl } from 'react-intl';
import { useApplicationContext } from '@commercetools-frontend/application-shell-connectors';
import { Button, Grid, IconButton, Stack } from '@commercetools/nimbus';
import { Add, Delete } from '@commercetools/nimbus-icons';
import messages from '../schema-details/messages';
import { createLocalizedString } from '../../../utils/localized-string';
import { LocalizedEnum } from '../../../hooks/use-schema/types';
import { FieldTitle, NestedBox, TextCell } from './schema-form-parts';

type Props = {
  /** The Formik path of the options, e.g. `attributes.0.lenum`. */
  name: string;
  value: Array<LocalizedEnum>;
};

const LocalizedEnumAttributes: FC<Props> = ({ name, value }) => {
  const intl = useIntl();
  const { projectLanguages } = useApplicationContext((context) => ({
    projectLanguages: context.project?.languages ?? [],
  }));
  const gridColumns = 2 + projectLanguages.length;

  return (
    <NestedBox>
      <FieldArray
        name={name}
        render={({ push, remove }) => (
          <Stack direction="column" gap="200">
            <FieldTitle>
              <FormattedMessage {...messages.enumOptionsTitle} />
            </FieldTitle>
            <Stack direction="row">
              <Button
                data-testid="add-enum-option"
                type="button"
                variant="outline"
                colorPalette="primary"
                onPress={() =>
                  push({
                    value: '',
                    label: createLocalizedString(projectLanguages),
                  })
                }
              >
                <Add />
                {intl.formatMessage(messages.addLabel)}
              </Button>
            </Stack>
            <Grid
              rowGap="200"
              columnGap="400"
              templateColumns={`repeat(${gridColumns}, 1fr)`}
              justifyItems="start"
            >
              <FieldTitle isRequired>
                <FormattedMessage {...messages.keyLabel} />
              </FieldTitle>
              {projectLanguages.map((language) => (
                <FieldTitle key={language} isRequired>
                  <FormattedMessage
                    {...messages.labelLocalizedLabel}
                    values={{ language: upperCase(language) }}
                  />
                </FieldTitle>
              ))}
              <span></span>
              {value.map((_option, index) => (
                <React.Fragment key={index}>
                  <TextCell
                    data-testid={`option-value-${index}`}
                    errorTestId={`option-value-error-${index}`}
                    aria-label={intl.formatMessage(messages.keyLabel)}
                    name={`${name}.${index}.value`}
                  />
                  {projectLanguages.map((language) => (
                    <TextCell
                      key={language}
                      data-testid={`option-label-${index}-${language}`}
                      errorTestId={`option-label-error-${index}-${language}`}
                      aria-label={intl.formatMessage(
                        messages.labelLocalizedLabel,
                        { language: upperCase(language) }
                      )}
                      name={`${name}.${index}.label.${language}`}
                    />
                  ))}
                  <IconButton
                    data-testid={`remove-enum-option-${index}`}
                    variant="outline"
                    colorPalette="primary"
                    aria-label={intl.formatMessage(messages.removeLabel)}
                    isDisabled={index === 0 && value.length === 1}
                    onPress={() => remove(index)}
                  >
                    <Delete />
                  </IconButton>
                </React.Fragment>
              ))}
            </Grid>
          </Stack>
        )}
      />
    </NestedBox>
  );
};
LocalizedEnumAttributes.displayName = 'LocalizedEnumAttributes';

export default LocalizedEnumAttributes;
