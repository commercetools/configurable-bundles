# Features

A code-derived inventory of what this repo implements, with the key file paths. Start
with the [README](README.md) for what the project is for and how to run it; this page is
the detailed list, including the known gaps at the end.

A Merchant Center Custom Application (`mc-app`) for authoring configurable product
bundles, deployed through commercetools Connect as the single `connect.yaml` application.

## Bundle schema authoring (mc-app)

- Schema builder for reusable bundle templates: define an arbitrary tree of attributes
  with types String, LocalizedString, Number, Boolean, Money, LocalizedMoney, Date,
  Time, DateTime, Enum, LocalizedEnum, Object (nested), and Reference, each markable as
  required and/or a "set" (array) (`mc-app/src/components/organisms/schema-attribute/attribute.tsx`,
  `mc-app/src/utils/contants.ts`)
- Array attributes pick their own selection UI (dropdown, checkbox, radio, or "all"),
  and first-level array/object attributes can be flagged to render as their own tab
  (`mc-app/src/components/organisms/schema-attribute/attribute.tsx`)
- Reference-type attributes can point at almost any commercetools resource — product,
  category, cart, cart-discount, channel, customer, customer-group, discount-code,
  key-value-document, order, payment, product-discount, product-price, product-type,
  shipping-method, shopping-list, state, store, tax-category, type — each with its own
  typeahead search component
  (`mc-app/src/components/organisms/reference-input/search-components/*`)
- A schema targets one or more product types and names the single product attribute
  that will carry the bundle link on a product of that type
  (`mc-app/src/components/molecules/target-product-types/index.tsx`)
- Bundle UI settings on a schema choose a configuration "shape" (component-selection,
  preset-configs, base-with-addons, mix-and-match, tiered-selection, package-deals,
  subscription-bundle, dynamic-bundle) and a display mode (wizard, accordion, tabs,
  grid, sidebar, carousel, comparison, tree, modal-sequence, matrix, timeline,
  floating-panels, split-view, stepper), plus progress-bar and skip-step toggles
  (`mc-app/src/components/molecules/bundle-ui-attributes/index.tsx`). These settings are
  saved with the schema; this repo does not include a storefront or API that acts on them
  (see Known gaps below)
- Two bundle authoring flows, toggled by the `BUNDLE_FEATURE_FLAGS` env var
  (`custom-object-bundle`, `product-attribute-bundle`); when only one flag is enabled
  the type-selection step is skipped and defaulted automatically
  (`mc-app/src/hooks/use-feature-flags.ts`,
  `mc-app/src/components/organisms/new-bundle/steps/select-bundle-type-step.tsx`)
  - **Custom object bundle**: the bundle configuration is written to its own custom
    object, and the product is updated with a `key-value-document` reference attribute
    pointing at it (`mc-app/src/hooks/use-configurable-bundles/index.ts`)
  - **Product attribute bundle**: the selected values are written directly onto the
    main product's own attributes, using the target product type's attribute
    definitions to coerce types (`mc-app/src/utils/attributes.ts`,
    `mc-app/src/hooks/use-configurable-bundles/index.ts`)
- New Bundle wizard: a multi-step drawer (select type → pick product → configure the
  schema-driven fields, including nested/array attributes → review), with an
  unsaved-changes confirmation guard on close and auto-scroll to a newly added
  included-product row (`mc-app/src/components/organisms/new-bundle/*`,
  `mc-app/src/hooks/use-close-modal-confirmation.tsx`)
- Bundle list and detail pages: sortable table of bundles with delete-with-confirmation
  and list reload after create/delete, and a detail view that renders the resolved
  custom-object configuration read back from commercetools
  (`mc-app/src/components/organisms/bundles-table/index.tsx`,
  `mc-app/src/components/pages/bundle-list-page.tsx`,
  `mc-app/src/components/organisms/bundle-configuratiom-details/*`)
- Product creation form for authoring a bundle's target product directly from the app,
  deriving slug/key/SKU from the localized name as it's typed
  (`mc-app/src/components/molecules/product-form/create-product-form.tsx`)
- English and German UI translations (`mc-app/src/i18n/data/en.json`, `de.json`)

## Connect Cloud deployment

- `connect.yaml` deploys `mc-app` as a `merchant-center-custom-application`
  (`connect.yaml`)

## Known gaps

- This repo only authors bundles. It has no storefront component or API that resolves a
  bundle, validates a shopper's selections, or adds a bundle to a cart, so the schema's
  `bundleUISettings` (configuration shape and display mode) are stored but not acted on
  here.
- `yarn typecheck` in `mc-app` reports 112 errors, all in `src` and mostly generated `.graphql`
  module imports and unused variables, and `yarn lint` reports 76 errors (mostly
  `no-explicit-any`) plus 19 warnings. `yarn build` and `yarn test` pass (31 specs, 240 tests).
  The specs run in jsdom: the Merchant Center shell, the real APIs and the visual result are not
  covered by automated tests.
