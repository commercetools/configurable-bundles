import { FC } from 'react';
import startCase from 'lodash/startCase';
import { Text } from '@commercetools/nimbus';

type Props = {
  type: string;
  title: string;
  isRequired?: boolean;
  reference?: {
    by?: string;
    type?: string;
  };
};

/**
 * The visible label above an attribute's input. The input has the same text as its accessible
 * name (`aria-label`), so this one is not a `<label>` element.
 */
const AttributeLabel: FC<Props> = ({ title, isRequired }) => {
  return (
    <Text as="span" fontWeight="600" textStyle="sm">
      {startCase(title)}
      {isRequired && (
        <Text as="span" aria-hidden="true" color="critical.11">
          {' '}
          *
        </Text>
      )}
    </Text>
  );
};
AttributeLabel.displayName = 'AttributeLabel';
export default AttributeLabel;
