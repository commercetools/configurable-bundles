import { screen, within } from '@testing-library/react';
import { renderApplication } from '../../../test-utils';
import { CONFIGURATION_TYPES_ENUM } from '../../../utils/contants';
import { BundleFormikValues } from '../../molecules/add-new-bundle-button';
import { Stepper } from './stepper';

const baseValues: BundleFormikValues = {
  createProduct: false,
  selectProduct: true,
  mainProductReference: {},
};

const getStep = (number: number) => screen.getByTestId(`bundle-step-${number}`);

describe('Stepper', () => {
  it('shows the four steps with their titles', async () => {
    renderApplication(<Stepper currentStep={1} values={baseValues} />, {});

    expect(await screen.findByText('Bundle type')).toBeInTheDocument();
    expect(screen.getByText('Main product')).toBeInTheDocument();
    expect(screen.getByText('Related products')).toBeInTheDocument();
    expect(screen.getByText('Review')).toBeInTheDocument();
  });

  it('marks the first step as current and the rest as upcoming', async () => {
    renderApplication(<Stepper currentStep={1} values={baseValues} />, {});

    await screen.findByText('Bundle type');
    expect(getStep(1)).toHaveAttribute('data-state', 'current');
    expect(getStep(1)).toHaveAttribute('aria-current', 'step');
    expect(getStep(2)).toHaveAttribute('data-state', 'upcoming');
    expect(getStep(3)).toHaveAttribute('data-state', 'upcoming');
    expect(getStep(4)).toHaveAttribute('data-state', 'upcoming');
    expect(getStep(2)).not.toHaveAttribute('aria-current');
  });

  it('marks the steps before the current one as completed, with a check instead of the number', async () => {
    renderApplication(<Stepper currentStep={3} values={baseValues} />, {});

    await screen.findByText('Bundle type');
    expect(getStep(1)).toHaveAttribute('data-state', 'completed');
    expect(getStep(2)).toHaveAttribute('data-state', 'completed');
    expect(getStep(3)).toHaveAttribute('data-state', 'current');
    expect(getStep(4)).toHaveAttribute('data-state', 'upcoming');

    // Completed steps show a check icon, the others show their number.
    // The icon is decorative (aria-hidden), so it has no role or text to query by.
    // eslint-disable-next-line testing-library/no-node-access
    expect(getStep(1).querySelector('svg')).not.toBeNull();
    expect(within(getStep(1)).queryByText('1')).not.toBeInTheDocument();
    expect(within(getStep(3)).getByText('3')).toBeInTheDocument();
    expect(within(getStep(4)).getByText('4')).toBeInTheDocument();
  });

  it('marks the last step as current with every earlier step completed', async () => {
    renderApplication(<Stepper currentStep={4} values={baseValues} />, {});

    await screen.findByText('Bundle type');
    expect(getStep(3)).toHaveAttribute('data-state', 'completed');
    expect(getStep(4)).toHaveAttribute('data-state', 'current');
  });

  it('shows the picked bundle type as the subtitle of the main product step', async () => {
    renderApplication(
      <Stepper
        currentStep={2}
        values={{
          ...baseValues,
          bundleType: { label: 'Gaming PC', value: 'gaming-pc' },
        }}
      />,
      {}
    );

    expect(await screen.findByText('Gaming PC')).toBeInTheDocument();
    expect(within(getStep(2)).getByText('Gaming PC')).toBeInTheDocument();
  });

  it('shows the configuration type under the first step only when both bundle flavours are enabled', async () => {
    const values = {
      ...baseValues,
      configurationType: CONFIGURATION_TYPES_ENUM.CUSTOM_OBJECT,
    };

    const { unmount } = renderApplication(
      <Stepper currentStep={2} values={values} />,
      {
        environment: {
          featureFlags: 'custom-object-bundle,product-attribute-bundle',
        } as never,
      }
    );
    await screen.findByText('Bundle type');
    expect(
      within(getStep(1)).getByText(CONFIGURATION_TYPES_ENUM.CUSTOM_OBJECT)
    ).toBeInTheDocument();
    unmount();

    // Only one flavour enabled: the type step is skipped, so no subtitle.
    renderApplication(<Stepper currentStep={2} values={values} />, {
      environment: { featureFlags: 'custom-object-bundle' } as never,
    });
    await screen.findByText('Bundle type');
    expect(
      within(getStep(1)).queryByText(CONFIGURATION_TYPES_ENUM.CUSTOM_OBJECT)
    ).not.toBeInTheDocument();
  });
});
