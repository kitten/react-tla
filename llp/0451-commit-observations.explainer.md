# Observing commit tickets and replay windows

**Type:** Explainer
**Status:** Active
**Systems:** Publication, callbacks, visibility and scoped composition

## Intent and status

**Scope update.** [Q114 and Q115](0458-joint-profiles.guide.md) promote
the six named histories at their checked bounds. Earlier internal scope
and audit exemptions below describe the original decisions. Only an exact
group binding with all its premises can discharge the composition notice.

[Q108](0003-sources-and-rulings.explainer.md#q108) permits independent
consumer observations. The joint ticket below now supplies the bounded CommitTicket profile.
The library remains responsible for how it obtains a ticket and schedules
work. Import `react-tla/environments/commit-observation.tla` alongside
ReconcilerContract, StrictModeContract and ActivityContract.

## Behaviour

<a id="b1"></a>
### B1: Validate callbacks against the previous mounted chain

Supply root-to-leaf dependency tokens for one layout and one passive
slot per node of a retained chain. Growth adds a suffix and deletion
removes one. Each changed dependency triggers cleanup and setup. Removed
nodes clean parent first. Remaining affected nodes clean child first.
Setups follow cleanups within the phase and run child first. Compare
both complete lists of kind and one-based position pairs with
`Callbacks(old, new, layout, passive)`. An empty log cannot account for
a required callback. Ref actions and development replay are measured
separately in the runtime word. Arbitrary siblings, changes of owner
inside the retained prefix and paint timing are outside this projection.

The internal history requests three commits. An update can yield, be
abandoned and restart. Only the sealed attempt supplies the mutation
and provider version. Layout resolves the ref window. Passive service
discharges its ticket. Development replay leaves the host publication
unchanged. Paint is an explicit caller step. Once the tree is removed
no callback or ref may remain due. Check enabledness until completion.

TLA tree/l2/reconciler/CommitTicket.tla#OneTicket
TLA tree/l2/reconciler/CommitTicket.tla#CompleteLog
TLA tree/l2/reconciler/CommitTicket.tla#EnabledTurn

<a id="b2"></a>
### B2: Check independent completed observations

`StoreRefresh(before, after, current)` takes two frames of the same
retained root with two readers of one source. Advance the commit ID,
preserve the applied request set, children and context, and require
both new readings to agree with the separately supplied current value.
No new child request is needed. Request legitimacy and listener delivery
are caller premises.

`CoordinatedReveal(before, after, retired, outside, inside)` checks
paired values only when the caller identifies a coordinated update.
Supply nonempty visible or hidden mode paths, keys and lifetime tokens,
and retire the outgoing token after the step. A matched reveal says
nothing about independent work or hidden-work deadlines.

`StrictWord(events)` takes a nonempty sequence beginning at mount
with stable mode flags, followed by updates and optionally a final
unmount. Supply complete ordinary callback lists as in
[LLP 0024](0024-strict-mode.explainer.md). Check each trace with
Allows and each pair with Follows. A seen replay write must have a
following update. A prefix ending at that write fails. For the separate
layout, resubscription, two-reader and render-write cases use B6 there.

TLA tree/l2/reconciler/CommitTicket.tla#ProfileChecks

## Sources

- [Commit phases](0015-commit-phase.explainer.md), [render and commit](0040-render-commit-cycle.explainer.md#b4)
  and [refs](0042-effects-refs.explainer.md).
- [Activity](0022-activity.explainer.md#r-357) and [root requests](0060-reconciler.explainer.md#b1).

## Invariants

A discarded attempt never owns a publication or an effect. The current
commit determines the new tree and the previous one determines cleanup.
A second publication cannot be attributed to the same ticket.

## Model

CommitTicket projects Begin, Mutate, Layout and Flush to CommitPhaseContract
and Publish and Finish to EffectsRefsContract. Initialization uses both
initial predicates. Unaffected projections stutter. The observer checks
full ordered logs on a one- or two-node chain. The model's effects are
ordinary logs. The runtime fixture independently checks the extra
development calls and ref ordering.

## Rulings

[R-382](#r-382) covers this use of the public projections.
[R-383](#r-383) records the scope of the internal compositions.

## Verification and completion

Run `pnpm exec react-tla check --only CommitTicket --only CommitTicket.alt`.
Use `node_modules/react-tla/tree/l2/reconciler/observe-ticket.mjs` with
arguments `release development` or `release production` for the observations.

## R-382

INTENDED. Both profiles visit 94 states. Mutants cover missing callbacks,
abandoned effects, stale attempts, a stale provider, replay publication,
a surviving ref, a blocked layout, layout reentry, stale store data and
a truncated seen word. On the pin and release, two modes, two depths and
both StrictMode settings give sixteen complete words. The observer rejects
truncation, repetition, a wrong commit ID, missing cleanup and missing
attachment on each. Replay adds callbacks without a second host commit.

## R-383

INTENDED. The six groups in the internal evidence index each identify
one module, its checked profiles, observer, projections and residual premises.
Only their named steps and bounds receive credit. StoreTransitionTicket
and CommitTicket exercise step projections. HydrationOwnership, StoreAttempts,
LifetimeHistory and QueueSearch exercise named application schedules.
None establishes a general joint scheduler or grants an audit exemption.
A repeated instance, direct interface use, unused alias or matching set of
contract names is insufficient evidence of shared state. The existing single
Q108 joint environment remains available. Retain transitive assumptions
and the composition notice when combining instances. Declaring a premise
does not prove it. Grade the library separately using
[the correspondence check](0450-evidence.guide.md#b1). Finite serviced
drains and conditional temporal progress have distinct premises.

MODEL-ERROR in the first installed evidence driver. Comparing the
invocation path directly with the module URL skipped output through
pnpm's package link. Resolve that link before checking the entry point.
The installation test now parses all six groups and both profiles per
group from `pnpm exec node node_modules/react-tla/scripts/group-evidence.mjs`.
