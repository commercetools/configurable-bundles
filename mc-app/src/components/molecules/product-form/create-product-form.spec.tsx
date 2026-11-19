import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { Formik } from 'formik';
import { renderApplication } from '../../../test-utils';
import type { ProductFormikValues } from '../../organisms/new-product/add-new-product-button';
import CreateProductForm from './create-product-form';

const mockGetProductTypes = jest.fn();

jest.mock('../../../hooks/use-product-type-connector', () => ({
  useProductTypeConnector: () => ({ getProductTypes: mockGetProductTypes }),
}));

// The attributes of the chosen product type have their own form.
jest.mock('./attribute-form', () => ({
  __esModule: true,
  default: () => null,
}));

const initialValues: ProductFormikValues = {
  productDraft: {
    name: {},
    slug: {},
    key: '',
    description: {},
    productType: { typeId: 'product-type' },
    masterVariant: { attributes: [], sku: '' },
  },
};

/** Lets the product types that are requested on mount (and their state update) finish inside `act`. */
const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));

/** The localized fields are groups of one input per language: the input is named after the language. */
const localizedInput = (label: string) =>
  within(screen.getByRole('group', { name: label })).getByRole('textbox');

const renderForm = async () => {
  renderApplication(
    <Formik<ProductFormikValues>
      initialValues={initialValues}
      onSubmit={jest.fn()}
    >
      {({
        values,
        errors,
        touched,
        handleChange,
        handleBlur,
        setFieldValue,
      }) => (
        <>
          <CreateProductForm
            handleChange={handleChange}
            handleBlur={handleBlur}
            setFieldValue={setFieldValue as never}
            touched={touched}
            values={values}
            errors={errors}
          />
          <output data-testid="draft">
            {JSON.stringify(values.productDraft)}
          </output>
        </>
      )}
    </Formik>,
    {}
  );
  await settle();
  return {
    draft: () => JSON.parse(screen.getByTestId('draft').textContent ?? '{}'),
  };
};

describe('CreateProductForm', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockGetProductTypes.mockResolvedValue([
      { id: 'pt-1', name: 'Shirt' },
      { id: 'pt-2', name: 'Shoe' },
    ]);
  });

  it('shows the sections and fields of the product', async () => {
    await renderForm();

    expect(screen.getByText('General info')).toBeInTheDocument();
    expect(screen.getByText('Master variant')).toBeInTheDocument();
    expect(screen.getByText('Product Type')).toBeInTheDocument();
    expect(localizedInput('Name')).toBeInTheDocument();
    expect(localizedInput('Slug')).toBeInTheDocument();
    expect(localizedInput('Description')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Key' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Sku' })).toBeInTheDocument();
    await waitFor(() =>
      expect(mockGetProductTypes).toHaveBeenCalledWith(undefined, 100)
    );
  });

  it('stores the chosen product type by its id', async () => {
    const { draft } = await renderForm();
    await waitFor(() => expect(mockGetProductTypes).toHaveBeenCalled());

    fireEvent.click(screen.getByRole('button', { name: /Select/ }));
    fireEvent.click(await screen.findByRole('option', { name: 'Shoe' }));

    await waitFor(() =>
      expect(draft().productType).toEqual({
        typeId: 'product-type',
        id: 'pt-2',
      })
    );
  });

  it('stores what is typed for each localized field under its language', async () => {
    const { draft } = await renderForm();

    fireEvent.change(localizedInput('Description'), {
      target: { value: 'A fast bike' },
    });

    await waitFor(() =>
      expect(draft().description).toEqual({ en: 'A fast bike' })
    );
  });

  it('derives the slug, key and sku from the name once the typing stopped, and keeps the name as typed', async () => {
    const { draft } = await renderForm();

    fireEvent.change(localizedInput('Name'), {
      target: { value: 'My Fast Bike!' },
    });

    await waitFor(() => expect(draft().slug).toEqual({ en: 'my-fast-bike' }));
    expect(draft().name).toEqual({ en: 'My Fast Bike!' });
    expect(draft().key).toBe('my-fast-bike');
    expect(draft().masterVariant.sku).toBe('my-fast-bike');
  });

  it('stores the key and the sku as typed', async () => {
    const { draft } = await renderForm();

    fireEvent.change(screen.getByRole('textbox', { name: 'Key' }), {
      target: { value: 'bike-1' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Sku' }), {
      target: { value: 'BIKE-001' },
    });

    await waitFor(() => expect(draft().key).toBe('bike-1'));
    expect(draft().masterVariant.sku).toBe('BIKE-001');
    expect(
      within(document.body).getByRole('textbox', { name: 'Sku' })
    ).toHaveValue('BIKE-001');
  });
});
