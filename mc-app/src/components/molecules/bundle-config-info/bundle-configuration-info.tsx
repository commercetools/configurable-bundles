import type { ReactNode } from 'react';
import { BundleFormikValues } from '../add-new-bundle-button';
import {
  AttributeValue,
  SchemaResponse,
} from '../../../hooks/use-schema/types';
import {
  getDisplayAttributes,
  getDisplayValues,
  isPlainObject,
} from '../../../utils/form-utils';
import { FormattedDate } from 'react-intl';
import { Box, Text } from '@commercetools/nimbus';
import ReferenceText from '../../organisms/reference-input/reference-text';
import startCase from 'lodash/startCase';

interface Props {
  values: BundleFormikValues;
  schema?: SchemaResponse;
}

function hasValue(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value !== '';
  if (Array.isArray(value)) return value.some(hasValue);
  if (isPlainObject(value as object)) {
    return Object.values(value as object).some(hasValue);
  }
  return true;
}

function isReferenceObject(
  v: unknown
): v is { id?: string; key?: string; typeId: string } {
  return (
    isPlainObject(v as object) &&
    typeof (v as any).typeId === 'string' &&
    (typeof (v as any).id === 'string' || typeof (v as any).key === 'string')
  );
}

type Position = {
  /** Inside another nested block: no space above it. */
  inNested?: boolean;
  /** Directly inside a list item: no rule and no indent, the item is the frame. */
  inListItem?: boolean;
};

/** A block of nested values, ruled off from the line it belongs to. */
function NestedBlock({
  inNested,
  inListItem,
  children,
}: Position & { children: ReactNode }) {
  if (inListItem) {
    return <Box>{children}</Box>;
  }
  return (
    <Box
      mt={inNested ? 0 : '200'}
      pl="400"
      borderLeft="solid-25"
      borderColor="neutral.7"
    >
      {children}
    </Box>
  );
}

function renderValue(value: any, position: Position = {}) {
  if (isReferenceObject(value)) {
    return <ReferenceText value={value} />;
  }

  if (isPlainObject(value)) {
    return (
      <NestedBlock {...position}>{renderObject(value, false)}</NestedBlock>
    );
  }

  if (Array.isArray(value)) {
    const nonEmpty = value.filter(hasValue);
    return (
      <NestedBlock {...position}>
        {nonEmpty.map((val, index) => (
          <Box
            key={index}
            bg="neutral.2"
            borderRadius="200"
            p="200"
            mb="200"
            _last={{ mb: 0 }}
          >
            {renderValue(val, { inNested: true, inListItem: true })}
          </Box>
        ))}
      </NestedBlock>
    );
  }

  const dateRegex = /\d{4}-\d{2}-\d{2}/;
  if (typeof value === 'string' && value.match(dateRegex)) {
    return value.indexOf('T') >= 0 ? (
      <FormattedDate
        value={value}
        year={'numeric'}
        month={'numeric'}
        day={'numeric'}
        hour={'numeric'}
        minute={'numeric'}
        hour12={true}
        timeZoneName={'short'}
      />
    ) : (
      <FormattedDate
        value={value}
        year={'numeric'}
        month={'numeric'}
        day={'numeric'}
      />
    );
  }

  return value.toString();
}

function renderObject(value: { [key: string]: unknown }, isTopLevel: boolean) {
  const result = Object.entries(value)
    .filter(([, val]) => hasValue(val))
    .map(([key, val]) => (
      <Box key={key} mb={isTopLevel ? '200' : undefined}>
        <Text as="span" fontWeight="700">
          {startCase(key)}:
        </Text>
        &nbsp;
        {renderValue(val, { inNested: !isTopLevel })}
      </Box>
    ));

  return result;
}

const BundleConfigurationInfo = ({ values, schema }: Props) => {
  if (!schema) {
    return null;
  }
  const displayAttributes = getDisplayAttributes(
    schema.value?.attributes as Array<AttributeValue>
  );

  const value =
    !displayAttributes || !displayAttributes.length
      ? values?.bundleConfiguration
      : getDisplayValues(values?.bundleConfiguration || {}, displayAttributes);

  return (
    <Box>
      {renderObject(!value ? values?.bundleConfiguration : value, true)}
    </Box>
  );
};

export default BundleConfigurationInfo;
