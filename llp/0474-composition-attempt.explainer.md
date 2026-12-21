# Attempt, body entry and development replay composition

**Type:** Explainer
**Status:** Active
**Systems:** RenderPhase, Memo, UseReducer, StrictMode, Reconciler and Refs

## Intent and status

The seven measured pairs come from the [assessment](0459-composition-assessment.guide.md)
and [pair inventory](composition/pairs.tsv). The two finite callers reuse the
component contracts. Source reading at the [React pin](../react.sha) and
selected mutation-host observations on that pin and React 19.3.1 justify the
bindings below within their stated premises. The observations do not establish
a refinement for arbitrary React schedules.

| Pair | Disposition | Checked conditional claim |
| --- | --- | --- |
| KL | joint | CompositionReplay#RefReplay follows one callback ref through attach, development cleanup and reattach on the same host. CompositionReplay#RefEffectOrder ties the ref changes to the exact effect prefixes on both sides of each ref step. |
| KM | joint | CompositionAttempt#MemoVisit and CompositionAttempt#StrictVisit distinguish the equal-input skip from ordinary and doubled body entry on a retained memo target. CompositionAttempt#OnlyCompletedTicket binds the word consumed by the StrictMode offer to the completed walk. |
| KP | joint | CompositionAttempt#StrictVisit, CompositionAttempt#ResumeKeepsVisits and CompositionAttempt#OnlyCompletedTicket bind both development entries to one unit and the consumed word to the completed walk. CompositionAttempt#JournalKeepsVisits preserves earlier visits across resume, unwind and restart. |
| KR | joint | CompositionReplay#OrdinaryCallbacks, CompositionReplay#StrictRoot and CompositionReplay#ReplayFramesRoot align ordinary callbacks, publication and replay. CompositionReplay#MountWindow checks the actual offer against the configured write. CompositionReplay#DriverCanAdvance checks each nonterminal cut, and CompositionReplay#SeenPublishes checks the serviced follow-up publication. |
| MP | joint | CompositionAttempt#MemoVisit checks the empty body word and pruned descendants of a skipped target. On entered paths any further visits in the projected chain are host-only. |
| MU | joint | CompositionAttempt#MemoVisit and CompositionAttempt#ReducerVisit use the same retained reducer cell and selected work. A selected equal-state dispatch enters once and leaves the host unchanged. |
| PU | joint | CompositionAttempt#ReducerVisit and CompositionAttempt#OnlyCompletedTicket keep the ordinary render-phase rerender inside its unit. The completed ticket alone supplies the reducer state and frame count, even after a whole-walk retry. |

## Behaviour

### B1: Observe the attempt, the host frame and the callback lifetime separately

Prose-only. Tag body rows with the attempt and unit that caused entry. An
attempt ID identifies a prepared walk, including a deferred start that yields
before its first visit. A body row records a component invocation, taking its
value at the modeled read site. A visited host unit has no body, and an
early-bailing memo unit can have none. If the reconciler skips a whole
subtree, its unvisited units contribute no `Begin`. A body-only trace
cannot distinguish an unvisited fiber from a visited fiber that bailed out.

At the source boundary, `performUnitOfWork` invokes `beginWork` once before
moving to another unit or calling `completeUnitOfWork`. A retained
`SimpleMemoComponent` can return before `updateFunctionComponent`; with
scheduled work in the selected lanes it can instead enter the function and
bail out after hooks. The caller observes host publication at the mutation
boundary where the finished work becomes current. A completed walk can have
zero measured host frames. An abandoned walk can have a nonempty body word
and no publication.

### B2: Bind memo eligibility to the visited target

For MP, bind the memo target to the first unit of the observed chain suffix.
The prefix outside the probe is root and wrapper administration. The admitted
target is a retained plain function using default memo comparison. Compare
the same current and incoming enumerable prop tokens and the same ref
identity. For the skip fixture the target is visited, the comparison is equal
and selected target and descendant work and context changes are absent.
The visit produces an empty word. Every attempt in the skip fixture has
at most that one visit, including when a retry reaches the target. The
prop-change and ref-change fixtures reach the body. Subsequent host visits
carry empty body words. The model checks the required observations of these
fixtures in addition to the one-way `MemoContract!Props` predicate.

