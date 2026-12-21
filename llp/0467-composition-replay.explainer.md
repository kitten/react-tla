# Replay cleanup, effects and reducer batch composition

**Type:** Explainer
**Status:** Active
**Systems:** Activity, effect slots, refs, commit phases, Strict Mode, reducer batches and render/commit

## Intent and status

Capture scripts and Vitest checks in this LLP run in the source checkout.
The package contains the models and their configurations.

The check asks whether an observed cleanup can dispatch or write without
another host publication for the replayed operation. It covers the seven replay rows of the
[assessment](0459-composition-assessment.guide.md) and its
[pair inventory](composition/pairs.tsv). Each row closes for the two
configured bounds and the caller premises below.

| Pair | Disposition | Conditional closure |
| --- | --- | --- |
| AU | joint | `HiddenBatchComposition#RetainedBatch` binds the actual hidden path and its cleanup batch to a hidden body entry for the same reducer owner and the first revealed value. |
| EK | joint | `ReplayBatchComposition#OrdinaryAndReplay` binds slot/dependency identities in the ordinary effect lists to the raw Strict Mode word, including the distinct replay suffix. |
| EU | joint | `ReplayBatchComposition#OrdinaryBatch` checks that the dispatch came from the named ordinary setup and that its measured batch accounts for the next frame. |
| FK | joint | `ReplayBatchComposition#RefBoundary` checks one ref publication/layout pair per operation, with the attachment restored when mount replay drains. |
| IK | joint | `ReplayBatchComposition#CommitBoundary` checks that the ordinary commit and passive debt settle before the first replay cleanup and that replay consumes no extra commit. |
| KU | joint | `ReplayBatchComposition#ReplayBatch` checks cleanup provenance, ordered reducer admission and logical versus validation entries. The write alternative checks the sampled store value and its next publication with an unchanged reducer cell. |
| KW | joint | `ReplayBatchComposition#RenderCommitBoundary` checks that all raw ordinary callbacks project to the sealed ticket's commit log while replay adds neither an ordinary callback nor a host frame. |

## Behaviour

### B1: Retain the cleanup's reducer owner across a hide and reveal

One mounted, non-suspending child has a fixed parent, key, type, lifetime
token and two stable slots, one per phase. The model starts at its completed
ordinary mount with a plain initial value of 4. Hiding any one of the
enclosing Activity boundaries makes the child invisible and records layout
cleanup. The passive disconnect turn completes the hide log. One specified
cleanup sends the ordered positive increments to the retained token. The
caller admits the whole batch at one subsequent body entry while still
hidden. The invariant checks the recorded disconnect log against the actual
mode path before reveal. The body turn requires that path and the observed
visibility to agree that the owner is hidden. Reveal displays that entry's
value with the same token, reconnects both slots and records one owner
value frame. The hide presentation change and the hidden body are outside
the reducer frame count. The caller supplies the admission cut and frame
convention. The Activity relation and reducer relation agree
because the former adds each increment and the latter folds the same ordered
word with addition. The model computes the new cell from the pre-admission
cell and checks it against the old mounted value and the cleanup's receipt.
The selected boundary, phase and word stay fixed as the caller advances
from visible through disconnect, hidden and reveal to done. The receipt
appears at the selected cleanup. The body entry and admission must both
be absent through disconnect, present together before reveal and retained
through the first publication. The owner and mounted frame remain fixed
even if a later turn would rewrite all recorded occurrences together.

TLA tree/l2/composition-replay/HiddenBatchComposition.tla#RetainedBatch
TLA tree/l2/composition-replay/HiddenBatchComposition.tla#CleanupOrder

### B2: Keep ordinary and replayed effect callbacks identifiable

For one visible owner, the ordinary Effects steps generate padded slot
codes. Decoding retains the layout or passive phase, slot, and captured
dependency token. Cleanup carries the previous token. Setup carries the
new one. Replay walks the installed slots in phase and slot order. Raw
render, publication and callback records are appended as the turns occur.
StrictMode.Allows compares that word against the separately decoded
ordinary lists. Mount replay requires both development and root Strict
Mode. An update can validate the render again with equal or changed
dependencies. Its callback list still comes solely from the ordinary
Effects steps.

