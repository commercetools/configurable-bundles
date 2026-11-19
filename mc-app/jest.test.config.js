process.env.ENABLE_NEW_JSX_TRANSFORM = 'true';

/**
 * @type {import('@jest/types').Config.ProjectConfig}
 */
module.exports = {
  preset: '@commercetools-frontend/jest-preset-mc-app/typescript',
  // Nimbus components need ResizeObserver, matchMedia and friends, which jsdom does not provide.
  // Jest appends these to the preset's own `setupFiles`.
  setupFiles: ['@commercetools/nimbus/setup-jsdom-polyfills'],
};
