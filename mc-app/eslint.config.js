process.env.ENABLE_NEW_JSX_TRANSFORM = 'true';

const mcAppConfig = require('@commercetools-frontend/eslint-config-mc-app');

module.exports = [
  {
    ignores: [
      'node_modules/',
      'build/',
      'dist/',
      'public/',
      '.cache/',
      '.yarn/',
      'src/types/generated/',
    ],
  },
  ...mcAppConfig,
  {
    files: ['**/*.{js,jsx,tsx}'],
    rules: {
      'react/jsx-uses-react': 'off',
      'react/react-in-jsx-scope': 'off',
    },
  },
  {
    // Guard against UI Kit and the styling libraries the Nimbus migration removed
    // (docs/nimbus-migration-plan.md). A later config object replaces the whole
    // `no-restricted-imports` rule, so the base config's lodash entry is repeated here.
    files: ['src/**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'lodash',
              message:
                "Import from 'lodash/<function>' directly for tree-shaking (e.g., import omit from 'lodash/omit').",
            },
            {
              name: '@commercetools-frontend/application-components',
              message:
                'Use the Nimbus equivalent. See docs/nimbus-migration-plan.md.',
            },
            {
              name: 'styled-components',
              message:
                'Use Nimbus style props (Box, Stack, ...). See docs/nimbus-migration-plan.md.',
            },
            {
              name: 'lucide-react',
              message:
                'Use @commercetools/nimbus-icons. See docs/nimbus-migration-plan.md.',
            },
            {
              name: '@emotion/react',
              message:
                'Use Nimbus style props. See docs/nimbus-migration-plan.md.',
            },
          ],
          patterns: [
            {
              group: [
                '@commercetools-uikit/*',
                '@commercetools-frontend/application-components/*',
              ],
              message:
                'UI Kit is being replaced by Nimbus. See docs/nimbus-migration-plan.md.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['eslint.config.js'],
    rules: { 'import/extensions': 'off' },
  },
];
