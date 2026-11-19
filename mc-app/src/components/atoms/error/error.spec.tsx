import { screen } from '@testing-library/react';
import { renderApplication } from '../../../test-utils';
import ErrorState from '.';

describe('ErrorState', () => {
  it('renders the title and the optional message', async () => {
    renderApplication(
      <ErrorState title="Something broke" message="Try again later" />,
      {}
    );

    expect(await screen.findByTestId('error-message')).toHaveTextContent(
      'Something broke'
    );
    expect(screen.getByText('Try again later')).toBeInTheDocument();
  });

  it('renders the title as a level 2 heading', async () => {
    renderApplication(<ErrorState title="Something broke" />, {});

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Something broke' })
    ).toBeInTheDocument();
  });

  it('renders only the title when there is no message', async () => {
    renderApplication(<ErrorState title="Something broke" />, {});

    expect(await screen.findByText('Something broke')).toBeInTheDocument();
    expect(screen.queryByText('Try again later')).not.toBeInTheDocument();
  });
});