KM uses those same inputs and that same entry decision. A memo skip supplies
no K operation. No K body count is inferred for other commits on the root.
For MU, `Selected` is the presence of admitted event work in the target's
selected cut before comparing props. It is independent of the reducer's final
value. A render-phase dispatch begins after entry driven by a parent prop
change and does not supply the initial selected-work bit.

TLA tree/l2/composition-attempt/CompositionAttempt.tla#MemoVisit

### B3: Use the accepted walk's body word for the StrictMode update

KP and KM use the production control or development under StrictMode for
plain, pure, retained updates. There are no render-phase dispatches in
these K cases. The second development body entry happens inside the same
`renderWithHooks` visit. The driver records that word in the unit step.
K's caller projects the observed body values from the word actually consumed
by the decision and appends the host publication. The code checks
`StrictModeContract!Allows` on that offer, with empty ordinary logs for
this fixture. The discarded walk's word stays in the attempt journal and
is checked as an entry word. B5 establishes which word can reach the offer,
including when the discarded and accepted bodies read equal values.

TLA tree/l2/composition-attempt/CompositionAttempt.tla#StrictVisit

### B4: Keep queue consumption and hook rerender within the selected visit

MU and PU start with one ordinarily mounted hook cell holding zero. Dispatch
from an event supplies one nonempty selected pure batch. Its body executes even
if the selected operations fold to the previous token, including the
alternate's overwrite followed by restore. Without other dirty work, an equal
result causes the post-hook bailout, consumes the measured work and leaves
the host view alone. Use the hook batch's final `Object.is` token to decide
whether it changed the host. Action identity and memo comparison are inputs
to earlier decisions.

In the render case a changed prop introduces one terminating render-phase
dispatch, including an equal-state sample. There is one first call and one
`renderWithHooksAgain` call in the same visit, then one host frame for the
changed prop. No class switch or new walk ID occurs between those calls.
`UseReducerContract!Dispatch` checks the settled ordinary batch against the
decision's state and frame count and the length of its consumed word. The
raw journal retains entries of dropped walks. U's count is per admitted
measured batch on its accepted walk. A dispatch across interrupted walks
can generate more raw body entries.

TLA tree/l2/composition-attempt/CompositionAttempt.tla#ReducerVisit

### B5: Give resume, retry and commit distinct ownership

The walk driver owns class, cursor and attempt ID through the imported
RenderPhase actions. On `Resume` it preserves the open attempt's cursor and
word. A different-class `Restart` opens a fresh attempt atomically and
discards the prior one. `Unwind` followed by `Start` can retry the same class,
with a fresh ID. A unit visit appends exactly one word and keeps all earlier
words. Starting or restarting appends an empty attempt and preserves every
earlier word. Unwinding preserves the journal while marking the current
attempt discarded. This model admits abandonment at a projected unit boundary,
including after target entry and before the host tail finishes. Failures
inside a component body and suspension replay inside a unit need finer cuts.

Only `Complete` records a whole begun chain. `Decide` records the completed
ticket ID and the consumed body word with its origin separately. Each
entry carries the ID of the walk that wrote it. The check compares the
consumed word with the original target word in the completed attempt's
journal and checks the origin against the recorded ID. Keeping that ID
while substituting a discarded attempt's word violates the check even
when both words have equal props, state and entry counts.
Finishing the host tail and accepting a ticket are distinct modeled actions.
Render attempts and dropped words leave the host result framed. The finite
caller resolves one operation, with no second publish and no interleaved
writer of the accepted cut.

`OnlyCompletedTicket` requires each eligible walk action to share a
successor with `Next`, including each start or replacement class,
yield flag change, pause, resume, visit, unwind, completion and ticket
decision. A decision ends the caller. The original host state and props
remain fixed until that decision. The selected fixture determines the
span of every walk, including the host tail after a changed operation.
The accepted state matches the last recorded target entry, or the
initial zero when the body did not run. `JournalKeepsVisits` requires a
decision to follow a finished walk and preserves the admitted inputs.
This checks availability without forcing a decision under arbitrary
scheduler flag changes or repeated pauses.

TLA tree/l2/composition-attempt/CompositionAttempt.tla#OnlyCompletedTicket

TLA tree/l2/composition-attempt/CompositionAttempt.tla#ResumeKeepsVisits

TLA tree/l2/composition-attempt/CompositionAttempt.tla#JournalKeepsVisits

