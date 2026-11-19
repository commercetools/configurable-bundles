# Configurable Bundles

> **commercetools Labs.** This repository is reference code: freely available under the
> [MIT license](LICENSE), shared as-is, and not supported by commercetools. We are glad you are
> using it, and [SUPPORT.md](SUPPORT.md) explains what that means in practice.


Some products are not a single SKU. A starter kit has a base product plus optional add-ons, a
gift box lets the shopper choose its contents, a workstation comes with a few allowed choices
for each part. Modelling those on a commercetools Project is work that teams tend to repeat for
every project.

Configurable Bundles is a Merchant Center custom application that gives merchandisers a way to
do it without writing code:

- **Design a bundle schema.** Build a reusable template from typed attributes — strings,
  numbers, money, enums, nested objects, and references to products, categories and other
  commercetools resources — and choose how each one is selected (dropdown, checkbox, radio).
  A schema targets one or more product types.
- **Configure a bundle for a product.** A step-by-step wizard walks through picking the
  product and filling in the schema-driven fields, including nested and repeated ones.
- **Keep track of them.** A list and a detail view show every bundle in the Project, with
  delete and reload built in.

When it is running, a product in your Project carries a bundle that merchandisers can create
and edit in the Merchant Center, stored either in its own custom object that the product
points to, or as values on the product's own attributes. Your storefront reads it from there
through the commercetools APIs.

[FEATURES.md](FEATURES.md) lists every feature with the files that implement it, and the known
gaps.

## Prerequisites

- A commercetools Project.
- A product type for your bundle products with an attribute that will carry the bundle link — a
  reference to a `key-value-document` for the custom-object flow. The schema you build in the
  Merchant Center names that attribute. [`mc-app/samples/base-with-addons.json`](mc-app/samples/base-with-addons.json)
  is an example schema.
- [Yarn 1](https://classic.yarnpkg.com/) and Node.js 22 (see `mc-app/.nvmrc`).
- To run it in the Merchant Center for real: a
  [custom application registered](https://docs.commercetools.com/merchant-center-customizations/custom-applications)
  in your organization, and commercetools Connect to deploy it.

## Run it locally

```bash
cd mc-app
yarn install
cp .env.example .env     # set INITIAL_PROJECT_KEY and the application values
yarn start
```

## Deploy with Connect

[`connect.yaml`](connect.yaml) deploys `mc-app` as a Merchant Center custom application. Follow
the [commercetools Connect documentation](https://docs.commercetools.com/connect) to publish
and deploy a connector.

## Configuration

| Variable | Description |
|---|---|
| `CUSTOM_APPLICATION_ID` | The ID of the custom application |
| `ENTRY_POINT_URI_PATH` | The entry point URI path (default `configurable-bundles`) |
| `CLOUD_IDENTIFIER` | The cloud identifier, for example `gcp-us` |
| `APPLICATION_URL` | Where the application is hosted |
| `BUNDLE_FEATURE_FLAGS` | Comma-separated feature flags (default `custom-object-bundle`) |
| `INITIAL_PROJECT_KEY` | Local development only: the Project the application opens |

## Feature flags

`BUNDLE_FEATURE_FLAGS` switches between two ways of authoring a bundle:

- `custom-object-bundle`: the bundle is stored in its own custom object, and the product links
  to it through a `key-value-document` reference attribute.
- `product-attribute-bundle`: the chosen values are written straight onto the product's own
  attributes.

With only one flag set, the wizard skips the "which type" step.

## Contributing and support

Issues and pull requests are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md). For what to expect
from us, see [SUPPORT.md](SUPPORT.md). The code is released under the [MIT license](LICENSE).
