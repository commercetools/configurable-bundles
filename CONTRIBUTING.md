# Contributing

Thank you for wanting to improve Configurable Bundles. Issues and pull requests are welcome.
This is a commercetools Labs project: it is shared as-is and is not covered by commercetools
support (see [SUPPORT.md](SUPPORT.md)), so we may not be able to answer quickly, but we will
look when we can.

## Before you start

For anything bigger than a small fix, please open an issue first so we can agree on the
direction before you spend time on it. [FEATURES.md](FEATURES.md) lists what exists today and
the known gaps; those gaps are good places to start. The UI is built with the Nimbus design
system (`@commercetools/nimbus`); the commercetools UI Kit is no longer used, and an ESLint rule
fails the lint run if it is imported again. [docs/nimbus-migration-plan.md](docs/nimbus-migration-plan.md)
records how the move was done and which behaviours changed with it.

## Making a change

1. Fork the repository and create a branch from `main`.
2. Make your change in `mc-app`, the Merchant Center custom application that this repository
   contains. It has its own `package.json` and `yarn.lock`; use Yarn 1 and the Node.js version
   in `mc-app/.nvmrc`.
3. Run the checks from inside `mc-app`:

   ```bash
   yarn install
   yarn build
   yarn test
   yarn lint
   yarn typecheck
   ```

   Two honest caveats. `yarn lint` and `yarn typecheck` currently report problems that were
   already there (mostly `no-explicit-any`, formatting, generated `.graphql` imports and unused
   variables), so compare the counts against `main` rather than expecting zero: `yarn lint`
   reports 76 errors and 19 warnings (mostly `no-explicit-any`), and `yarn typecheck` reports
   112 errors, all in `src`. And the specs run in jsdom only, so please also try your change in
   the running app (`yarn start`) and say in the pull request what you checked. Fixes for either
   are very welcome.

4. Open a pull request that explains what changed and why.

## Please keep out of commits

- Credentials, API client secrets and tokens, and your own `.env` files. Only
  `mc-app/.env.example` belongs in the repository.
- Project keys, IDs and URLs from your own commercetools Projects or deployments. Use
  placeholders such as `your-project-key`.

## License

By contributing, you agree that your contribution is licensed under the [MIT license](LICENSE)
that covers this repository.
