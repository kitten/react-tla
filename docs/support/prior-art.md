# Prior art (searched 2026-12-01)

Background only. React-tRace is not used as a differential oracle (decision
Q22 in [Decisions](../../llp/0003-sources-and-rulings.explainer.md#decisions)).

## Formal semantics of React

- **React-tRace** (Jay Lee, Joongwon Ahn, Kwangkeun Yi; OOPSLA 2025, PACMPL 9
  OOPSLA2, https://dl.acm.org/doi/10.1145/3763067, arXiv
  https://arxiv.org/abs/2507.05234, code https://github.com/zeta611/react-trace,
  artifact https://zenodo.org/records/16916356). Big-step operational semantics
  of function components with `useState` and `useEffect`: render, re-render
  checks, retries for setState during render (limit 25), effects,
  reconciliation. Conformance: two theorems derived from react.dev statements
  (§6.1) and a 37-test suite over 18 scenarios run against both React and
  their interpreter (§6.2, Table 1), with one known deviation caused by a
  React optimisation they chose not to model. **No lanes, priorities,
  transitions, time slicing, Suspense or external stores**: it is a
  synchronous semantics. Most useful to react-tla as (a) an independent second
  oracle for the synchronous subset, and (b) a worked example of turning docs
  statements into theorems.
- **"A Semantics for the Essence of React"** (Magnus Madsen, Ondřej Lhoták,
  Frank Tip; ECOOP 2020, https://doi.org/10.4230/LIPIcs.ECOOP.2020.12).
  λreact, small-step semantics over λjs for React 16 class components:
  mounting, unmounting, reconciliation, state changes, lifecycle hooks; proves
  termination for "well-behaved" components. Pre-hooks, pre-concurrent.
- Crichton and Krishnamurthi's document calculus (2024) is cited by React-tRace
  as a more general React-like model; not React's runtime. Not read in full.

No TLA+, Alloy, Coq, K, Lean or P model of React's reconciler, lanes or
concurrent rendering was found in these searches (UNVERIFIED as a negative:
searches only, not exhaustive). Secondary write-ups of the work loop exist
(e.g. acdlite/react-fiber-architecture, LLM-generated "wikis") and are not
sources.

## Checking implementations against TLA+

- **Trace validation**: Cirstea, Kuppe, Merz, "Validating Traces of
  Distributed Programs Against TLA+ Specifications", SEFM 2024
  (https://arxiv.org/abs/2404.16075). Instrument the program to log events,
  constrain the spec's next-state relation by the log, and ask TLC for a
  behaviour of length `Len(Trace)`; unlogged variables stay nondeterministic,
  so the check is "some behaviour of the spec explains this trace"
  (S ∩ T ≠ ∅), not refinement. Found mismatches in 2PC, Raft, EWD998 and CCF.
  This is the right shape for React, where lanes and yield points are hidden
  from a black-box harness.
- graphql-tla's kit (`docs/conformance.md` at `b74c41c`) is the same
  idea specialised to one request: the kit controls the nondeterminism, the
  reference accepts the allowed set.

## Model-based testing of UI frameworks

- **Quickstrom** (Liam O'Connor, Oskar Wickström; PLDI 2022,
  https://doi.org/10.1145/3519939.3523728). LTL properties over a browser
  app's observable states, tested with generated interactions; found bugs in
  almost half of TodoMVC implementations. Black-box and framework-agnostic: it
  tests apps, not the framework, but its finite-trace LTL (QuickLTL) is
  relevant to how react-tla states liveness over finite harness traces.