### B6: Detach and reattach the physical ref during replay

KL binds a visible StrictMode mount to one retained host instance with one
stable callback ref that returns a nonthrowing cleanup. Ordinary layout
attaches it. Development replay runs the function's layout cleanup and then
the descendant host ref cleanup. At that detach cut the L slot is clear with
no owed cleanup, even though the function lifetime and host instance survive.
Reappearance attaches the same instance before the function's layout setup
and opens a fresh cleanup obligation. Render entries do not write the ref.
At the ordinary attach the function effect prefix is empty. At replay
detach it is exactly ordinary layout setup, ordinary passive setup and
replayed layout cleanup. At reattach it also includes replayed passive
cleanup. The check requires the same prefix on both sides of each
physical ref change or ref log append, so an effect in the same step as
a ref change cannot supply an earlier observation.

This profile admits neither actual deletion nor ref replacement or retarget
during replay. A callback ref returning cleanup takes the cleanup branch of
`safelyDetachRef`. Null-callback fallback, object refs and imperative handles
have separate observations in [LLP 0017](0017-refs.explainer.md).

TLA tree/l2/composition-attempt/CompositionReplay.tla#RefReplay

TLA tree/l2/composition-attempt/CompositionReplay.tla#RefEffectOrder

### B7: Keep replay outside ordinary root publication and link the store follow-up

KR binds one submitted child key and lifetime token to the visible root
frame, the observed component, and its single retained host. R's
`attached` is the ordinary root layout acknowledgement for the child name.
The L slot above is the independently changing physical attachment. A
replay step may clear L while preserving R's ordinary acknowledgement.

The settled mount's two ordered context readings are fixed to one provider
token. Its two store readings have distinct positions and use one stable
source. The two sample transitions record the accepted body's slot reads
before publication. Their serialization relies on a stable source throughout
the body and sample window. The caller supplies those recorded readings to
publication. R owns the ordinary mutation, layout and passive phases. The
ordinary root ledger is empty at mount mutation, contains exactly the
layout setup after layout, and contains that setup followed by the passive
setup after passive service. The retained refresh has an empty ordinary
ledger throughout. These checks compare complete sequences with callback
kind, identity and order. The K projection partitions the full ledger,
retaining cleanup entries in their phase, and K's ordered trace also
includes the separately tagged replay effects.
During mount replay every R field stays fixed, including the ordinary
callback ledger and visible generation. The commit cut owns visible state
and the request receipt. The replay cannot create a receipt. `ReplayFramesRoot` also checks
that each sample grows the recorded word by one, that publication
carries the exact pair, and that the next walk starts with empty reads.
It follows the listener bit from initial setup through disconnection
and reconnection. The source changes only at the disconnected write.
Only the subsequent recheck may queue a refresh. Paint consumes that
decision and acknowledges the visible generation on every reader path.

A writer changes the source once after the passive subscription cleanup,
with zero active modeled listeners. When the actual store hook reconnects,
its passive store-instance recheck compares the current source with the
previous committed snapshot and schedules a separate update if changed. The
two reader slots share the post-replay service window and any refresh demand
coalesces before the next publication.
The alternate also admits a hand-written passive subscription with no fresh
read on subscribe. It misses the write and leaves the original screen.
When the mount offer is recorded, the window check derives the expected
snapshot and outcome from the configured reader and written token. It
compares both the actual source snapshot and the offered window to that
expectation. A store reader must report `seen`, the passive reader must
report `missed`, and the no-write case must report `NoWindow`. The
check continues to bind the stored mount offer during the follow-up.
The subsequent store update uses the existing container request receipt and
the same child lifetime. It supplies a new generation and new reads, whose
value is bound to the mount's measured gap write rather than inferred from
the equality of the two slots. The K follow constraint is checked on this
separate offer. Lost freshness can pass R's coherence check with two equal
stale values, so the joint property checks it independently.

TLA tree/l2/composition-attempt/CompositionReplay.tla#StrictRoot

TLA tree/l2/composition-attempt/CompositionReplay.tla#OrdinaryCallbacks

TLA tree/l2/composition-attempt/CompositionReplay.tla#MountWindow

TLA tree/l2/composition-attempt/CompositionReplay.tla#ReplayFramesRoot

### B8: Separate readiness and service