TLA tree/l2/composition-replay/ReplayBatchComposition.tla#OrdinaryAndReplay

### B3: Link an ordinary setup to the admitted reducer batch

A configured layout or passive setup sends one batch at mount. The
receipt records the emitted callback, phase, slot, lifetime token and
ordered actions before the next operation starts. The admission turn
consumes the receipt for that owner. The receipt remains unchanged
through admission and the follow-up. The admitted actions must match
both the receipt and the original input in order. The reducer predicate gets the
receipt's site, the actual admitted word, the stored result, one logical
body entry and the number of follow-up owner frames. The mount observation
uses the first host frame as evidence for plain initialization. The
profile exercises changed state. A bailout or concurrent retained queue
requires a different measurement.

TLA tree/l2/composition-replay/ReplayBatchComposition.tla#OrdinaryBatch

### B4: Align the ref observation with the commit boundary

Mutation publishes the same retained host target to EffectsRefs.
Ordinary layout finishes its pending ref window. The first mutation
samples a clear ref and an update samples the retained target. The raw
ref can detach and reattach during the replay layout turns. The
EffectsRefs boundary view samples the settled ref and stutters during
those turns. At replay completion the raw ref again equals the boundary
ref. The host receipt count stays at one through mount replay.

TLA tree/l2/composition-replay/ReplayBatchComposition.tla#RefBoundary

### B5: Settle the ordinary commit before running replay

CommitPhase.Begin gets the completed one-node tree and the passive bit.
Mutation and layout advance that commit. The passive turn clears its
debt when owed. On an equal-dependency update the Effects passive list
is serviced administratively and CommitPhase stutters. The replay suffix
starts only after the mount's ordinary passive turn. Its phases carry
neither an extra Begin/Mutate/Layout nor an extra Flush. The checked
commit and layout counters agree with the host receipt count at each
settled or replay turn.

TLA tree/l2/composition-replay/ReplayBatchComposition.tla#CommitBoundary

### B6: Carry replay cleanup work into the next operation

A configured layout or passive replay cleanup issues the reducer receipt
or a positive store write. The reducer path binds one ordinary logical
entry to the admitted batch. The additional validation body entry is
counted in the raw StrictMode word and omitted from the ordinary reducer
projection. It may neither consume a second batch nor cause a second
frame. In the write path, the owner reducer remains unchanged. The designated
cleanup changes the store and records its writer in the same turn.
Only the replay passive setup turn samples that value for the store reader.
The sample remains fixed through admission and publication.
A successor event actually publishes that value, satisfying Follows.
Production and development without root Strict Mode leave these replay
paths inert. The store path models a resampling reader and a seen
changed value.

TLA tree/l2/composition-replay/ReplayBatchComposition.tla#ReplayBatch

### B7: Project one sealed ticket to ordinary RenderCommit

Begin seals the selected value and a consecutive ticket ID.
Mutation publishes that ticket together with the ordinary layout
cleanups. Layout and passive append their own ordinary callbacks. The
single-node chain preserves slot order. At each replay or settled turn
the screen still equals the sealed ticket, the ordinary log agrees
with the retained raw ordinary entries, and there is exactly one raw
publication for the current operation and one host receipt with its
ID. The replay path can change receipt, store and raw ref state while
the RenderCommit projection stutters.

TLA tree/l2/composition-replay/ReplayBatchComposition.tla#RenderCommitBoundary

### B8: Condition progress on service of the admitted finite script

The combined Next action is enabled until terminal in each profile.
Every nonstuttering turn advances the finite script. There can be at
most one admission after the mount, and every hide has one body entry
and one reveal. The models check that weak fairness of their respective
Next action suffices for termination. The caller owns that service,
including delivery and eligibility to admit the recorded batch. Finite
progress is conditional on that weakly fair service. Each temporal
control removes service fairness only at an enabled admission or reveal
turn, leaving the transitions and other service obligations intact.
The counterexample reaches that turn and stutters indefinitely. With
all safety invariants enabled, each unfair model still exhausts for
safety and its temporal check rejects the stuttering run.

