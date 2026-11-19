import { Button, Text } from '@commercetools/nimbus';
import { screen } from '@testing-library/react';
import { renderApplication } from '.';

// Guards the Nimbus test setup (jsdom polyfills + `NimbusProvider` in the render helpers),
// so that migrated components can be tested through the same helpers as the rest of the app.
describe('test-utils with Nimbus', () => {
  it('renders Nimbus components through renderApplication', async () => {
    renderApplication(
      <>
        <Text>Bundle name</Text>
        <Button>Save</Button>
      </>,
      {}
    );

    expect(await screen.findByText('Bundle name')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });
});
