import { StrictMode, useState } from 'react';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { renderApplication } from '../../../../test-utils';
import { CONFIGURATION_TYPES_ENUM } from '../../../../utils/contants';
import { BundleFormikValues } from '../../../molecules/add-new-bundle-button';
import SelectBundleTypeStep from './select-bundle-type-step';

const mockGetSchemas = jest.fn();
jest.mock('../../../../hooks/use-schema', () => ({
  useSchema: () => ({ getSchemas: mockGetSchemas }),
}));

const BOTH = 'custom-object-bundle,product-attribute-bundle';
const CUSTOM_OBJECT_ONLY = 'custom-object-bundle';
const PRODUCT_ATTRIBUTE_ONLY = 'product-attribute-bundle';

const initialValues: BundleFormikValues = {
  createProduct: false,
  selectProduct: true,
  mainProductReference: {},
};

type HostProps = {
  setFieldValue: jest.Mock;
  nextStep: jest.Mock;
  initial?: BundleFormikValues;
  errors?: Record<string, unknown>;
};

// Keeps the values in state like Formik does, and reports every `setFieldValue` call.
const Host = ({
  setFieldValue,
  nextStep,
  initial = initialValues,
  errors = {},
}: HostProps) => {
  const [values, setValues] = useState(initial);
  return (
    <SelectBundleTypeStep
      nextStep={nextStep}
      setFieldValue={(field, value) => {
        setFieldValue(field, value);
        setValues((previous) => ({ ...previous, [field]: value }));
      }}
      values={values}
      errors={errors}
    />
  );
};

const renderStep = (featureFlags: string, props: Partial<HostProps> = {}) => {
  const setFieldValue = jest.fn();
  const nextStep = jest.fn();
  const result = renderApplication(
    <Host setFieldValue={setFieldValue} nextStep={nextStep} {...props} />,
    { environment: { featureFlags } as never }
  );
  return { ...result, setFieldValue, nextStep };
};

