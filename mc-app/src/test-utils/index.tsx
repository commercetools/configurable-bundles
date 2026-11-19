import type { ReactElement } from 'react';
import { NimbusProvider } from '@commercetools/nimbus';
import { createApolloClient } from '@commercetools-frontend/application-shell';
import {
  renderApp,
  renderAppWithRedux,
  type TRenderAppOptions,
  type TRenderAppWithReduxOptions,
} from '@commercetools-frontend/application-shell/test-utils';
import ApplicationRoutes from '../routes';
import { entryPointUriPath } from '../constants';

const mergeWithDefaultOptions = (
  options: Partial<TRenderAppOptions> | Partial<TRenderAppWithReduxOptions> = {}
): Partial<TRenderAppOptions> | Partial<TRenderAppWithReduxOptions> => ({
  ...options,
  environment: {
    ...(options.environment || {}),
    entryPointUriPath,
  },
  apolloClient: createApolloClient(),
});

// In the Merchant Center the application shell mounts `NimbusProvider` around the application.
// The app-kit test renderers do not, so Nimbus components would render without their theme.
// The shell passes the user's locale on, and Nimbus inputs parse numbers with it.
const withNimbus = (ui: ReactElement, locale?: string) => (
  <NimbusProvider loadFonts={false} locale={locale}>
    {ui}
  </NimbusProvider>
);

const renderApplication = (
  ui: ReactElement,
  options: Partial<TRenderAppOptions>
) =>
  renderApp(withNimbus(ui, options?.locale), mergeWithDefaultOptions(options));

const renderApplicationWithRedux = (
  ui: ReactElement,
  options: Partial<TRenderAppWithReduxOptions>
) =>
  renderAppWithRedux(
    withNimbus(ui, options?.locale),
    mergeWithDefaultOptions(options)
  );

const renderApplicationWithRoutes = (options: Partial<TRenderAppOptions>) =>
  renderApplication(<ApplicationRoutes />, options);

const renderApplicationWithRoutesAndRedux = (
  options: Partial<TRenderAppWithReduxOptions>
) => renderApplicationWithRedux(<ApplicationRoutes />, options);

export {
  renderApplication,
  renderApplicationWithRedux,
  renderApplicationWithRoutes,
  renderApplicationWithRoutesAndRedux,
};