KR's `DriverCanAdvance` is a state safety check for an enabled
nonstuttering successor at every nonterminal stage, including
publication before any mount offer exists. A torn two-slot sample would
disable publication there. The enabledness check makes this stalled
prefix observable even with deadlock checking off.

KR's `SeenPublishes` is progress. Under conditional progress and weak fairness,
the model uses `WF_vars(Next)` for its single serialized driver after external
selection, stable store input and lack of competing work. On the seen path the
recheck has already queued work independently of the progress check. A
stage held by stuttering retains its enabled successor. Each nonstuttering
step advances the finite pipeline, with the two sample steps advancing by
growing the read word. Service includes paint of the
second frame. There is a fair extension that reaches the finished state and
then stutters. The missed reader has no seen antecedent. The coverage does
not transfer this WF to an arbitrarily preempted React task. Paint here is
the R observation of a laid-out generation, with a caller-selected
serialization after passive service. The source tests record host frames
and drain without observing browser paint.

TLA tree/l2/composition-attempt/CompositionReplay.tla#DriverCanAdvance

TLA tree/l2/composition-attempt/CompositionReplay.tla#SeenPublishes

## Boundary contract

| Pair | Shared binding and interference | Safety and service |
| --- | --- | --- |
| KL | Stable host token, ref callback and fresh cleanup obligation within the same function lifetime. Replay owns the physical ref gap. No retarget, deletion, callback throw or reentrant update. | Ref safety at each named cut. Replay finishes only with service of the synchronous replay walk in this mounted fixture. |
| KM | Same retained function, props, ref and selected work at the memo visit and strict body observation. A new attempt has its own word. | Entry and accepted-word safety. A memo decision commits or skips only under the separate walk and publication service premise. |
| KP | Render owns attempt and unit; K observes the final attempt's entries and a subsequent publication. Hook replay does not write walk state. | Resume preserves provenance. Conditional completion needs a final eligible class, no more cancellations, host continuation delivery and sufficiently long runnable service. |
| KR | Host mutation owns generation, request cut and keyed lifetime; ordinary callbacks share that frame. The store writer supplies an exogenous changed snapshot in the replay gap. | Frame and freshness safety plus the exact seen-to-painted progress premise in B8. No requirement to refresh the missed reader. |
| MP | First P unit is the visited memo target. Only it consumes comparison inputs. Unvisited descendants are outside the chain. | Visit-to-body safety. Neither comparison nor observed entry schedules a continuation. |
| MU | Selected event batch belongs to the target's live reducer cell. One selected cut and one observer, with no interleaved rebasing or eager state path. | Single-visit safety including the equal result. Scheduler delivery of the selected dispatch remains external. |
| PU | Hook-local rerender belongs to one unit and one selected cut, while changes of walk ID express separate attempts. No leakage from discarded render adjustments or competing queue writes. | Per-attempt count and accepted-ticket safety. Completion has the KP service premises and a terminating local rerender. |

The induction order is from supplied props, ref, selected class/batch and
source samples to driver actions, then to projected observations. The
attempt driver's initial state is the P initial state. Its walk moves invoke
P directly and frame the other observations until the recorded cut is
consumed. M, U and K check outputs and are never guards for walking or
publishing. The replay driver invokes legal R and L actions with independently
chosen source inputs. R checks type, receipt, coherence and phase as it does
in its own contract. The freshness tie, physical ref agreement and K offers
are separate obligations on the resulting prefix, including at the second
publication. In particular coherence cannot supply a getter observation,
and K's follow predicate cannot enqueue the update needed to satisfy it.

The walk profiles check safety with stuttering allowed. To derive completion
after the last disruption, require scheduler and host delivery, stop asking
the host to yield for this walk, then service each remaining unit, completion
and decision. There are finitely many unvisited units and remaining phase
steps. This suffices with WF on the stabilized service steps. Repeated offers
of service that alternate with yield do not give continuous enablement.
Scheduler selection, expiration and clock service follow the separate
[environment premises](0456-scheduler-environment.explainer.md).

## Sources

