import { fireEvent, screen } from '@testing-library/react';
import { renderApplication } from '../../../../test-utils';
import { BundleFormikValues } from '../../../molecules/add-new-bundle-button';
import SelectProductStep from './select-product-step';

// The two forms in the cards have their own specs. Here they are reduced to a Nimbus button each,
// which is what makes the card behaviour worth testing: Nimbus buttons stop their click events.
jest.mock('../../../molecules/select-product-form', () => ({
  __esModule: true,
  default: () => {
    const React = jest.requireActual('react');
    const nimbus = jest.requireActual('@commercetools/nimbus');
    return React.createElement(
      nimbus.Button,
      { onPress: () => {} },
      'Pick product'
    );
  },
}));
jest.mock('../../new-product/add-new-product-button', () => ({
  __esModule: true,
  default: () => {
    const React = jest.requireActual('react');
    const nimbus = jest.requireActual('@commercetools/nimbus');
    return React.createElement(
      nimbus.Button,
      { onPress: () => {} },
      'Create product'
    );
  },
}));

const baseValues: BundleFormikValues = {
  createProduct: false,
  selectProduct: true,
  mainProductReference: {},
};

const renderStep = (values: BundleFormikValues = baseValues) => {
  const setFieldValue = jest.fn();
  renderApplication(
    <SelectProductStep
      handleChange={jest.fn()}
      setFieldValue={setFieldValue}
      values={values}
      errors={{}}
    />,
    {}
  );
  return { setFieldValue };
};

describe('SelectProductStep', () => {
  it('offers to select an existing product or to create a new one', async () => {
    renderStep();

    expect(
      await screen.findByRole('heading', {
        name: 'Select or create the main product',
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Select an existing product' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Create a new product' })
    ).toBeInTheDocument();
    expect(screen.getByTestId('select-existing-product-card')).toBeVisible();
    expect(screen.getByTestId('create-new-product-card')).toBeVisible();
  });

  it('sets createProduct to false when the user interacts with the existing product card', async () => {
    const { setFieldValue } = renderStep({
      ...baseValues,
      createProduct: true,
    });

    fireEvent.click(
      await screen.findByRole('button', { name: 'Pick product' })
    );

    expect(setFieldValue).toHaveBeenCalledTimes(1);
    expect(setFieldValue).toHaveBeenCalledWith('createProduct', false);
  });

  it('sets createProduct to true when the user clicks the button inside the new product card', async () => {
    const { setFieldValue } = renderStep();

    fireEvent.click(
      await screen.findByRole('button', { name: 'Create product' })
    );

    expect(setFieldValue).toHaveBeenCalledTimes(1);
    expect(setFieldValue).toHaveBeenCalledWith('createProduct', true);
  });

  it('also follows a click on the card itself', async () => {
    const { setFieldValue } = renderStep();

    fireEvent.click(await screen.findByTestId('create-new-product-card'));
    expect(setFieldValue).toHaveBeenLastCalledWith('createProduct', true);

    fireEvent.click(screen.getByTestId('select-existing-product-card'));
    expect(setFieldValue).toHaveBeenLastCalledWith('createProduct', false);
  });
});
