# react-tla

Consumer usage for installed packages lives in [skills/react-tla/SKILL.md](skills/react-tla/SKILL.md).
Repository workflow and specification guides live in [llp/0001-project-setup.guide.md](llp/0001-project-setup.guide.md),
[llp/0002-using-llp-in-react-tla.guide.md](llp/0002-using-llp-in-react-tla.guide.md), and the [LLP index](README.md#llp-index).

- Use Node 22+ and `pnpm` (`pnpm exec`, `pnpm dlx`) with the default isolated linker; Yarn 1 runs via Corepack only inside `.react/source`.
- Look up proofs with `pnpm check explain <key>` or `pnpm exec react-tla explain <key>` using one exact, case-sensitive key. Discover keys with `pnpm exec react-tla find [query] [--area <id>] [--json]` and trace evidence with `pnpm exec react-tla explain <key> --walk [--reverse] [--json]` ([README.md#find-a-proof](README.md#find-a-proof)).
- Put rules, justifications, and exceptions only in `llp/` or TLA+ annotations; do not create files under `docs/`. Keep `README.md`, `AGENTS.md`, and `skills/react-tla/SKILL.md` free of personal attribution and dated quotes.
- `package.json` intentionally omits `version`. Preserve the [MIT licence](LICENSE). Do not publish, tag, bump versions, change the licence, rewrite Git history, or file bugs upstream.
- Run `pnpm check llp-refs`, `pnpm check pairing`, and `pnpm test` before heavier checks. `pnpm test`, `--source main`, `--strict` without an adapter, `libraries`, and `gate` require `pnpm build react`. `api-coverage` also requires `pnpm build flight`.
