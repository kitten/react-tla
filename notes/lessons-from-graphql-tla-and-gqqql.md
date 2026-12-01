# Lessons from graphql-tla and gqqql (read 2026-12-01)

Sources read (local clones; paths are given relative to each repository):

- graphql-tla at `b74c41c` (2026-11-26 19:29 GMT),
  remote `https://github.com/JoviDeCroock/graphql-tla`, published as
  `@0no-co/graphql-tla`. The clone is shallow (one commit, "Publish as
  @0no-co/graphql-tla"), so no development history was available.
  `https://github.com/kitten/graphql-tla` returned 404 on 2026-12-01 (private
  or not at that name); UNVERIFIED which is canonical.
- gqqql (`kitten/gqqql`) at `09d9298`.
- linn (`https://github.com/kitten/linn`) at `da88e09`.

## What graphql-tla does that react-tla should copy

| Practice | Where | Why it matters for React |
|---|---|---|
| A reference that accepts **the set** of allowed results, not one golden answer | `README.md` "Execution is where an executable reference earns its keep"; `docs/conformance.md` lines 1-11 | React's observable behaviour is just as nondeterministic: which lanes a render takes, when it yields, whether a render is discarded. A golden trace would pin one schedule. |
| Contract + step model + refinement proof | `specs/GraphQLResponse.tla` (49 lines, observer contract), `specs/execution.ts` (step executor), `specs/ExecutionConformance.tla` (refinement) | Same split for React: a declarative "what a user can observe" module per API area, an algorithm model of the reconciler piece, and a refinement check between them. |
| Every property must be caught by a mutant that is a plausible bug, checked with only that property enabled | `docs/writing-specs.md` "Mutants"; `scripts/check.mjs`; 312 mutants in `specs/*.mutants.mjs` | Guards against vacuous properties, and against properties that restate the code. The spike's four mutants all bite. |
| Adapter process speaking NDJSON; the kit controls every nondeterministic choice (`call` / `settle`) | `docs/conformance.md` "What your adapter does"; `kit/protocol.schema.json` | The React harness must hand the kit control of yields, event priorities, store writes, promise resolution and time. |
| Kit self-test: deliberately wrong answers must be flagged | `docs/conformance.md` "Self-test" | For React, run mutated reconciler builds as negative controls (spike part 3). |
| Report JSON with per-check status, levels (MUST/SHOULD/INFO), findings; `--strict` turns SHOULD failures into failures | `docs/conformance.md` report format; `docs/kit-areas.md` | Directly reusable shape. React needs an extra axis: where the expected behaviour comes from (docs, tests, comments, observed). |
| Pinned, committed reports for known implementations; a change shows as a diff | `docs/conformance.md` "Keeping it honest"; `conformance/reports/` | One report per React release; regressions and fixes show as diffs. |
| A spec-gaps document with quotes, readings and an independent review | `docs/spec-gaps.md` (661 lines) | React has no spec, so this becomes the main artefact: every reading of docs/tests/comments is recorded. |
| Where the text is silent, follow the implementation and say so | `docs/spec-comparison.md:73` (`@defer`/`@stream` "follow the incremental delivery RFC ... and graphql-js 17.1.0") | React will need this far more often; label it, never hide it. |
| tla-ts (TypeScript subset compiled to TLA+, JS checker), generated `.tla` committed, TLC as fallback via `TLA_CHECKER` | `docs/writing-specs.md`; `kit/checker.mjs` | Same toolchain; the spike ran on `tla-ts@0.0.10` with no JVM. |

## Limits graphql-tla states about itself (and the React analogue)

- **References checked differentially against graphql-js only**, so a misreading
  shared with graphql-js passes everywhere (`README.md` "Limits"; gqqql
  `docs/support/requirements.md` "Risks"). For React the danger is larger: the
  only implementation *is* the oracle for most behaviour. Mitigation in the
  plan: a source hierarchy (docs > tests > comments > observed) and a second,
  independent semantics for the synchronous subset (React-tRace).
- **Bounded fixtures** (lists of at most two items) prove nothing about all
  schemas. React: bounded update counts and tree sizes; add property-based
  runs of the harness beyond the model's bounds, and consider one TLAPS proof
  for the rebase lemma later.
- **Scenario specs model one fixed operation each.** React fixtures will be
  small fixed component trees for the same reason.

## What gqqql decided that carries over

- **Project setup is the first plan** (gqqql LLP 0001): a working empty
  monorepo where later plans land code, specs and checks; no behaviour.
- **pnpm only**, isolated linker, every package declares what it imports,
  vitest, Node 22+, lint only if needed (gqqql `AGENTS.md`, LLP 0001).
- **LLP corpus is the specification** (linn structure: numbered
  `NNNN-slug.explainer.md` / `.guide.md`, metadata block, `Draft`/`Deferred`
  statuses, `@ref LLP NNNN#anchor` sparse references, `check-llp-refs`
  script). LLPs cite only in-repo files; external evidence lives in
  `docs/support/` (gqqql LLP 0002, decided Q3). For React this means a docs
  index (`Docs useState#caveats` style) resolved in `docs/support/`.
- **TLA beside code, changed in the same change**; generated files committed;
  every property has a mutant; each spec header lists the source files it
  models (gqqql LLP 0004 "Spec layout and rules").
- **Strict gate with an explicit allow-list decided from the report, not the
  exit code** (gqqql Q40, LLP 0012 step 1): graphql-tla's kit cannot waive
  single checks, so gqqql keeps `--strict` and passes only if the failing
  checks are exactly the allowed ids. react-tla should build the allow-list
  into its own gate from day one, empty at start, each entry naming a
  decided question.
- **A deliberate departure is a recorded decision, not a silent skip** (Q38:
  positions dropped and the two location checks allowed to fail).
- **Upstream reports wait for the maintainer's go-ahead** (gqqql LLP 0004
  "Disagreements"). Same for anything filed against facebook/react.
- **Do not consult the implementation for design when it is not the
  reference** (gqqql: "Do not consult graphql-js for design, algorithms, tests
  or expected results"). The React analogue cannot be that strict, because
  React is the reference; the plan replaces it with "the reference layer may
  not use implementation vocabulary" (no fibers, bitmasks or linked lists in
  contract modules).
