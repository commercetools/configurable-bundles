import React, { FC } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { FieldArray } from 'formik';
import { Button, Grid, IconButton, Stack } from '@commercetools/nimbus';
import { Add, Delete } from '@commercetools/nimbus-icons';
import messages from '../schema-details/messages';
import { Enum } from '../../../hooks/use-schema/types';
import { FieldTitle, NestedBox, TextCell } from './schema-form-parts';

type Props = {
  /** The Formik path of the options, e.g. `attributes.0.enum`. */
  name: string;
  value: Array<Enum>;
};

const EnumAttributes: FC<Props> = ({ name, value }) => {
  const intl = useIntl();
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
                onPress={() => push({ value: '', label: '' })}
              >
                <Add />
                {intl.formatMessage(messages.addLabel)}
              </Button>
            </Stack>
            <Grid
              rowGap="200"
              columnGap="400"
              templateColumns="repeat(3, 1fr)"
              justifyItems="start"
            >
              <FieldTitle isRequired>
                <FormattedMessage {...messages.keyLabel} />
              </FieldTitle>
              <FieldTitle isRequired>
                <FormattedMessage {...messages.labelLabel} />
              </FieldTitle>
              <span></span>
              {value.map((_option, index) => (
                <React.Fragment key={index}>
                  <TextCell
                    data-testid={`option-value-${index}`}
                    errorTestId={`option-value-error-${index}`}
                    aria-label={intl.formatMessage(messages.keyLabel)}
                    name={`${name}.${index}.value`}
                  />
                  <TextCell
                    data-testid={`option-label-${index}`}
                    errorTestId={`option-label-error-${index}`}
                    aria-label={intl.formatMessage(messages.labelLabel)}
                    name={`${name}.${index}.label`}
                  />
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
EnumAttributes.displayName = 'EnumAttributes';

export default EnumAttributes;
