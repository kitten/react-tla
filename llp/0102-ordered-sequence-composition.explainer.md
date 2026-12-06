# Abstract ordered-sequence composition

**Type:** Explainer
**Status:** Active
**Systems:** Abstract composition (Plan 9)
**Date:** 2026-12-06

## Intent and status

Lift the `Complete(occurrence, payload)` to `Ready(site, value)` boundary
from [LLP 0100](0100-flight-row-completion.explainer.md) to a finite ordered
observation. The inputs below are hypotheses of a reusable lemma, not
claims about any producer, transport or consumer implementation.

## Behaviour

### B1: Ordinals own publication positions

Fix the item count `n >= 0`. Ordinals 1 through n own items and n+1
owns the sole terminal. Ownership does not depend on the order that
values become ready, and equal payloads do not identify two ordinals.
The log is append-only. From a prefix of length k, the only allowed
publication is at ordinal k+1, provided that ordinal exists.

TLA tree/l4/ordered-sequence/OrderedSequence.tla#OrdinalPrefix

### B2: Item readiness is monotone

Start with no ready ordinals. Readiness may be granted in any order and
may be grouped. Once granted it persists, with its value fixed by the
certificate for that ordinal. A ready successor cannot publish while its
predecessor is missing from the prefix. Readiness does not itself publish.

TLA tree/l4/ordered-sequence/OrderedSequence.tla#ItemReadiness

### B3: Terminal readiness is distinct from publication

The terminal has its own readiness certificate and may become ready
before any item. Publish it only when it is ready and all n items have
published. For n = 0 this is just the terminal readiness gate. Completion
is terminal publication, not receipt of a notification, readiness of the
last item, or absence of enabled work.

TLA tree/l4/ordered-sequence/OrderedSequence.tla#TerminalAfterItems

### B4: Completing schedules agree under a common certificate

Fix a certificate `C` mapping every ordinal to its value in a common
observation domain. Two schedules with the same n and C may grant
readiness and publish at different times. If both complete, they have
the same ordered item observations and the same terminal observation.
No equality of timings or of prefixes at equal times follows.

TLA tree/l4/ordered-sequence/OrderedSequence.tla#CompletedAgreement

### B5: The finite fixture drains under its service assumption

Only in the positive executable fixture, every outstanding ordinal can
be granted readiness by a next step. Weak fairness of the combined
transition then ensures both schedules complete. The composition lemma
itself assumes completion and needs no fairness premise.

TLA tree/l4/ordered-sequence/OrderedSequence.tla#FixtureDrains

## Boundary contract

A caller supplies a fixed finite ordered index and a schedule-independent
certificate. Each grant represents the corresponding site having produced
its stable ready value. If several occurrences feed a site, their work
must be discharged before granting it. If one occurrence feeds several
sites, it does not collapse their ownership. Use separate item and terminal
projections even if their values coincide. A certificate may express
allocation identity via stable names, but those names must preserve and
reflect the identity relations in the chosen observation, including
aliases between items and the terminal. Per-item structural equality
alone does not supply that premise.

To apply this to an implementation, prove for the claimed class of inputs
and schedules:

- A fixed ordinal index and terminal role, with unique ownership and no
  dropped, duplicated, or reassigned observations. Establish this
  independently of readiness, callback order, or demand timing.
- A mapping from completed occurrences and writer dependencies to ready
  sites. Prove that grants are sound, stable and yield the same certificate
  across schedules, including any observed allocation relations and any
  terminal value or status. Neither input exhaustion nor terminal receipt
  supplies outstanding writer debt.
- A projection of consumer steps that either stutter or implement readiness
  grants and append the next ready ordinal. Show that it preserves the
  designated external observations, including the terminal gate. An
  indexed consumer with out-of-order settlement needs a proof for its
  logical ordered observation. It need not, and generally cannot, map
  notification order directly to the publication log.
- A separate completion argument for any claim that all schedules in
  scope drain. Account for input, demand, external service and terminal
  processing. For any further consequence about rendering, establish
  the separate Q61 premises and correspondence for the renderer.

## Sources

[LLP 0100](0100-flight-row-completion.explainer.md) supplies the interface
vocabulary and the separate acyclic value argument.
[LLP 0101](0101-flight-ordered-completion.explainer.md) distinguishes effect
prefixes from indexed call results for its audited shapes. Neither LLP
is used as an implementation-wide readiness or lifecycle theorem.

## Invariants

- INV-SEQUENCEOWNERSHIP TLA tree/l4/ordered-sequence/OrderedSequence.tla#OrdinalPrefix
- INV-SEQUENCEREADINESS TLA tree/l4/ordered-sequence/OrderedSequence.tla#ItemReadiness
- INV-SEQUENCETERMINAL TLA tree/l4/ordered-sequence/OrderedSequence.tla#TerminalAfterItems
- INV-SEQUENCEAGREEMENT TLA tree/l4/ordered-sequence/OrderedSequence.tla#CompletedAgreement

## Model

### Prefix proof for arbitrary finite n

In each schedule maintain that the ready set only grows and that the log
of length k consists exactly of the first k pairs `(i, C(i))`, all of
whose ordinals are ready. The empty log satisfies the invariant. A
readiness grant leaves the log unchanged and cannot invalidate an old
entry. A publication takes only the next owner k+1, requires it to be
ready, and appends its certified value. Thus the invariant holds by
induction, including through stuttering. The terminal can appear only
as the last entry and that entry is unique. At completion k = n+1, so
both schedules have the full certified log. Projecting to items and
terminal gives the same observation. This proof does not infer C from a
run's final output or derive it from schedule independence of readiness.

### Bounded check

`OrderedSequenceView` provides the state and operations without bounds
or fixture parameters. Its append and grant operators are updates, not
validators. Callers must respect the ordinal, readiness and certificate
premises. `OrderedSequence` checks two independently stepped copies with
common nondeterministic inputs. Values are tokens, so the checker includes
equal payloads at different ordinals but does not model native allocations.
The terminal is represented by a distinguished ordinal and has its own
observation field.

Under Q48, the main and alternate configs vary the maximum item count
and readiness batch cap. The standalone zero-budget config removes the
batch cap, not the readiness gate. Every config includes n = 0. Each
positive step increases the sum of ready-set sizes and log lengths across
the two copies. This sum is bounded, and a step is enabled while either
copy is incomplete. Weak fairness of the combined transition therefore
suffices in the fixture, without a per-ordinal service assumption there.

## Rulings

Q1–Q60, Q61's public clause and R-088 are unchanged. Q62 is still the
next question. The prior exact-commit Q61 evidence is separate
(SHA256SUMS digest
`dc4022560ea60bd19bacce76db6eaf2ae65bd0b0836ba198986d86bfc8463138`).
This unit neither reruns that evidence nor extends it. It does not prove
React correspondence, general decoded-model convergence, an authored
round trip, or final-tree equality. There is no model of wire delivery,
cyclic debt, rejection, cancellation, byte controllers, or render history.

## Verification and completion

Run the focused checker with TLC:

```sh
pnpm exec sh scripts/check-ordered-sequence.sh "$tlc_jar" "$report_dir"
```

The controls assign a ready successor to the wrong position, publish
an unready item, publish a ready terminal too early, assign different
terminal payloads to the two schedules, and withhold terminal service.
Each must fail its designated invariant or temporal property. Use
`pnpm check:llp-refs` and `pnpm check:pairing` on a clean snapshot.
