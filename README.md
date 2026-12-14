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

## Find a proof

After install, `pnpm check explain` takes one exact, case-sensitive key.

```sh
pnpm check explain '0329#b1'
pnpm check explain 'SelectorStore#FreshSelection'
pnpm check explain 'tree/l5/library-contracts/SelectorStore.tla#FreshSelection'
pnpm check explain pin-refresh
```

Use an LLP behaviour anchor, a module and property (short name or
repository-relative TLA path, including aliases), or a Flight case ID.
The lookup reads local records without building React or running checks.
Follow the LLP line numbers for premises, exclusions and replay instructions.
Flight results locate recipe mentions, including historical scripts, without
inferring a property binding from a case name.
