import { screen } from '@testing-library/react';
import { renderApplication } from '../../../test-utils';
import Loading from '.';

describe('Loading', () => {
  it('renders the spinner with its test id', async () => {
    renderApplication(<Loading />, {});

    expect(await screen.findByTestId('loading')).toBeInTheDocument();
  });
});
