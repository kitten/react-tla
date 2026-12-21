# react-tla

Consumer usage for installed packages lives in [skills/react-tla/SKILL.md](skills/react-tla/SKILL.md).
Find specifications and ruling evidence in the [LLP index](README.md#llp-index).
For checkout procedures, see [workspace checks and builds](llp/private/0001-project-setup.guide.md),
[authoring LLPs](llp/private/0002-using-llp-in-react-tla.guide.md), [adapter controls](llp/private/adapter-checks.md), [reviewing failures](llp/private/0003-sources-and-rulings.explainer.md),
[checker comparisons](llp/private/0478-checker-choice.explainer.md) and [maintaining evidence](llp/private/0004-conformance-and-verification.explainer.md).

- Use Node 22+ and `pnpm` (`pnpm exec`, `pnpm dlx`) with the default isolated linker; Yarn 1 runs via Corepack only inside `.react/source`.
- Look up proofs with `pnpm check explain <key>` or `pnpm exec react-tla explain <key>` using one exact, case-sensitive key. Discover keys with `pnpm exec react-tla find [query] [--area <id>] [--json]` and trace evidence with `pnpm exec react-tla explain <key> --walk [--reverse] [--json]` ([README.md#find-a-proof](README.md#find-a-proof)).
- Put rules, justifications, and exceptions only in `llp/` or TLA+ annotations; do not create files under `docs/`. Keep `README.md`, `AGENTS.md`, and `skills/react-tla/SKILL.md` free of personal attribution and dated quotes.
- When writing or reviewing an LLP, keep only durable rules, rationale, exceptions and the evidence needed to justify that LLP’s claims. Put one-off run results, investigation history and unrelated findings in the task report. See [LLP authoring](llp/private/0002-using-llp-in-react-tla.guide.md).
- Preserve the [MIT licence](LICENSE). Do not publish, tag, bump versions, change the licence, rewrite Git history, or file bugs upstream.
- Run `pnpm check llp-refs`, `pnpm check pairing`, and `pnpm test` before heavier checks. `pnpm test`, `--source main`, `noop`, `libraries`, and `gate` require `pnpm build react`. On release, `--strict` needs that build when generating `update-queue` checks without an adapter. `api-coverage` also requires `pnpm build flight`.

## Local evidence drafts

**Flight delivery and identity**

- [0130 B8 — Flight’s third iterator read can reject or complete depending on delivery](docs/support/react-bug-surplus-read-draft.md)
- [0138 B6 — Changing Flight pipe timing can replace a null item with a rejection](docs/support/react-bug-late-pipe-draft.md)
- [R-092 — Flight can leave a cyclic Map entry pointing to null after the stream ends](docs/support/react-bug-r092-draft.md)
- [R-093 — Flight splits a shared Map or Set when the bare promise settles first](docs/support/react-bug-r093-draft.md)
- [R-096 — Early demand can replace repeated Blob and FormData values with null in Flight](docs/support/react-bug-r096-draft.md)
- [R-100 — Flight Node client can detach a sibling Uint8Array while decoding a byte stream](docs/support/react-bug-r100-draft.md)

**Renderer identity and selectors**

- [R-207 — Formatting an unmatched :has test selector exhausts the stack](docs/support/react-bug-r207-draft.md)
- [R-237 — An optimistic list row loses its state when its canonical key moves](docs/support/react-bug-r237-draft.md)
- [R-250 — Fragment position reports containment through an unrelated portal target](docs/support/react-bug-r250-draft.md)

**Experimental scheduling, JSX and server behavior**

- [R-039 — A queued root callback escapes cancellation during a suspended gesture commit](docs/support/react-bug-r039-draft.md)
- [R-217 — Experimental server startTransition throws before calling its scope](docs/support/react-bug-r217-draft.md)
- [R-236 — Production JSX tests the separate key while processing a spread key](docs/support/react-bug-r236-draft.md)
- [R-242 — Flight emits the taint error but leaves the Node output open](docs/support/react-bug-r242-draft.md)

**Published tools and compiler behavior**

- [R-291 — jest-react 0.18.0 imports a missing internal test utility](docs/support/react-bug-r291-draft.md)
- [R-334 — Compiler healthcheck omits a component with a Hook error](docs/support/react-bug-r334-draft.md)
- [R-336 — React MCP server rejects compile requests with the locked SDK](docs/support/react-bug-r336-draft.md)
- [R-348 — The JavaScript compiler still emits a cache with noEmit enabled](docs/support/react-bug-r348-draft.md)
- [R-351 — The first compiler guard cannot read the React 19 dispatcher](docs/support/react-bug-r351-draft.md)
- [R-352 — A mounted component disappears from the compiler render counter registry](docs/support/react-bug-r352-draft.md)

**Release regression tests already passing on the pin**

- [R-157 — React 19.3.1 Flight changes a lone surrogate at the end of a long string](docs/support/react-bug-r157-draft.md)
- [R-158 — An interrupted identity update can repeat a useState publication in 19.3.1](docs/support/react-bug-r158-draft.md)

**Documentation clarifications**

- [R-001 — Spell out the notification premise for external store consistency](docs/support/react-docs-r001-draft.md)
- [R-002 — Clarify how render-time state adjustments interact with deferred updates](docs/support/react-docs-r002-draft.md)
- [R-072 — Clarify which host values a layout cleanup can observe](docs/support/react-docs-r072-draft.md)
- [R-412 — Clarify which effects still run when setup or cleanup throws](docs/support/react-docs-r412-draft.md)