- Source `packages/react-reconciler/src/ReactFiberBeginWork.js:546@bd1b10d8245d`,
  `:1641`, `:3777`, `:3890` for default memo, post-hook bailout, descendant
  work and selected lanes/context. [Memo evidence](0317-memoization.explainer.md#b4).
- Source `packages/react-reconciler/src/ReactFiberHooks.js:595@bd1b10d8245d`,
  `:785`, `:1345`, `:1652`, `:3689`, `:3959` for strict invocation,
  rerender, reducer queue selection, hook-local queue and dispatch.
  [Reducer evidence](0333-usereducer-bailout.explainer.md#b5).
- Source `packages/react-reconciler/src/ReactFiberWorkLoop.js:2008@bd1b10d8245d`,
  `:2772`, `:3066`, `:3074`, `:3361`, `:3426`, `:4009`, `:4051`,
  `:4066` for fresh stack, resumption, begin/complete/unwind, mutation,
  current-tree switch and layout. [Walk evidence](0014-render-phase.explainer.md).
- Source `packages/react-reconciler/src/ReactFiberWorkLoop.js:4809@bd1b10d8245d`,
  `:5378` and `packages/react-reconciler/src/ReactFiberCommitWork.js:3056@bd1b10d8245d`,
  `:3272`, `:4377`, `:5158` for passive drain and dev replay.
  Source `packages/react-reconciler/src/ReactFiberCommitEffects.js:756@bd1b10d8245d`,
  `:839` for attach and callback cleanup. [Earlier ordinary and replay comparison](0024-strict-mode.explainer.md#b4).
- Source `packages/react-reconciler/src/ReactFiberHooks.js:1793@bd1b10d8245d`,
  `:1922`, `:1963` for the same source's post-reconnect recheck.
  [Mount window](0024-strict-mode.explainer.md#b5) and [ordinary root frames](0060-reconciler.explainer.md#b1).

## Invariants

B2–B7 state the forward finite safety checks. B8 is the temporal property
under its named service premise. No new backwards invariant is claimed.

## Model

The whole-pair bounds come from the joint callers. P's standalone explorer
enumerates lengths and classes and its checked wrapper caps attempts. The
imported actions do not enforce those enumeration limits. The caller bounds
each length and class explicitly and guards every advance of the attempt
counter. It retains at most one target word of length two per attempt, with a
separate empty word for each visited host unit. A paused attempt has no
second budget on resume. K accepts a caller-supplied value and ordered lists
without imposing its explorer's list or value bounds. The joint attempt
word has at most two body entries in the accepted K operation and empty
callback lists. M's predicate does not enumerate the prop/ref domain or
select work. U's operator accepts any nonempty action word and pure reducer;
these checks bound one cell, values zero and one, and one or two actions.
No standalone exploration is lifted merely because its numeric limits are
larger.

For KL, the replay caller uses one host token, one callback identity and
at most one live cleanup obligation. Between ordinary attach and replayed
reattach it uses two disjoint cleanup generations for that callback on the
same host. The handle parameter required by L is unused. L's `Attach`
expects caller-supplied typed tokens, while its explorer restricts tokens
by enumeration. For KR, R requires exactly two context and two store
positions in the operator itself. `Examples`, `MaxRequests` and the
standalone explorer's one-publication guard do not restrict its imported
actions. Here there is one request, one name and at most two publications.
K's measured callback lists have at most one event per kind per ordinary
phase. On a dev mount the effect replay adds two cleanup and two setup
entries separately from the three ref entries in L's ref word. The snapshots
range over zero and one changed token per config. The alternate chooses token
two and adds the missed passive subscription. No profile permits more than
one gap write, a new name, two simultaneous roots or overlapping commits.

## Rulings

These are finite checks under pair assessment
with the credit limited to the configured callers as in
[R-398](0476-composition-coverage.guide.md#r-398). The focused
source observations below show the named order and outcomes for the tested
programs. They do not establish all permitted schedules or new trace-template
coverage under [R-129](0487-conformance-results.explainer.md#r-129).
The rules for [joint profiles and exact matching](0458-joint-profiles.guide.md) remain in force.

The broader assessment residuals are source correspondence for arbitrary
bailout and resumed/suspended unit shapes, changing selected batches and
their rebases, longer retirement histories, more ref/effect slots, multiple or
reentrant writes and generalized scheduler/paint service. None is discharged
by either finite caller. All seven measured rows close at the stated
profile bounds.

## Verification and completion

Run both profiles of each module and keep the timing and state records.

```sh
output=$(mktemp -d)
printf 'Results in %s\n' "$output"
react-tla check --only CompositionAttempt --only CompositionAttempt.alt \
  --only CompositionReplay --only CompositionReplay.alt \
  --timings-json "$output/composition-replay.json"
```

Source checkout only.

```sh
pnpm test test/contracts/composition-attempt.test.mjs
```

| Profile | Inputs | Generated / distinct |
| --- | --- | ---: |
| [CompositionAttempt.cfg](../tree/l2/composition-attempt/CompositionAttempt.cfg) | At most two attempts, one deferred class plus sync, host tail of length zero or one, seven input cases. | 1,186 / 612 |
| [CompositionAttempt.alt.cfg](../tree/l2/composition-attempt/CompositionAttempt.alt.cfg) | At most three attempts, two deferred classes plus sync, host tail of length zero or two, eight input cases including overwrite/restore. | 10,395 / 4,492 |
| [CompositionReplay.cfg](../tree/l2/composition-attempt/CompositionReplay.cfg) | Store reader and no-write controls; development and production where no gap write occurs. | 59 / 59 |
| [CompositionReplay.alt.cfg](../tree/l2/composition-attempt/CompositionReplay.alt.cfg) | Also a missed passive subscriber, with written token two instead of one. | 79 / 79 |

Everystate 0.4.13 rejected all thirty-six controls through the named checks.

- The [attempt controls](../tree/l2/composition-attempt/composition-attempt.mutants.mjs)
  insert a false host body, visit a host descendant after a memo skip, omit
  the dev entry, skip the equal selected dispatch, or publish the restored
  state. The skip control reaches a second visit with an empty host body
  word, violating the visit bound.
- After a discarded walk has already entered the target, one fault chooses
  its ticket and two other faults choose only its body word. The word faults
  keep the valid completed ticket and declared origin and reproduce the
  same body values and counts in the two attempts. The different entry IDs
  expose the substitution in both the dev StrictMode and ordinary
  render-phase reducer cases.
- Other faults erase a recorded visit during resume, different-class
  restart, unwind or the start after unwind. The restart and post-unwind
  start still append the new attempt. The unwind preserves the attempt
  count. The controls expose changes to the earlier words independently
  of the journal length.
- Further controls overwrite the host state on unwind, remove the
  decision, unwind, replacement or resume, drop deferred starts, omit
  the host tail or change the memo result after the recorded visit.
- The [replay controls](../tree/l2/composition-attempt/composition-replay.mutants.mjs)
  omit the ordinary layout setup or add a legal `passive-clean` entry
  before the ordinary mount passive setup. `OrdinaryCallbacks` rejects
  the resulting ledger at the phase cut even though R accepts either
  altered list.
- Moving the replayed layout cleanup after the physical ref detach
  preserves the final separate effect and ref words. `RefEffectOrder`
  rejects the effect prefix at the detach edge. An inconsistent second
  mount sample reaches publication and disables it before any seen
  obligation exists. `DriverCanAdvance` rejects that nonterminal cut.
  Advancing past the gap write without changing the snapshot and hiding
  the alternate passive reader's window after a real write both reach
  the mount offer. `MountWindow` rejects both offers.
- Five further controls omit initial subscription, collapse two reads into
  a single action, replace the submitted slots, queue during reconnection
  or bypass paint on the missed-reader path.
- The remaining replay faults leave the ref attached in the replay gap,
  publish a coherent stale pair on the second frame, write replay into the
  ordinary root ledger, schedule a missed reader, or drop service for the
  seen reader. The last fault reaches fair terminal stutter with an
  unsatisfied seen obligation.

The source probes ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `test/contracts/composition-attempt.test.mjs`) check four runs
across the pin and release. They observe memo skip, ordinary equal-event
entry with no host change and an ordinary hook rerender. A yielded
StrictMode transition publishes on continuation without more target calls.
A second yielded transition records two entries, then a sync update wins
without publishing the discarded value. The replay probe checks the first
frame before ordinary callbacks, a same-instance ref cleanup and reattach,
both store listeners absent at the write, two stable context readings and
two accepted store slots moving together on the separate update. Its
drained callback word equals the one observed at the update frame. The
probes observe bodies, listener counts and host frames. Complete
`performUnitOfWork` traces, every model word and browser paint are outside
their observation scope.
