import { fireEvent, screen, within } from '@testing-library/react';
import { Formik, useFormikContext } from 'formik';
import { renderApplication } from '../../../test-utils';
import type { SchemaFormValues } from '../../organisms/schema-details';
import BundleUIAttributes from '.';

const Harness = () => {
  const { values } = useFormikContext<SchemaFormValues>();
  return (
    <>
      <BundleUIAttributes />
      <pre data-testid="values">{JSON.stringify(values.bundleUISettings)}</pre>
    </>
  );
};

const renderSettings = (
  bundleUISettings?: SchemaFormValues['bundleUISettings']
) =>
  renderApplication(
    <Formik<SchemaFormValues>
      initialValues={{ key: 'my-schema', bundleUISettings }}
      onSubmit={jest.fn()}
    >
      <Harness />
    </Formik>,
    {}
  );

const stored = () =>
  JSON.parse(screen.getByTestId('values').textContent ?? 'null');

/** Formik validates after every change, and finishes after the event: waiting for the next
 * query drains it, outside of `act` (a state update after the spec ends would fail it). */
const settle = () => screen.findByTestId('values');

/* eslint-disable testing-library/no-node-access */
const choose = async (fieldName: string, optionName: string) => {
  const root = document
    .querySelector(`select[name="${fieldName}"]`)
    ?.closest('.nimbus-select__root') as HTMLElement;
  fireEvent.click(within(root).getByRole('button'));
  fireEvent.click(await screen.findByRole('option', { name: optionName }));
  await settle();
};
/* eslint-enable testing-library/no-node-access */

const checkbox = (name: string) =>
  screen.getByRole('checkbox', { name }) as HTMLInputElement;

describe('BundleUIAttributes', () => {
  it('stores the configuration type and the display mode as their values', async () => {
    renderSettings();

    await choose('bundleUISettings.configurationType', 'Preset Configs');
    await choose('bundleUISettings.displayMode', 'Grid');

    expect(stored()).toEqual({
      configurationType: 'preset-configs',
      displayMode: 'grid',
    });
  });

  it('shows the stored values', async () => {
    renderSettings({
      configurationType: 'mix-and-match',
      displayMode: 'wizard',
      displayModeProperties: { showProgressBar: true, allowSkipSteps: false },
    } as SchemaFormValues['bundleUISettings']);

    expect(
      await screen.findByRole('button', { name: /Mix And Match/ })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Wizard/ })).toBeInTheDocument();
    expect(checkbox('Show Progress Bar')).toBeChecked();
    expect(checkbox('Allow Skip Steps')).not.toBeChecked();
  });

  it('stores real booleans for the display mode properties, also when they were never set', async () => {
    renderSettings();
    expect(checkbox('Show Progress Bar')).not.toBeChecked();

    fireEvent.click(checkbox('Show Progress Bar'));
    await settle();
    fireEvent.click(checkbox('Allow Skip Steps'));
    await settle();
    expect(stored().displayModeProperties).toEqual({
      showProgressBar: true,
      allowSkipSteps: true,
    });

    fireEvent.click(checkbox('Show Progress Bar'));
    await settle();
    expect(stored().displayModeProperties).toEqual({
      showProgressBar: false,
      allowSkipSteps: true,
    });
  });
});
