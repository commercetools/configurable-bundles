import { fireEvent, screen } from '@testing-library/react';
import { renderApplication } from '../../../test-utils';
import { ExternalLink } from './external-link';
import ReferenceInput from './index';

describe('ReferenceInput without a search input for the reference', () => {
  // Orders referenced by key have no search input: the reference is typed.
  const reference = { type: 'order', by: 'key' };

  it('shows the stored reference in a text input', () => {
    renderApplication(
      <ReferenceInput
        name="order"
        reference={reference}
        value={{ typeId: 'order', key: 'order-1' }}
        onChange={jest.fn()}
        onBlur={jest.fn()}
      />,
      {}
    );

    expect(screen.getByTestId('field-type-reference')).toHaveValue('order-1');
    expect(screen.getByRole('textbox', { name: 'Reference order' })).toBe(
      screen.getByTestId('field-type-reference')
    );
  });

  it('hands over what is typed as the event of a native input, for the key of the reference', () => {
    const onChange = jest.fn();
    renderApplication(
      <ReferenceInput
        name="order"
        reference={reference}
        value={{ typeId: 'order' }}
        onChange={onChange}
        onBlur={jest.fn()}
      />,
      {}
    );

    fireEvent.change(screen.getByTestId('field-type-reference'), {
      target: { value: 'order-2' },
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({
      target: { name: 'order.key', value: 'order-2' },
      persist: expect.any(Function),
    });
  });

  it('reports the blur', () => {
    const onBlur = jest.fn();
    renderApplication(
      <ReferenceInput
        name="order"
        reference={reference}
        onChange={jest.fn()}
        onBlur={onBlur}
      />,
      {}
    );

    const input = screen.getByTestId('field-type-reference');
    fireEvent.focus(input);
    fireEvent.blur(input);

    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('marks the input as invalid', () => {
    renderApplication(
      <ReferenceInput
        name="order"
        reference={reference}
        hasError
        onChange={jest.fn()}
        onBlur={jest.fn()}
      />,
      {}
    );

    expect(screen.getByTestId('field-type-reference')).toBeInvalid();
  });
});

describe('ExternalLink', () => {
  it('opens the page in a new tab, safely', () => {
    renderApplication(<ExternalLink to="/my-project/products/1" />, {});

    const link = screen.getByRole('link', { name: 'Open in Merchant Center' });
    expect(link).toHaveAttribute(
      'href',
      expect.stringContaining('/my-project/products/1')
    );
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('is named by its text when it has one', () => {
    renderApplication(
      <ExternalLink to="/my-project/products/1">View product</ExternalLink>,
      {}
    );

    expect(
      screen.getByRole('link', { name: 'View product' })
    ).toBeInTheDocument();
  });
});
