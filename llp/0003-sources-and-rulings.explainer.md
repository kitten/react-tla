# Sources and rulings

**Type:** Explainer
**Status:** Active
**Systems:** Model properties and conformance
**Date:** 2026-12-01

## Intent and status

Record the source of every property and check so the grade follows the
strength of its evidence.

## Behaviour

### B1: grade by source

Prose-only.

| Tag | Evidence | Effect |
|---|---|---|
| DOCUMENTED | React reference, learn material or working group | Fails the gate |
| TESTED | Behaviour stated in a React test | Fails the gate |
| COMMENTED | Behaviour stated in a React source comment | Fails in strict mode |
| OBSERVED | Behaviour of a pinned build | Information |
| DERIVED | Independent model invariant | Failure blocks until ruled |

The initial gate reports all findings. Its transition to strict grading is
defined in @ref LLP 0004#behaviour.

### B2: rule on backwards failures

Prose-only. Minimise the counterexample and replay it on the pinned
development and production builds. Record the triggering inputs, mode,
and observation boundary with each outcome. If a replay cannot exercise
the modeled steps, record the obstruction with the disposition under
[Rulings](#rulings).

## Sources

[Decisions](../docs/decisions.md) Q3–Q6 and Q23.
`Docs useSyncExternalStore#caveats` describes the store contract and
Transition consistency check.

## Invariant catalogue

The catalogue assigns identifiers. Each applicable LLP lists the properties
checking its own instances of these invariants.

| ID | Claim |
|---|---|
| INV-RESUME | Interrupting and resuming or restarting yields the same commit as an uninterrupted render of the same updates at the same priority. |
| INV-UPDATES | No lost or duplicated submitted requests across yields, discards, restarts or commits, with final results in submission order and render adjustments governed by R-002 and R-003. |
| INV-ATOMIC | A commit publishes a whole host snapshot. A discarded attempt makes no direct publication or effect calls. Mutation-window reads and later inherited render adjustments are qualified by R-072 and R-003. |
| INV-EFFECTS | Mutation before layout, layout before a paint opportunity, cleanup before setup, passive batches in commit order, and child-first live traversal with parent-first cleanup inside a deleted subtree (R-073). |
| INV-STARVE | Runnable, completable work on expiring lanes eventually commits under weak task fairness, an advancing deadline clock, and finitely many further updates (R-075). Treat non-expiring lanes conditionally. |
| INV-TEAR | Readers in one commit see one version per notifying external store or context provider. |
| INV-HOST | Host instance operations are well formed and persistence replacements are whole child sets. |
| INV-REFS | Attach and detach are paired, and a committed ref points to an attached instance. |
| INV-WIRE | Serializable values round-trip under the explicit LLP 0093 projections. All legal arrival orders yield equal completed decoded models. With fixed render inputs, final rendered trees agree for renderers that do not retain delivery history (Q61). |

## Invariants

The catalogue above is prose-only at setup. Each behaviour slice links the
invariants it checks.

## Model

The checks of these invariants belong with each applicable model in the tree.

## Rulings

Give each backwards failure one verdict: MODEL-ERROR, CONTRACT-VIOLATION,
REACT-BUG, INTENDED, or UNDOCUMENTED. Record the counterexample, replay,
sources, verdict, decision maker and affected LLP rules and TLA properties
in [rulings](../docs/support/rulings.md). Rule during the work and leave
Phil's review until the end. Draft upstream reports under `docs/support/`
and keep them local. Keep new scope questions separate and start their
numbering at the next free number in `docs/decisions.md`.

R-001 is UNDOCUMENTED. Qualify the no-tearing invariant to stores that
notify subscribers and record the overstatement in
[docs gaps](../docs/support/docs-gaps.md).

R-002 and R-003 are UNDOCUMENTED. A render adjustment can disappear after
publication when an earlier request was deferred, and a later request can
carry an adjustment from a value that never published. See @ref LLP 0010#b2.

## Verification and completion

Every backwards failure has a trace, evidence and one recorded verdict.
