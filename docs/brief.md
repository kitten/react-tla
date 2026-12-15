# react-tla: brief

Written 2026-12-01 from Phil Pluckthun's messages and his decisions in the
grilling session of the same day, to seed the repository and the coding
thread. The message excerpts below omit internal coordination details; the requirements below are the
structured reading, with decision ids in brackets (see the
[decision record](../llp/0003-sources-and-rulings.explainer.md#decisions) for the original
numbering and subsequent amendments). See the
[coverage tree](../llp/0000-boundaries.explainer.md), [rulings](../llp/0003-sources-and-rulings.explainer.md#category-counts) and [pinned React source map](../conformance/source-index.md#react-sources).

## Message excerpts

1. "Research what it would take to write a "react-tla" that verifies react
   itself (renderer, state transitions, etc). This would cover interactions
   with react's APIs. Check what we learned from graphql-tla and [prior planning work]
   and plan accordingly."
2. "Could we work forwards adopting what it does, then backwards, checking
   the TLA itself for inconsistencies?"
3. In reply to the first study's claim that the reconciler is "about 30k
   lines of tightly coupled reconciler code with a mutable fiber tree, lanes,
   interruptible rendering and scheduler interplay. Doing that is a
   multi-year research project, on the scale of CompCert or seL4.":
   "In theory though, these all break down into isolated pieces of modelled
   state machines and higher-order interactions as a tree of modeled
   behaviour, correct?"
4. "Can you capture these findings and the goal (react-tla for full API,
   interaction surfaces, e.g. with react-native, React Flight / RSC, and most
   importantly, the renderers and reconciler)? […] For the implementation itself, I reckon, the findings from
   graphql-tla and the TLA pieces (plus LLPs) of [the prior planning corpus] apply. We
   should adopt LLPs in parallel, so we can capture prose-based definitions
   of behaviour too."

5. On how to instrument React (Q2a): "Check what graphql-tla does. The TLAs
   should be derived, so we don't need to keep anything around.
   Consequently, we could consider a patched fork with patches kept locally
   maybe? Also check if "2g" (github.com/kitten/2g) gives you better
   instrumentation than what you'd add manually".
6. On the north star: "We should also record a north star goal: (a) to formally verify react to capture bugs, (b) to be able to prove and model library behaviour that use react to be correct."

The dedicated automation coordinator can make rulings under Q4. Push,
pull request, merge and publish require separate authorization.


## North star [NS]

Phil, verbatim: "We should also record a north star goal: (a) to formally verify react to capture bugs, (b) to be able to prove and model library behaviour that use react to be correct."

1. **Find React bugs.** Formally verify React itself, so that bugs show up as
   counterexamples that replay on real React builds.
2. **Prove libraries that use React correct.** Model and prove the behaviour
   of libraries built on React. The models of React's public contracts must
   therefore be usable as assumptions by library models: a library models
   its own state machine, and its properties are checked against React's
   public contract (not React's internals). Those contract modules are a
   product of their own, not only a check.

Every plan, slice and ruling serves one or both of these.

## Goal

TLA+ models and prose definitions (LLPs) of React's behaviour, with real
React builds checked against them, covering the full public API, the
reconciler and renderers first, then the interaction surfaces: server
rendering with hydration, React Flight / Server Components, and React Native
(Fabric), in that order [Q16]. Coverage is built bottom-up as a tree:
isolated state machines at the leaves, compositions above them with explicit
contracts for shared mutable state, and a refinement or composition check at
every step.

## Requirements

1. **Forwards, then backwards.** Each node's model first adopts what React
   does: it is written from React's docs, tests, source comments and
   observed behaviour, and conformance traces from real builds must be
   behaviours of the model. Then the models are checked against
   implementation-independent invariants (interrupt and resume equals an
   uninterrupted render; no lost or duplicated updates; commit atomicity;
   consistent effect ordering; no starvation; no tearing; well-formed host
   operations; paired refs; Flight round-trip and chunk-order independence).
   Invariants may be added freely, without a mutant [Q5].
2. **Rulings.** Every backwards failure gets one recorded ruling: model
   error, contract violation by the test input, React bug, intended
   behaviour, or undocumented behaviour. All of them, React bugs, intended
   and undocumented behaviour included, are ruled during the work with the
   evidence recorded; Phil reviews them at the end [Q4]. R-001
   (`useSyncExternalStore` tearing with a store that mutates without
   notifying) is ruled undocumented React behaviour [Q6]. Upstream reports
   are drafted in `docs/support/` only; filing waits for Phil [Q23].
3. **Source tags** on every property and check, with their gate effect
   [Q3]: `DOCUMENTED` and `TESTED` fail the gate; `COMMENTED` fails under
   `--strict`; `OBSERVED` is information only; `DERIVED` (model-derived
   invariant) must hold, and a failure blocks until ruled.
4. **Tree of modelled behaviour.** Leaves: update queue, lanes, scheduler,
   root scheduling, render phase, commit phase, effects, refs, context,
   external stores, Suspense, transitions and actions, Activity, error
   boundaries, child reconciliation, hydration, StrictMode. Compositions
   above them up to the whole reconciler, then renderer host-config
   contracts (DOM, Fabric, noop, test), then the branches in order: Fizz
   paired with hydration [Q19], Flight/RSC over one binding with
   bundler-specific bindings out of scope [Q18], React Native (Fabric only;
   imperative paths and native event priorities in scope; facebook/react-native
   is read first) [Q17]; then a map of every public export to the nodes that
   define it. Class components follow as a parity branch after the
   reconciler level is complete [Q21].
5. **Boundary contracts** for every piece of shared mutable state between
   composed nodes (for example fiber `lanes`/`childLanes`, the hook update
   queue's pending list, root lane sets, the effect list, the host tree),
   written as a prose table in the LLP and as a hand-written TLA+ interface
   module per shared field group [Q7], discharged with a non-circular
   assume-guarantee rule by default and the Abadi-Lamport theorem only where
   both sides depend on each other [Q8].
6. **LLPs in parallel with TLA.** linn's LLP structure, as gqqql uses it.
   LLPs are cut by what they capture; one LLP may describe several tree
   nodes [Q10], and one LLP's TLA may span many modules [Q9]. Behaviour rules
   in an LLP are numbered; every TLA property references an LLP rule, and
   every LLP rule is covered by a TLA property or marked prose-only; a check
   enforces both [Q9].
7. **Adopt graphql-tla and gqqql's TLA practice** [Q25: copy the patterns;
   a shared package only once a third project needs one]. tla-ts with
   generated files committed and TLC as fallback [Q12]; every model property
   stated from an LLP rule caught by a named, plausible mutant; an adapter
   protocol in which the kit controls every nondeterministic choice;
   committed reports per graded build; a lenient gate until the
   proof-of-concept slice is complete, then the kit run with `--strict` and
   gated from the report against an explicit allow-list in the style of
   gqqql's Q40 [Q13]; TLA beside the harness code it checks, changed in the
   same change.
8. **Conformance against real builds.** Two graded build kinds:
   - facebook/react **main at a pinned SHA**, bumped only deliberately, graded
     from the start [Q1, Q1a] and **grey-box from the start** [Q2]. React is
     built inside its own checkout with its own toolchain (yarn 1 via
     corepack is allowed there only) [Q2c], with a one-line flag patch that
     re-enables React's scheduling-profiler markers [Q2d]. Probes injected
     by function name into the built bundles fill the gaps; the DevTools
     global hook gives root state at every commit; further local patches
     only as a last resort [Q2a].
   - **Published releases, black-box**: the same contracts against
     unmodified npm builds [Q2b].
   Both dev and prod builds are graded, dev by default; StrictMode nodes are
   dev-only [Q15]. Events go to a 2g event collector with a sequence number
   each; the TLA+ trace types are generated from 2g's event schema
   (`2g typegen`) [Q2a]. Instrumented bundles, raw traces and per-case trace
   modules are derived on every run and never committed; only the probe
   manifest, patches and reports are. The harness uses the mock scheduler
   for deterministic yields and recording host configs; trace validation in
   TLA+ leaves hidden state nondeterministic where it is not observed.
   Mutated React builds are the kit's self-test, generated by scripts from
   the pinned SHA and never committed [Q14].
9. **Project setup is the first plan.** The proof-of-concept slice after it
   is the update-queue leaf [Q11].
10. **Bound review and cleanup** in Plans 12 and 14 [Q58, Q68, Q69].
    Check properties with Everystate. Record a justification when the
    checked bound preserves the verdict at every size [Q60]. Otherwise
    record the exact passing finite profile as a checked-bound ruling.

## Standing rules

This section records the 2026-12-01 seed. For current workspace guidance,
including the Q71 decision on pushing completed work, see
[Project setup](../llp/0001-project-setup.guide.md#workspace).

- pnpm only in the react-tla repository (never npm or npx; `pnpm dlx`,
  `pnpm exec`); keep the default isolated linker; every package declares
  what it imports. The one exception: yarn 1 via corepack inside the React
  checkout, to build React [Q2c].
- Node 22 or newer; vitest; lint only if needed (then oxlint and oxfmt).
- LLPs cite only files in the repository, as `Docs <page>#<anchor>`,
  `Test <file> "<title>"` and `Source <file>:<line>@<sha>` through indexes in
  `docs/support/`; external evidence goes in `docs/support/`; no external
  URLs in LLPs [Q24].
- No credentials or machine-local paths in the repository.
- Push, pull request, merge, publish and upstream filing are hard stops:
  none happens without Phil's explicit go-ahead. Rulings are not a stop.

## Repository references

The React pin and Fabric status in this table come from the 2026-12-01 seed.
See [react.sha](../react.sha) for the current React pin.

| Repository | Pinned | Role |
|---|---|---|
| facebook/react, https://github.com/facebook/react | `f732f2ad70f3334c7631b4cf7da413b0471521ea` (main, 2026-12-01), `packages/react` 19.3.0 | the subject and the grey-box graded build [Q1a]: reconciler, scheduler, renderers, Flight, Fizz, tests |
| npm `react@19.3.1`, `react-reconciler@0.34.0`, `scheduler@0.28.0` | as listed | first black-box graded release [Q2b] |
| facebook/react-native, https://github.com/facebook/react-native | not yet read | Fabric mounting, imperative paths (`setNativeProps`), native event priorities |
| react.dev, https://react.dev | fetched 2026-12-01 | `DOCUMENTED` sources |
| graphql-tla, https://github.com/JoviDeCroock/graphql-tla (`@0no-co/graphql-tla`) | `b74c41c` | kit, adapter protocol, report, mutant and self-test practice, spec-gaps practice, derived traces |
| Historical gqqql planning corpus | `09d9298` | LLP structure in use, TLA-beside-code rules, strict gate with allow-list (Q40), project setup as first plan |
| linn | `da88e09` | LLP conventions and `check-llp-refs` |
| kitten/2g, https://github.com/kitten/2g (npm `2g`) | `14ab6bb` / `2g@1.0.1` | event collector, typed event schema, `typegen`, `captureEvents` [Q2a] |
| tla-ts, https://github.com/aidenybai/tla-ts | `0.0.20` | Alternate finite checker for `pnpm flight scalar-record-return` |
| tla-ts legacy alias | `0.0.10` | TypeScript model compiler and legacy model checking |
| npm `everystate` | `0.4.7` | default model checker; `REACT_TLA_ENGINE=legacy` selects the former checker |
| React-tRace, https://github.com/zeta611/react-trace | paper: https://arxiv.org/abs/2507.05234 | background only; not used [Q22] |
| Trace validation, https://arxiv.org/abs/2404.16075 | SEFM 2024 | method for checking real traces against TLA+ |

## Deliverable of the first coding phase

A private pnpm monorepo named `react-tla` [Q26, Q27] with LLPs 0000-0005,
the React checkout build at the pinned SHA with the flag patch, the probe
manifest and 2g collector, the harness skeleton, the kit with gate and
self-test, and the update-queue leaf complete: LLP, model, contract,
mutants, grey-box trace validation, and committed conformance reports for
the pinned main SHA (grey-box) and React 19.3.1 (black-box), dev and prod
each.
