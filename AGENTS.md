# react-tla

Consumer usage for installed packages lives in [skills/react-tla/SKILL.md](skills/react-tla/SKILL.md).
Repository workflow and specification guides live in [llp/0001-project-setup.guide.md](llp/0001-project-setup.guide.md),
[llp/0002-using-llp-in-react-tla.guide.md](llp/0002-using-llp-in-react-tla.guide.md), and the [LLP index](README.md#llp-index).

- Use Node 22+ and `pnpm` (`pnpm exec`, `pnpm dlx`) with the default isolated linker; Yarn 1 runs via Corepack only inside `.react/source`.
- Look up proofs with `pnpm check explain <key>` or `pnpm exec react-tla explain <key>` using one exact, case-sensitive key and no lookup flags ([README.md#find-a-proof](README.md#find-a-proof)).
- Put rules, justifications, and exceptions only in `llp/` or TLA+ annotations; do not create files under `docs/`. Keep `README.md`, `AGENTS.md`, and `skills/react-tla/SKILL.md` free of personal attribution and dated quotes ([Q83](llp/0003-sources-and-rulings.explainer.md#q83)).
- `package.json` intentionally omits `version`. Preserve the [MIT licence](LICENSE) ([Q122](llp/0003-sources-and-rulings.explainer.md#q122)). Do not publish, tag, bump versions, change the licence, rewrite Git history ([Q82](llp/0003-sources-and-rulings.explainer.md#q82)), or file bugs upstream ([Q23](llp/0003-sources-and-rulings.explainer.md#q23), [Q79](llp/0003-sources-and-rulings.explainer.md#q79)).
- Run `pnpm check llp-refs`, `pnpm check pairing`, and `pnpm test` before heavier checks. `pnpm test`, `--source main`, `--strict`, `libraries`, and `gate` require `pnpm build react`. `api-coverage` also requires `pnpm build flight`.