const openOptions = async () => {
  const combobox = await screen.findByRole('combobox', { name: 'Bundle Type' });
  await waitFor(() => expect(combobox).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Toggle options' }));
};

const chooseBundleType = async (name: string) => {
  await openOptions();
  const option = await screen.findByRole('option', { name });
  fireEvent.click(option);
};

describe('SelectBundleTypeStep', () => {
  beforeEach(() => {
    mockGetSchemas.mockReset();
    mockGetSchemas.mockResolvedValue([
      { key: 'gaming-pc', value: { name: 'Gaming PC' } },
      { key: 'laptop', value: { name: 'Laptop' } },
    ]);
  });

  describe('when only the product attribute bundle is enabled', () => {
    it('picks the product configuration and skips to the next step', async () => {
      const { setFieldValue, nextStep } = renderStep(PRODUCT_ATTRIBUTE_ONLY);

      await waitFor(() => expect(nextStep).toHaveBeenCalledTimes(1));
      expect(setFieldValue).toHaveBeenCalledWith(
        'configurationType',
        CONFIGURATION_TYPES_ENUM.PRODUCT
      );
      // Nothing to choose on this step.
      expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    });

    it('skips only one step, also when React runs the effects twice (StrictMode)', async () => {
      const setFieldValue = jest.fn();
      const nextStep = jest.fn();
      renderApplication(
        <StrictMode>
          <Host setFieldValue={setFieldValue} nextStep={nextStep} />
        </StrictMode>,
        { environment: { featureFlags: PRODUCT_ATTRIBUTE_ONLY } as never }
      );

      await waitFor(() => expect(nextStep).toHaveBeenCalled());
      expect(nextStep).toHaveBeenCalledTimes(1);
    });
  });

  describe('when only the custom object bundle is enabled', () => {
    it('picks the custom object configuration without skipping the step', async () => {
      const { setFieldValue, nextStep } = renderStep(CUSTOM_OBJECT_ONLY);

      await waitFor(() =>
        expect(setFieldValue).toHaveBeenCalledWith(
          'configurationType',
          CONFIGURATION_TYPES_ENUM.CUSTOM_OBJECT
        )
      );
      expect(nextStep).not.toHaveBeenCalled();
      expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
    });

    it('shows the bundle type picker with the schemas as options', async () => {
      renderStep(CUSTOM_OBJECT_ONLY);

      await openOptions();

      expect(
        await screen.findByRole('option', { name: 'Gaming PC' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('option', { name: 'Laptop' })
      ).toBeInTheDocument();
    });

    it('stores the picked bundle type as { label, value }', async () => {
      const { setFieldValue } = renderStep(CUSTOM_OBJECT_ONLY);
      await waitFor(() => expect(mockGetSchemas).toHaveBeenCalled());

      await chooseBundleType('Gaming PC');

      await waitFor(() =>
        expect(setFieldValue).toHaveBeenCalledWith('bundleType', {
          label: 'Gaming PC',
          value: 'gaming-pc',
        })
      );
    });

    it('shows the stored bundle type in the picker', async () => {
      renderStep(CUSTOM_OBJECT_ONLY, {
        initial: {
          ...initialValues,
          configurationType: CONFIGURATION_TYPES_ENUM.CUSTOM_OBJECT,
          bundleType: { label: 'Laptop', value: 'laptop' },
        },
      });

      const combobox = await screen.findByRole('combobox', {
        name: 'Bundle Type',
      });
      await waitFor(() => expect(combobox).toHaveValue('Laptop'));
    });

    it('shows the validation error of the bundle type', async () => {
      renderStep(CUSTOM_OBJECT_ONLY, {
        errors: { bundleType: { value: 'Select a bundle type' } },
      });

      expect(
        await screen.findByText('Select a bundle type')
      ).toBeInTheDocument();
    });
  });

  describe('when both bundle flavours are enabled', () => {
    it('lets the user choose, without skipping the step', async () => {
      const { setFieldValue, nextStep } = renderStep(BOTH);

      expect(
        await screen.findByRole('heading', { name: 'Select Configuration' })
      ).toBeInTheDocument();
      expect(screen.getByRole('radiogroup')).toBeInTheDocument();
      expect(
        screen.getByRole('radio', { name: 'Product with attributes' })
      ).not.toBeChecked();
      expect(
        screen.getByRole('radio', { name: 'Custom object' })
      ).not.toBeChecked();
      expect(nextStep).not.toHaveBeenCalled();
      expect(setFieldValue).not.toHaveBeenCalled();
    });

    it('stores the chosen configuration type', async () => {
      const { setFieldValue } = renderStep(BOTH);

      fireEvent.click(
        await screen.findByRole('radio', { name: 'Custom object' })
      );
      await waitFor(() =>
        expect(setFieldValue).toHaveBeenCalledWith(
          'configurationType',
          CONFIGURATION_TYPES_ENUM.CUSTOM_OBJECT
        )
      );
      expect(
        screen.getByRole('radio', { name: 'Custom object' })
      ).toBeChecked();

      fireEvent.click(
        screen.getByRole('radio', { name: 'Product with attributes' })
      );
      await waitFor(() =>
        expect(setFieldValue).toHaveBeenLastCalledWith(
          'configurationType',
          CONFIGURATION_TYPES_ENUM.PRODUCT
        )
      );
    });

    it('enables the bundle type picker only for the custom object configuration', async () => {
      renderStep(BOTH, {
        initial: {
          ...initialValues,
          configurationType: CONFIGURATION_TYPES_ENUM.PRODUCT,
        },
      });

      expect(
        await screen.findByText('Please continue to the next step')
      ).toBeVisible();
      expect(screen.getByRole('combobox', { hidden: true })).toBeDisabled();

      fireEvent.click(screen.getByRole('radio', { name: 'Custom object' }));

      await waitFor(() =>
        expect(
          screen.getByRole('combobox', { name: 'Bundle Type' })
        ).toBeEnabled()
      );
    });

    it('keeps the arrow keys of the bundle type picker away from the radio group', async () => {
      const { setFieldValue } = renderStep(BOTH, {
        initial: {
          ...initialValues,
          configurationType: CONFIGURATION_TYPES_ENUM.CUSTOM_OBJECT,
        },
      });

      const combobox = await screen.findByRole('combobox', {
        name: 'Bundle Type',
      });
      act(() => combobox.focus());
      fireEvent.keyDown(combobox, { key: 'ArrowDown' });
      fireEvent.keyDown(combobox, { key: 'ArrowUp' });

      expect(setFieldValue).not.toHaveBeenCalledWith(
        'configurationType',
        expect.anything()
      );
      expect(
        screen.getByRole('radio', { name: 'Custom object' })
      ).toBeChecked();
    });
  });
});