TLA tree/l2/composition-replay/ReplayBatchComposition.tla#EnabledTurn
TLA tree/l2/composition-replay/ReplayBatchComposition.tla#Serviced
TLA tree/l2/composition-replay/HiddenBatchComposition.tla#EnabledTurn
TLA tree/l2/composition-replay/HiddenBatchComposition.tla#Serviced

## Boundary contract

Each model uses one state history. Its phase actions and staged
observations supply the premises of its imported operators. In the
visible history the function owner token `"root-owner"`, commit node
and chain position `1`, and attach target `"root"` name distinct roles
in that one mounted subtree. A caller needs the following bindings and
interference restrictions to use the result.

| Pair | Binding, ownership and atomicity | Allowed interference and progress condition |
| --- | --- | --- |
| AU | The mounted argument, old frame, receipt, admitted word, hidden body and revealed value belong to one cell. The hide step changes the mode path and disconnects layout. Passive disconnect follows. The reveal step records connection and the owner value frame as one drained observation. A separate reset or replacement would change the lifetime premise. | Only the designated cleanup produces the batch. No removal, remount, second write, suspension or hidden background owner frame occurs. Service the disconnect, eligible hidden body and reveal. |
| EK | E owns installed slots and old/new dependency tokens. K receives the ordinary projection and the full raw trace. Ordinary layout and passive observe separate turns, and the installed slots are stable from the start to the end of replay. | Cleanup may enqueue or write. It does not change slot kind, replace the owner or invoke a nested publish. Service ordinary layout, passive and all replay callbacks. |
| EU | E's setup step is also the receipt step. U sees the batch only on later admission and body entry. The mount frame, token, phase and slot link the producer and the measurement. | The producer is unique. There is no lane skip, render-phase dispatch, rebase, partial drain, identity action or second request competing for that frame. Service the callback and its complete admitted update. |
| FK | F.Publish shares the ordinary host publication step. F.Finish shares layout. The target maps to one attachable root, with a clear sentinel. Raw ref changes inside replay remain private to that turn; the boundary ref is sampled again after replay setup. | Ref cleanup causes no further work in this profile. No competing ref writer or replacement runs from publication through replay. Service layout and replay to restore the sampled attachment. |
| IK | I.Begin uses the same completed tree as W.Begin. I.Mutate shares publication. I.Layout and the passive debt payoff take separate turns. K's word grows across the replay suffix with I settled throughout it. | No new Begin while callbacks or replay remain due. Service layout and any owed passive turn, then replay and any admitted successor. |
| KU | The cleanup emits a receipt or writes atomically with its raw callback. Admission and publication are later turns. The validation entry is a separate raw event for the same owner and candidate value. The store reader samples after both cleanup phases. | Exactly one selected writer, one resampling reader in the store case, no further write before publication and no competing action, cancellation, yield or rebase. Service the sample and the pending successor. |
| KW | The ticket, screen ID, raw host marker and host receipt refer to a single publication. Prepare, mutate, layout and passive use W's actual actions. Replay callback records are private to K. | No new ticket, ref republish, insertion effect, deletion or paint turn is offered inside this caller. Service the ready commit and its passive and replay turns. |

The visibility edges in AU and the admitted body turn are observation
boundaries. AU omits the individual host operations within each
visibility edge. Replay's layout/passive lists are phase turns with
callback order retained within a list. Applying the model to an
interleaving inside one list requires a mapping that preserves these
observations.

## Sources

