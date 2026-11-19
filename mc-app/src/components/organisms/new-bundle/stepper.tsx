import { Box, Icon, Stack, Text } from '@commercetools/nimbus';
import { Check, ChevronRight } from '@commercetools/nimbus-icons';
import { BundleFormikValues } from '../../molecules/add-new-bundle-button';
import { useFeatureFlags } from '../../../hooks/use-feature-flags';

export type StepState = 'completed' | 'current' | 'upcoming';

export const Stepper = ({
  currentStep,
  values,
}: {
  currentStep: number;
  values: BundleFormikValues;
}) => {
  const { customObjectBundle, productAttributeBundle } = useFeatureFlags();

  const steps = [
    { title: 'Bundle type', number: 1 },
    { title: 'Main product', number: 2 },
    { title: 'Related products', number: 3 },
    { title: 'Review', number: 4 },
  ];

  const getStepSubtitle = (step: number) => {
    switch (step) {
      case 1:
        return customObjectBundle &&
          productAttributeBundle &&
          values?.configurationType
          ? values.configurationType
          : '';
      case 2:
        return values.bundleType?.value ? values.bundleType?.label : '';
      case 3:
        return '';
      default:
        return '';
    }
  };

  return (
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      gap="0"
      mb="800"
      data-testid="bundle-stepper"
    >
      {steps.map((step, index) => {
        // A step is "active" once it has been reached (the current one and every completed one).
        const isCompleted = currentStep > step.number;
        const isActive = currentStep >= step.number;
        const state: StepState = isCompleted
          ? 'completed'
          : isActive
          ? 'current'
          : 'upcoming';

        return (
          <Stack
            key={step.number}
            direction="row"
            alignItems="center"
            gap="0"
            data-testid={`bundle-step-${step.number}`}
            data-state={state}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <Box
              colorPalette="primary"
              display="flex"
              alignItems="center"
              justifyContent="center"
              boxSize="800"
              borderRadius="full"
              borderWidth="2px"
              borderStyle="solid"
              borderColor={isActive ? 'colorPalette.9' : 'neutral.7'}
              bg={isCompleted ? 'colorPalette.9' : 'transparent'}
              color={
                isCompleted
                  ? 'colorPalette.contrast'
                  : isActive
                  ? 'neutral.12'
                  : 'neutral.11'
              }
            >
              {isCompleted ? (
                <Icon size="2xs" aria-hidden="true">
                  <Check />
                </Icon>
              ) : (
                step.number
              )}
            </Box>
            <Box ml="200" color={isActive ? 'primary.11' : 'neutral.11'}>
              {step.title}
              <Text textStyle="xs">{getStepSubtitle(step.number)}</Text>
            </Box>
            {index < steps.length - 1 && (
              <Icon mx="400" color="neutral.9" aria-hidden="true">
                <ChevronRight />
              </Icon>
            )}
          </Stack>
        );
      })}
    </Stack>
  );
};
