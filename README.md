# react-tla

TLA+ models and LLPs check React behaviour and provide public contracts
for models of libraries built on React.

Start with [Project setup](llp/0001-project-setup.guide.md) and browse
the [LLP index](docs/llp-index.md) for Flight, the reconciler, and renderers.

```sh
pnpm install --frozen-lockfile
pnpm check --help
pnpm flight --list
```

Run `pnpm build react` to build the pinned React checkout for conformance.
Use `pnpm check gate` for the full strict gate and `pnpm test` for the test suite.