- The [Activity profile](0022-activity.explainer.md#b3) relates hidden
  visibility, installed effects and stable identity. Its
  [lane model](0022-activity.explainer.md#b6) separates admission from that
  identity relation. The [hook projection](0333-usereducer-bailout.explainer.md#b5)
  supplies the ordinary mount and dispatch vocabulary.
- The [Strict Mode bridge](0024-strict-mode.explainer.md#b4) checks raw
  render and replay order with a stuttering host projection. Its
  [window checks](0024-strict-mode.explainer.md#b5) and
  [release and pin observations](0024-strict-mode.explainer.md#b6) cover
  other replay interleavings. This pilot reuses the public predicates
  and the [Effects slot-code decoding](../tree/l0/strict-mode/StrictMode.tla#L65).
- The [CommitTicket projection](0451-commit-observations.explainer.md#b1)
  binds ordinary commit and ref actions to one ticket. The archived
  [commit pair counterexample](0459-composition-assessment.guide.md#scratch-tlc-experiments)
  shows why separately enabled mutation and ref publication are insufficient.

## Invariants

The checked invariants are paired in B1–B8. The ref and commit checks
sample every relevant turn, including replay before the completed
StrictMode event. The callback check compares that completed event to
ordinary lists from the Effects state. The batch checks compare a
cleanup or setup receipt, the admission, the observed body entries,
and the frame or stored result. Starting with an empty receipt and no
sample, each visible batch check derives the producer turn from the
configured slot and path. It checks the newly emitted callback and
preserves the input, receipt, writer, store and sample outside their
respective turns. Reordering both the receipt and the admitted word
fails even when addition produces the same sum.

## Model

The [visible model](../tree/l2/composition-replay/ReplayBatchComposition.tla)
uses the imported E, F, I and W actions in Next. Contradictory premises
could block a conjunctive next step. EnabledTurn checks that this never
blocks a live turn in either finite profile. K and U are independent
checks on emitted observations and have no role in Next. The
[hidden model](../tree/l2/composition-replay/HiddenBatchComposition.tla)
constructs the hidden schedule before checking A and U. The Activity
phase lists are one event per populated phase. Both models support
terminal stuttering. Neither profile uses a state constraint or symmetry.

### Transfer bounds

| Pair | Operator and explorer boundary |
| --- | --- |
| AU | Activity's direct Display, Effects, Lifetime and Retain predicates accept supplied paths and change words. The standalone Activity explorer enumerates depth 2/3 and lengths up to 1/3. Here depth is exactly 2/3 and the single ordered batch is length 1/2. U.Dispatch takes a supplied nonempty word. The standalone hook samples do not bound all caller admissions or identify a reveal with the measured batch. |
| EK | E's Slots, Positions and dependency encoding are operator parameters. Here the shared shape fits 2/3 total slots and dependency tokens 0 and 1. E's standalone profiles use 3/4 total slots and token ceilings 2/1. K.Allows does not use its explorer's per-phase bound 1/3 or sampled value sets. The alternate's 2+1 and 1+2 shapes exercise two ordered callbacks in one phase. They do not cover all shapes in either standalone explorer. |
| EU | E supplies precisely the installed named setup and retained token. U.Dispatch accepts the concrete one/two ordered positive actions. A larger queue word, different equality class or hidden rebase has no transfer from this profile or from the sampled hook explorer. |
| FK | F.Publish and Finish accept a caller target and have no caller host or commit cap. The standalone EffectsRefs profiles use 2/3 hosts and 3/4 commits. This joint caller uses one stable root and one or two publications. K's transient raw detachment is outside the sampled F view. |
| IK | I.Begin checks distinct NodeIds directly. MaxTreeSize limits BeginAny, while checked standalone profiles separately cap the history at 2/3 commits with up to 3/4 nodes. This caller supplies exactly node 1 and at most two commits. Debt is derived from the mounted case or the chosen dependency change and checked against the ordinary passive turn. No explorer cap transfers a callback-replay schedule. |
| KU | U.Dispatch checks a supplied fold and the ordinary count. K supplies the raw validation count and seen-successor predicate. In the main model the mount value is 0, the follow-up reducer value is 1 or 3, and the store sample is 1 or 2. These are caller values. K's sampled explorer values and U's equality representatives do not imply either linkage. |
| KW | W accepts increasing completed tickets with ordered chain logs. Its standalone explorer uses 2/3 nodes, 2/1 slots and 3/2 attempts. This profile's single node and at most two completed operations fit the node/attempt counts, but its alternate admits two callbacks in one phase and three slots total. W's direct operators handle these logs, which this joint check explores independently of that standalone slot bound. |

Both visible profiles have a layout and a passive slot. The primary has
two total slots, one positive action, and changes dependencies on any
follow-up. The alternate has three total slots, two possible placements,
both two-action permutations, and a choice of equal or changed update
dependencies. Both vary the cleanup or setup slot and both mode flags
independently. The hidden profiles choose the hidden boundary in a
two/three-boundary path and issue the one/two-action word from either
phase. Neither profile implies a cutoff. A combined run with both a
replay dispatch and a store write, or with additional hidden or replay
episodes, has different demand and needs another check.

## Rulings

For the assessed replay rows, apply the scheduler guarantee/weak fairness
to service as in B8. These are internal checks. The rules for
[joint profiles and exact matching](0458-joint-profiles.guide.md)
govern public profiles and automatic discharge.
The seven closures concern the modeled bindings. General React
correspondence, including hidden-lane admission and the interpretation of
arbitrary raw development body entries as ordinary reducer measurements,
remains outside the pilot. A React caller must establish those
observations independently.

## Root replay, raw ref and the first follow-up

Run `pnpm exec vitest run conformance/observations/strict-observations/strict.test.mjs`.
The capture ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/strict-observations/capture.mjs`) loads the
uninstrumented mutation reconciler at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and released React 19.3.1
with react-reconciler 0.34.0. It records every body entry, host publication
and raw ref sample at resetAfterCommit, callback ref attach and returned
cleanup, effect call and reducer dispatch. One function owner has a
layout and a passive dependency on the value. It dispatches one increment
from the first layout cleanup. The stable callback ref must receive the
same host object twice if replay reattaches it. Stop after flushing the
root, before teardown.

In development with Strict Mode at the root, the owner renders zero
twice. Publication sees the clear ref. Attachment and both setups precede
layout cleanup, dispatch, ref cleanup and passive cleanup. Reattachment
precedes the two replay setups. The next two renders see one. The layout
cleanup precedes the second publication, where the ref is still attached.
Then layout setup, passive cleanup and passive setup complete the word.
The other six captures across the two builds (ordinary development,
ordinary production and strict production) each show one render and one
publication of zero, one attachment and both setups, without a dispatch.

At the pin see `packages/react-reconciler/src/ReactFiberWorkLoop.js`
5378–5404 for the development traversal, `ReactFiberCommitWork.js`
3000–3022, 3055–3058, 3196–3225 and 3294 for parent cleanup before host
detach and host attach before parent setup, and `ReactFiberHooks.js`
3689–3724 for reducer dispatch.

The observation check ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/strict-observations/strict.test.mjs`)
selects B6's two-slot dispatch path at slot one, with changing dependencies.
It extends ReplayBatchComposition and accumulates emitted trace suffixes,
receipt creation, ref changes and samples at mutation. The within-turn
order is the adapter's single parent and host traversal described above.
All eight captures reach the terminal equality witness with the applicable
safety invariants enabled. Everystate exhausts the same state count without
that witness for 16 altered words. On each validating root the five edits
omit the detach, omit the dispatch, clear the retained ref at the update,
insert an extra publication or drop the follow-up. Each other capture adds
a spurious render. These are finite observations under [R-398](0476-composition-coverage.guide.md#r-398).
They establish no new ordering across siblings, persistence clones or
interrupted renders.

## Verification and completion

```sh
react-tla check --only ReplayBatchComposition --only ReplayBatchComposition.alt \
  --only HiddenBatchComposition --only HiddenBatchComposition.alt --timings
```

Source checkout only.

```sh
pnpm exec vitest run test/contracts/composition-replay.test.mjs
```

Use `--timings-json` with a scratch output path to compare counts for the
four profiles under `tree/l2/composition-replay/`. Mutation rows are
counterexamples and do not credit exhaustion.

| Configuration | Generated | Distinct |
| --- | ---: | ---: |
| ReplayBatchComposition.cfg | 312 | 312 |
| ReplayBatchComposition.alt.cfg | 3,744 | 3,744 |
| HiddenBatchComposition.cfg | 20 | 20 |
| HiddenBatchComposition.alt.cfg | 60 | 60 |

The focused tests deliberately negate 12 reachable witnesses across the
four configurations. The witnesses include replay layout dispatch, a
sampled passive replay write before an additional frame, an ordinary
passive dispatch without validation, and a development root with Strict
Mode disabled. For Activity they record the still-hidden inner owner
after the passive cleanup batch runs and the first revealed value after
a layout cleanup batch. The 25 mutations target cleanup while still
visible, callback omission, bad attribution, detached ref, outstanding
debt, validation miscount, reordered action word, receipt rewrites on
ordinary and replay admission, a delayed cleanup write, a premature
sample at initialization or layout setup, stale store publication,
duplicate host receipt, reset or misaddressed owner, early admission,
delayed layout cleanup or body entry, rewritten owner history or passive
word, and disabled or unfair service. The 22 invariant controls exit 12.
The passive word rewrite violates the action property and two unfair
stutters violate eventual service. All three exit 13 in the focused
tests with every state invariant enabled. The
model selector also runs the repository's isolated check for each
declared mutation. Isolation means selecting the target property. An
edit can also violate other properties. Checking every other property
separately on the same edited profiles gave these additional failures.

| Edit | Other violated properties |
| --- | --- |
| Wrong ordinary dispatch site | ReplayBatch |
| Passive debt at replay start | EnabledTurn, Serviced |
| Counting validation as ordinary, or reversing the action word | OrdinaryBatch |
| Double publication during replay cleanup | OrdinaryAndReplay, OrdinaryBatch, RefBoundary, CommitBoundary, ReplayBatch |
| Blocking batch admission or reveal | Serviced |
| Leaving the hidden owner visible | EnabledTurn, Serviced |

The other seventeen edits passed their remaining properties. In particular,
the two unfair stutters preserve safety. Blocking service instead
violates both immediate enabledness and eventual service.

The same test file independently captures release React 19.3.1 on the
headless mutation host. In development Strict Mode, the replayed
layout cleanup dispatches actions 1 and 2 in one burst. In the separate
store probe a passive cleanup writes 2 with zero subscribers. The
dispatch produces raw body values 0, 0, 3, 3 and frames 0 and 3. The
write produces raw body values 0, 0, 2, 2 and frames 0 and 2.
Development without Strict Mode and production with Strict Mode each
produce a single frame at 0 with no cleanup work before teardown.
The capture corroborates the two sampled replay paths. The TLA coverage
remains conditional on the stated caller and observation mapping.

## Hidden cleanup observations

Capture ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/hidden-observations/capture.mjs`) on the uninstrumented
pinned reconciler and 19.3.1 in development and production. The mutation
host records every publication. Use the same child element for each render.
Hide one boundary at depths two and three, dispatch from layout or passive
cleanup and drain the scheduler before reveal. The two-level cases send
one increment. The three-level cases send both orders of one and two.

In all 16 cases per build and mode, the four host observations were
visible four, hidden four, hidden updated value and visible updated value.
Layout cleanup preceded the hide publication and passive cleanup followed
it. Both setups returned on reveal. Dispatch identity stayed constant.
The hidden update is a **host** publication. B1 counts only visible
reducer publications and separately records the hidden body entry.
The projection would be wrong for a consumer counting every host commit.

Replay ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/hidden-observations/hidden.test.mjs`) requires that raw
order and projects mount, input, receiving owner, hidden entry, visibility
and reveal onto HiddenBatchComposition. Each positive word reaches the
named observation in five states. Reverse the two received actions while
keeping the sent input fixed, substitute another receiver or report the old
value at reveal. Each corruption remains absent through the same five
states. The order control matters because addition alone cannot distinguish
the two inputs. The source boundaries are ReactFiberCommitWork.js at the
[pin](../react.sha), lines 3000 and 3196 for layout and 5158 and 4377
for passive disconnect and reconnect. Run
`pnpm exec vitest run conformance/observations/hidden-observations/hidden.test.mjs`.

## Cross-build observation check

Raw strict replay words agree between the two builds within each mode.
The retained host publishes the follow-up from cleanup only for the
development strict root in these traces. The hidden reducer and lifetime
captures also agree across modes. At depth three, pairing opposite send
orders at the same boundary and effect site gives 24 pairs over both
builds and modes. In each pair deleting just the send records makes the
words equal. Both end at 7 because addition commutes. Comparing only
the final host result would miss every such reversal.
