# Composition of child paths, state lifetimes and host refs

**Type:** Explainer
**Status:** Active
**Systems:** Children, keyed state, Activity, effects, refs, memo, reducer and root publication

## Intent and status

Capture scripts and Vitest checks in this LLP run in the source checkout.
The package contains the models and their configurations.

Each shared-use claim applies to one measured pair in the [assessment](0459-composition-assessment.guide.md)
and [inventory](composition/pairs.tsv). The claims here concern a single
retained parent and completed operations, with explicit mutation and layout
observations where specified. The joint checks use synthetic callers. The
conditional arguments apply when the consumer can supply the indicated
observations from one execution with a faithful adapter.
The rules for [joint profiles and exact matching](0458-joint-profiles.guide.md) continue to govern public
admission and automatic discharge.

## Behaviour

### B1: Materialize traversal paths before matching siblings

Use [CompositionPathAdapter](../tree/l2/composition-lifetimes/CompositionPathAdapter.tla)
for a finite input of arrays, elements and holes. The caller materializes the
ordered `Children.toArray` elements as one flat keyed array under the same
parent. The model calls `ChildrenContract!ToArray`. A null leaf occupies its
original source slot before filtering, so the next implicit segment uses its
original index even after the output is compacted. Each complete path becomes
one key, with nested array prefixes intact. The leaf carries the actual
component type token separately. Identical paths, including identical paths
of different types, reject the whole offer before either consumer changes.

Input keys use `LifetimeEnvironment!NoKey` and `Key(value)`. For
`ChildrenContract!Segment`, map absent keys to its empty string sentinel
and supply an injective `Encode` from present key strings to nonempty
string tokens. Reserve nondecimal strings for explicit segments so that
`TLC!ToString` of those tokens cannot collide with decimal index tokens.
Thus explicit empty, explicit dash, a numeric-looking explicit key and
the implicit index are different. The model samples the tokens
`empty`, `dash` and `one`. Bind the resulting tuple's equality to the
equality of the keys on the actual materialized elements, within this input
grammar. In particular, equal explicit keys at distinct nesting paths may
yield different keys and equal full paths are ambiguous. This binding is for
the materialized array, whose entries are now explicitly keyed. Raw JSX
slots, Fragment interiors, portals, arbitrary iterables and lazy resolution
require their own topology and input rules. A raw slot interpretation can
change continuity even when traversal order agrees.

`PathNormalization` also checks each offer against the selected input
word and turn. Every configured word can start. Each remaining offer,
pending publication and layout must share a successor with `Next` at
its turn. The edge check keeps the selected word through the whole
sequence and frames submitted data across publication and layout.

TLA tree/l2/composition-lifetimes/CompositionChildPaths.tla#PathNormalization

### B2: Carry the installed sibling list and the full retirement ledger

At a successful publication pass the normalized ordered descriptions and the
last installed rows to [CompositionLifetimeAdapter](../tree/l2/composition-lifetimes/CompositionLifetimeAdapter.tla).
`Install` selects the token of the equal key-and-kind description in the
same parent. For every unmatched entry it uses the entry's offset into a
range of fresh positive names. The caller reserves the whole range at that
publication, including unused offsets. `Notice` derives began and ended
from the two lifetime lists. `Retire` adds ended names to the irreversible
ledger. Thus ordering comes from traversal, continuity from the previous
installation, and freshness from allocation across all earlier publications.
Removal followed by return of the same description begins a new state
lifetime. A position-only reorder with stable keys retains state.

The path caller writes the child notice and root children at one publication
and frames both during layout. The edge check binds the notice's before
list to the previously installed root frame and derives the ended set
and next retirement ledger from the actual adjacent root lists.
Submitting a second request while the first
one owns the publication, changing the parent, and relabeling installed
keys behind the adapter would require a different binding. The child
operator accepts opaque names and an ordered list directly. Its standalone
key and kind alphabets and width bounds concern its adjacent-event explorer,
which has no accumulated retirement ledger. The joint profile adds that
ledger and checks the specific normalized words at width at most four.
The four-entry word has four publications and reserves twelve name
positions, of which eight are used for births.

TLA tree/l2/composition-lifetimes/CompositionChildPaths.tla#ChildNotice

TLA tree/l2/composition-lifetimes/CompositionChildPaths.tla#ChildNoticeEdge

### B3: Join Activity to one normalized key in one parent

On adjacent publications with one selected Activity in each, use the
complete materialized path as the key for `ActivityContract!Lifetime`.
Read the state epoch from that same selected installed row. Keep the
Activity type and the descendant probe's slot and type fixed. Read
the retirement ledger at the start of the publication, before adding
this publication's ended names. An unchanged path across a hide retains
the epoch. In the same word, shifting an unkeyed source leaf across a
hole changes the generated path; returning to its earlier path still
uses a fresh epoch. The accepted request carries the input turn as its
context token. The root edge check requires consumption of that pending
receipt, and the Activity check looks up the expected mode through its
published context. Open and hide have identical lists and epochs, so a
hide still requires the second receipt even when the only new observation
is visibility. The caller serializes the input turns. Descendant replacement
independent of the Activity path would require a new descendant binding.
The Activity display/state explorer's limits on mode depth and change
scripts give no path or epoch bound to the direct `Lifetime` predicate.
The checked path word uses a single visibility mode at each of four
publications.

TLA tree/l2/composition-lifetimes/CompositionChildPaths.tla#ActivityPath

### B4: Carry that same normalized word into the root receipt

An accepted offer enters `ReconcilerContract!Request` with exactly the
normalized descriptions and a context token. The serial caller freezes
that request before preparing a frame. At publication it includes the
new receipt, publishes the same rows as the child adapter and uses a
fresh frame ID. There is at most one unpublished request. Attachments
in the root contract are its abstract layout names. Each sampled context
and store pair comes from a fixed two-slot spine, independent of the
materialized list. This model supplies stable sample values, empty
callback lists and zero passive debt. A React adapter must supply the
actual eligibility, read provenance, callback logs and debt. A matching
keyed list alone supplies none of those fields. Rejection projects to a
root stutter. Layout follows as a separate root action.

`RootUsesRequest` checks the projection to the root's actual Request,
Publication and Layout relations on the same root variables. Before
publication, the accepted request IDs minus the preceding applied
receipts must be exactly the pending ID. After publication, the applied
receipts must equal the accepted IDs. The root publication relation
then binds the published descriptions and context to the latest receipt.
This catches a frame that advances the publication ID while reporting a
consistent but earlier receipt and context. The root
standalone explorer generates one publication with one or two requests
and fixture lists. Direct `Request` and `Publication` read the supplied
requests, require unique keys and ordered descriptions, and enforce the
two-reader shape. The joint caller explores up to four receipts and
publications at width four, carrying old frames and retirement forward.
These bounds come from the direct relation and the serial caller.
Other React receipt schedules need their own evidence.

TLA tree/l2/composition-lifetimes/CompositionChildPaths.tla#RootUsesRequest

### B5: Disconnect the ref while the Activity and its host persist

The ref caller observes one Activity with one selected ordinary object-ref
host. The Activity state epoch is the child token under a stable parent,
Activity type and descendant slot. The host has a separate birth name and
the attached ref has its own clear state. A hide selects clear for this
ref and detaches it during mutation. A reveal of the same Activity and
unchanged child selects the same host and can attach at layout. The
mode input belongs to that publication. The host probe must establish
physical retention on this visibility-only edge. Key replacement and a
later key return supply new component epochs, with old epochs tracked over
the entire word. An independent host replacement is a different operation
from a visibility-only edge in this caller.

The model checks the mode, Activity lifetime, host and ref together for
six turns with one mode per turn. `RefsContract` takes a real instance
name in Attach and the adapter keeps it disjoint from handles and clear.
The ref explorer's one or two host names and the Activity explorer's
depth and change counts give no bound on repeated visibility edges or
on physical host history from direct calls.

TLA tree/l2/composition-lifetimes/CompositionRefLifetimes.tla#ActivityRef

### B6: Give host changes their own binding to the state epoch

A child notice describes the state owner. A host binding comes from the
selected host under that owner. The caller records separate births for
state and host. This model has one selected object-ref host per live
owner. A fresh owner has a new host in this topology, deletion clears the
target, and an ordinary retained owner keeps its host unless the host
selection explicitly changes. The alternate replaces the host under
the same state token. Moving or disconnecting a ref in itself never
allocates a state epoch. Host and state birth names stay fresh past
removals, and clearing a ref during hide keeps the physical host live.

The publish action fixes the child notice and host target together.
The edge check binds the notice to the previously installed child list
and derives retirement from the two actual installed lists. Even a
successful host detach on deletion must carry the old child's ended
notice and advance its state retirement ledger.
`ChildHostBinding` derives the expected target from the input turn's
visibility and the live host. Every visible turn with a live host selects
that host and ends layout with that host attached. A hidden turn or
deletion selects clear. This binds the ref protocol to an actual host
even when a clear-to-clear window would be legal for the ref contract
alone.
`RefsContract!Detach` clears an outgoing object ref before a different
target is attached. `RefsContract!Attach` runs only at layout. Rely on the
actual attachment operations for the selected host and stable object
ref, and prevent competing writes and selection changes while layout
is pending. Callback retarget and imperative handle replacement have
their own modes, handle and cleanup rules in [LLP 0017](0017-refs.explainer.md).
There is one focus per word and up to three distinct host births on a
path, encoded in a six-name alphabet. This cap comes from the caller's
turns and birth policy. Direct Refs actions can be composed at a supplied
alphabet with the same guards. The standalone ref alphabets neither
equate these identities nor justify recycling a retired birth name.

`ChildHostBinding` checks the requested key, type and visibility against
the selected input at each publication. It checks each initial scenario,
remaining turn and layout for an actual successor. `HostNoticeEdge`
compares the saved host with the prior physical instance, tracks every
retirement and keeps the binding unchanged through layout.

TLA tree/l2/composition-lifetimes/CompositionRefLifetimes.tla#ChildHostBinding

TLA tree/l2/composition-lifetimes/CompositionRefLifetimes.tla#HostNoticeEdge

### B7: Bind the ended child and the EffectsRefs target to the same publication

Project the selected attachable target to `EffectsRefsContract!published`
and the object ref's attached identity to `refValue`. In the ordinary
visible words the target comes from the new child list. The Activity
word selects clear during hide while the physical host stays mounted,
then selects the same host on reveal. A stable target keeps the old ref
during mutation.
A new target or deletion publishes with a clear ref. The ensuing Finish
installs the new target, or leaves the ref clear on deletion. Because the
target is already frozen, no competing publish can change it between
mutation and finish. The proof observes the handoff states. Code running
in a raw host mutation callback can see other intermediate states under
[LLP 0042](0042-effects-refs.explainer.md) and R-072. B5 checks physical
retention independently of the attachable target.

`EffectsRefWindow` checks the temporal projection of those completed
mutation and layout edges to Publish and Finish, including their stutter
behavior. The reveal mutation leaves the ref clear until Finish even
though the physical host already exists. The direct ref-window operators
consume explicit targets independently of the host/commit sample counts
in the EffectsRefs standalone explorer. The ordinary and host-replacement words here each
have five publications with up to three distinct hosts. Broader commit
logs, readers and callback order retain their own premises.

TLA tree/l2/composition-lifetimes/CompositionRefLifetimes.tla#EffectsRefWindow

### B8: Keep reducer state on the component epoch across ref changes

Bind `UseReducerContract` to one cell belonging to the same component state
owner as the selected host. At a real mount, supply the ordinary lazy
initializer and bind its calls and value to the new epoch. At a retained
epoch, a measured event batch folds from the previous cell. At removal,
the stored cell for the removed owner becomes unavailable. An object ref
can disconnect on hide, or switch hosts at mutation and layout, while
the state epoch and reducer cell survive. The host-replacement word edits
the cell first, applies a two-action batch under a new host at the same
state epoch, then removes and mounts again. The measured batch belongs to
the retained epoch and its result is observed at that publication. Ref
attachment finishes separately. The capture edge checks the saved
pre-batch cell against the actual preceding installed cell, including
its owner and value. From initial value 11 the edit stores 13, so the
host replacement's batch `[3, 4]` must store 20. Recording 11 as the prior
value and returning 18 satisfies the local fold on that false record.
The capture edge rejects the stale record before it can justify the
result. Mounts and turns without an event batch have zero dispatch
render and frame counts.

Both profiles instantiate a pure integer initializer and addition, with
an ordinary mount and changed measured event batches only. The primary
uses single-action batches, and the alternate adds one two-action batch.
The reducer explorer's single-cell dispatch fixtures and sentinel cases
supply no multi-epoch claim. The direct Mount and Dispatch operators
check the substituted initializer, fold and events at these inputs.
This word fixes batch membership and excludes overlapping dispatches,
render-phase updates, Strict Mode mounts and ref callbacks that dispatch.

TLA tree/l2/composition-lifetimes/CompositionRefLifetimes.tla#ReducerRef

TLA tree/l2/composition-lifetimes/CompositionRefLifetimes.tla#ReducerCaptureEdge

### B9: Discharge the remaining lifetime joins by induction

Prose-only. Use a serial publication trace starting with empty installed
state. The child owner chooses the next sibling descriptions, allocates
fresh names and supplies adjacent notices. A branch preserving a
description keeps the epoch. A removal retires it and an unmatched
addition receives a fresh epoch. This is the B2 base and step, with a
new namespace for each parent birth. For Activity bind an actual retained
descendant via the prior installed slot and type. Its state epoch frames
over hide or reveal under that stable topology, and a replacement begins
a new epoch. Neither owner reads the effect, memo, Strict Mode or reducer
projection to decide continuity. These projections therefore consume the
lifetime guarantee in one direction. At a fresh mount they start from their
own initial state. At a retained epoch they read only that epoch's previous
data and the actual inputs. At an end they close only the ended epoch's
obligations. Given a legal prefix, each of the following steps establishes
the next matching prefix.

**AM.** Supply equal normalized Activity keys, stable ancestor and
descendant slots and types, fresh replacement epochs, and an ordinary
default memo component. Bind the memo baseline to that descendant's
last installed prop row and ref input. Sample the next props, ref
identity and actual selected state or context work from the same attempt.
When the descendant is retained and an update is observed,
`MemoContract!Props` permits reuse only if work is absent, the ref
identity is unchanged and every enumerable own prop matches under
`Object.is`. The previous row belongs to that epoch by induction, so the
retained descendant uses only its own row and a new epoch starts without
a reuse offer. Visibility changes alone frame the memo baseline if there
is no measured update. Hidden writes that schedule work must enter the
work sample. Discarded renders and callbacks cannot write the installed
baseline. This applies per ordinary observation, with a complete finite
prop row. The Activity depth and change caps and the memo fixture
alphabets of two tokens and two shapes do not transfer over the history.
Safety permits a render and supplies no reveal or update service. A reveal
needs an external visible offer and host service under the stable-mode
premises in B3.

Witness and control. Mount at Activity key `a` with descendant epoch 1,
props `{label: "x"}`, and ref input `r`. Hide with no descendant update,
then reveal and offer an ordinary update with equal props, the same ref,
and no selected work. The skip reads epoch 1's baseline. Replacing the
Activity key with `b` begins epoch 2. If the adapter offers the same skip
by reading epoch 1's baseline, the equality check in `Props` can accept
it. The epoch binding rejects the skip because epoch 2 has no previous row.

**CE.** Index one `EffectsContract` instance by each state epoch. Supply
fixed hook slot kinds for that epoch, all of its dependency tokens and a
dispatcher for the same commit's layout and passive turns. Initialize
and Place on a begin, then Mount with the actual dependency vector. A
retained epoch that renders uses Update when settled. The effect instance
stutters when a retained row has no effect update. On an end, run Unmount
with the prior installed debt, and retain the ended instance through its
Passive turn. Start any new epoch in a separate instance, even when the
key has returned. Prior setup installation and the fixed slot map give
the cleanup list for the old epoch, and the fresh instance starts with no
cleanup debt. Unmount advances to the gone stage only after Passive.
Batch these owner-local operations at their indicated phases with a
frozen publication ID. A reentrant callback that submits an update must
wait for those owners' settlement before taking the next observed commit.
This yields exactly the owner-local slot ordering and cleanup/setup
guarantees for completed phase observations. Sibling and tree-wide
callback order require a separate dispatcher proof. The effects slot
count fixes the instance vector and event code positions. The explorer
enumerates dependencies up to `MaxDep`, while the direct operations use
the supplied tokens. Bind them to
that domain when claiming `DependenciesWithinBound`. A local slot bound
never bounds the number of child epochs. Cleanup that is still owed is
safety; eventual passive cleanup requires the dispatcher to keep that
epoch's Passive enabled until serviced and weak fairness of this particular
passive action. The serial observation rule alone allows an owed turn to
stutter indefinitely.

Witness and control. At key `a`, kind `first`, mount epoch 1 with one
layout slot and one passive slot, both with dependency 0, and run its
Passive turn. Replace it at the same key with kind `second`, epoch 2,
with the same slot kinds and dependencies. Epoch 1 now has layout
cleanup and an owed passive cleanup. Epoch 2 has layout setup and an
owed passive setup. Service both owners' passive turns. A dispatcher
that reports the commit settled after running only epoch 2's passive
setup leaves epoch 1's previously installed passive slot uncleared.
The epoch 1 settlement requirement rejects that completion.

**CK.** Bind one visible ordinary function child's notice to a measured
Strict Mode operation. Classify that epoch's first observation as mount,
a retained measured operation as update, and its end as unmount. On
replacement, classify the end and begin on distinct epochs. Supply stable
development and Strict Mode flags for the profiled root and the measured
ordinary layout and passive logs of that owner. Keep one Strict Mode
observation stream per state epoch. Observe the owner-local ordered
operation at completion, with its publish entry aligned to the shared
root frame even if that frame also ends a different epoch.
`StrictModeContract!Allows` then gives the render/publication and
mount-only replay words. Render validation and effect replay stutter on
the child's installed epoch and its notice.
Therefore a replay cleanup does not consume an ended notice and a second
setup does not create a second birth. In the dispatcher step that records
a completed mount with a measured `seen` replay window, record the written
snapshot and reserve the epoch's next measured operation for its follow-up
update. Hold every competing publication for that epoch, including
retained prop updates prepared before the write and destructive requests.
Other epochs can progress if they preserve the snapshot and emit no
competing observation for this epoch. The reserved update reads the written snapshot with no
intervening write, publishes that read, then consumes the obligation.
The reservation supplies the next operation's kind and the pinned read
supplies its value, establishing `Follows`.
For no-window and `missed` observations the dispatcher has no reservation
to consume. The direct operators consume the actual logs and value
tokens, whereas the strict explorer samples one or three entries per
phase and one or two values. Keep the callback and follow-up order; a
matching occurrence count alone transfers no bound.

The next-offer
property is safety. An eventual seen update requires continued readiness
and weak fairness of the owned, continuously enabled update service
after replay, plus its commit-phase service.

Witness and control. In development Strict Mode, mount epoch 1 with
value 1 and a measured store replay window `Window("store", "seen", 2)`.
Allow the owner's next update to read and publish 2, with its ordinary
logs and no replay window. The single-epoch stream satisfies `Follows`.
If an already prepared prop update publishes 1 before the reserved
update, its own render, publication, and phase logs can satisfy
`Allows` with a stable store and the same child. It still violates
`Follows` at the first successor. The reservation blocks that stale
publication even if an update publishing 2 remains queued.

**CM.** Key-and-kind continuity under the same parent gives the memo
component instance. Bind its last installed row, the current attempt's
full incoming props, its old and new memo ref inputs and the actual
selected work bit to that instance. Keep the prior row stable until
publication and commit the incoming row only for an observed render,
using `MemoContract!Props`. A permitted skip keeps the prior row, which
by the prior prefix is the retained instance's row. Equal keys at a
replacement or later remount carry no memo baseline into that instance.
Custom comparators, Strict Mode, hot reload, and interleaved attempts
changing those inputs use different premises. Direct Props takes
caller-supplied finite records and stable identity tokens. The sampled
two prop shapes and the child explorer's widths are independent; the
argument uses the full record and the complete retirement ledger.
The guarantee is safety of an observed retained render or skip. Neither
contract schedules an update.

Witness and control. Begin memo child `a` with epoch 1 and prop row
`{label: "x"}` alongside sibling `b`. Reorder to `b,a` and offer `a`
the equal row, unchanged ref and no selected work. Its eligible skip
reads epoch 1's baseline. Remove `a`, then reinsert the same key and
kind at epoch 3 with those same inputs. A skip based on a cache indexed
only by key would pass the prop comparison against the retired row.
The new notice makes that previous row ineligible.

**CU.** Use the began/retained/ended classification for an ordinary
reducer component and bind one installed cell to its epoch. Only a
began notice instantiates that epoch's ordinary initialization, using
the measured initial argument, lazy flag, calls and pure initializer.
An ended notice drops that epoch's access to the cell and bars late
batch delivery to it. On a retained epoch, freeze the pre-batch cell,
the actual site and a nonempty ordered action word, including other
applied actions in the measured batch. Apply the measured reducer
boundary before updating the installed cell. By `Dispatch` the next
cell is the fold of exactly that word from that epoch's prior value.
Its render and frame counts use the measured batch boundary, including
the zero-publication case for an equal non-render update. Bind a
publication, when present, to the same owner and receipt. No later
dispatch can overwrite the frozen pre-batch value. This establishes by
induction both once-per-epoch ordinary initialization and no transfer
of an old cell or pending batch on remount. The direct operators take a
caller-supplied pure reducer and finite action sequence; explorer
sentinels and child widths do not bound delivery history. Only completed
mount and batch observations are covered. Any eventual batch claim would
require an external delivery, selection and commit premise for that
still-live epoch.

Witness and control. Begin key `a` at epoch 1 with argument 1 and lazy
initializer `x -> x + 10`, storing 11. A retained event batch
`[+2, +3]` folds to 16 and publishes once. End epoch 1, then mount the
same key at epoch 2 and initialize to 11 again. Deliver a delayed
`[+7]` batch addressed to epoch 1. The owner guard drops it. Relabeling
the batch by key and applying it to epoch 2 can pass a local fold from
11 to 18, and the epoch binding rejects that offer before it can publish.

## Boundary contract

| Owner and fields | Shared mapping and atomicity | Interference and bound transfer |
| --- | --- | --- |
| Traversal offer, paths and normalized list | The full tagged source path becomes the key on one materialized element. The child and root read the exact accepted list. Rejection writes neither installed list. | Preserve the source slots through traversal. The profile width counts elements after filtering. Depth is a source-path length bound and does not bound installed width. |
| Publication, state names and ended notices | The same before/after lists, receipt and mutation publication determine the state epoch and retirement. | One serialized parent and root. No pending update from another writer. A child name is fresh over the full prefix, including returns after an empty frame. |
| Physical host, selected ref target and held object ref | A selected host may be associated with one state owner. Mutation publishes the target and detaches an outgoing ref. Layout closes this binding before another offer. | A visibility-only disconnection frames the physical host. A host-only replacement frames the component epoch. The object-ref candidate alphabet is independent of the state-name alphabet. |
| Slots, Strict replay, memo rows and reducer data | Each reader sees the same epoch and the designated phase, settled operation or measured batch. Projection-local work frames the installed epoch. | The local owner controls its immutable inputs and outstanding work. The argument instantiates direct operators at those inputs and carries the ledger across calls. |

## Pair dispositions

| Pair | Route | Discharge |
| --- | --- | --- |
| AD | joint | CompositionChildPaths#ActivityPath and CompositionChildPaths#RootUsesRequest bind a singleton Activity's path and epoch to the pending visibility receipt, including a hide whose child list stays the same. |
| AL | joint | CompositionRefLifetimes#ActivityRef and CompositionRefLifetimes#EffectsRefWindow bind hide and reveal to a retained physical host and state epoch, and check that reveal keeps the ref clear until layout. |
| AM | argument | B9 carries the last default memo row across visibility on the same Activity descendant, supplies authentic work, props and ref separately and starts a new baseline on replacement. |
| CD | joint | CompositionChildPaths#PathNormalization, CompositionChildPaths#ChildNotice and CompositionChildPaths#ChildNoticeEdge check ordered, collision-screened paths, notices from the actual preceding array and irreversible retirement. |
| CE | argument | B9 sends begins, retained effects updates and ends to separate per-epoch Effects instances and keeps the ended epoch's passive cleanup debt until its measured settlement. |
| CF | joint | CompositionRefLifetimes#HostNoticeEdge, CompositionRefLifetimes#ChildHostBinding and CompositionRefLifetimes#EffectsRefWindow bind the ended notice and live host to the same mutation and require the visible target at settled layout. |
| CK | argument | B9 derives operation kind from the notice and keeps strict replay on the same epoch. A seen window reserves that epoch's very next observed operation for an update with the pinned snapshot. |
| CL | joint | CompositionRefLifetimes#ChildHostBinding and CompositionRefLifetimes#HostNoticeEdge bind the object ref target and independent host births to the actual adjacent child lists and retirement ledger, including host-only replacement. |
| CM | argument | B9 uses adjacent child continuity to retain the correct prior memo row, and compares the actual full props, work and ref for that same instance and attempt. |
| CU | argument | B9 binds initialization and dispatch folds to a state epoch, including measurement of no-publication batches and dropping obligations addressed to an ended epoch. |
| DR | joint | CompositionChildPaths#PathNormalization and CompositionChildPaths#RootUsesRequest join the collision-screened list to the pending receipt and check its actual consumption before layout. |
| LU | joint | CompositionRefLifetimes#ReducerCaptureEdge and CompositionRefLifetimes#ReducerRef check that host replacement folds from the actual preceding cell of the retained owner, while deletion and later return start a new cell. |

## Sources

- [LLP 0315](0315-children-traversal.explainer.md) and
  [LLP 0419](0419-child-paths.explainer.md) distinguish a traversal visit
  from a retained element and observe nested/escaped key words.
- [LLP 0442](0442-child-lifetime.explainer.md) and
  [LLP 0452](0452-lifetime-history.explainer.md) observe keyed and unkeyed
  state continuity, Activity retention and key replacement, and justify
  keeping the retired history. [LLP 0025](0025-child-reconcile.explainer.md)
  supplies completed notices on one keyed list.
- [LLP 0022](0022-activity.explainer.md),
  [LLP 0017](0017-refs.explainer.md) and
  [LLP 0042](0042-effects-refs.explainer.md) separate visibility, physical
  host target and ref windows. [LLP 0060](0060-reconciler.explainer.md)
  supplies the independent root contract.
- [LLP 0016](0016-effects.explainer.md),
  [LLP 0024](0024-strict-mode.explainer.md),
  [LLP 0317](0317-memoization.explainer.md) and
  [LLP 0333](0333-usereducer-bailout.explainer.md) supply the local
  ordinary operations and their evidence. An actual combined React trace
  must independently bind the values, phases and epochs above.

## Invariants

All eleven configured properties check safety and permit stuttering.
The runner reports a bad edge in RootUsesRequest, ChildNoticeEdge,
HostNoticeEdge, EffectsRefWindow or ReducerCaptureEdge with temporal exit 13.

INV-REFS checks the selected object ref's host pairing. TLA tree/l2/composition-lifetimes/CompositionRefLifetimes.tla#ChildHostBinding

For the path profiles, any eventual publication or layout claim needs
service of the frozen accepted request and layout, respectively.
Assuming the same serial adapter, each becomes continuously enabled
once the prior stage reaches its handoff, so weak fairness of Publish
and Layout would suffice after submission. AD additionally needs a
supplied reveal for the same Activity under stable topology. DR
checks through layout and leaves passive and paint obligations to their
own service evidence. For AL, CL and CF, eventual ref attachment or
completion requires the enabled Finish service after mutation, and AL
also requires the actual visible offer. The LU property covers an
already measured batch. Its model cannot force delivery to a still-live
epoch. B9 states the local progress premises separately. These are
external service conditions in the sense of
conditional progress and weak fairness.
No search here uses scheduler, clock, browser, or strong fairness.

## Model

The modules share the lifetime allocator and import the existing local
contracts. `CompositionChildPaths` separates Submit, Publish and Layout
and keeps the earlier request and state names for the next turn.
`CompositionRefLifetimes` separates Publish and Finish. Its ref actions
use Refs Attach and Detach directly, and its observer checks the
EffectsRefs projection on every word. The reducer fold uses the
same pure arithmetic throughout, so the testable fault concerns its
choice of owner's prior state. The Activity word and alternate
host-replacement word distinguish retention from stable ref identity.

Each profile checks every prefix of its explicitly selected words.
The specification allows indefinite stuttering before settlement. The
profiles add model evidence at the exact tuples below. Applying those
checks to React requires a separate trace binding at the same observations.

## Rulings

The pair dispositions apply pair assessment
at the documented interfaces and observations. Source-equivalence for
broader topology or service has its own evidence scope.

## R-419

MODEL-CORRECTION in a proposed Activity trace adapter. Counting exactly one
host publication per hide failed with a fresh child element. The mutation
host recorded two reset-after-commit calls on hide even though the same
host instance survived and the settled ref was clear. This occurred on
both builds in both modes. At the pin, ReactFiberBeginWork.js:737–771
defers hidden work onto OffscreenLane and resumes it separately. A prop
update for that subtree can therefore add work beyond the visibility
change. Supplying the identical child element isolates the one-publication
hide for this word. Keep the fresh-element case as a separate control.
Do not collapse extra commits to fit the word.

## Runtime observations

Run `pnpm exec vitest run conformance/observations/lifetime-observations`. The
capture ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/lifetime-observations/capture.mjs`) uses the mutation
host, one retained root, and synchronous inputs followed by a drain.
It loads the uninstrumented reconciler at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` or release 19.3.1 in each
of development and production. The replay ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/lifetime-observations/observations.test.mjs`)
requires a completed everystate trace for each recorded word. Each
corruption must accept the same prefix and block the changed final step.

* For tags and deep, pass the materialized Children.toArray elements
  to that root. Decode only the index and explicit segments used by B1.
  Read order from committed host children. Intern each dispatch by object
  equality, naming a new one by the cumulative number of prior requested
  entries plus its one-based index. Reorder retains epochs. Removal or
  a changed nesting path retires them. Reusing a retired epoch on return
  fails Publish for both words.
* For ordinary, replace and activity, name a newly observed dispatch or
  physical host by its first turn, independently. Sample the object ref
  at reset-after-commit and after drain. Changing component type gives a
  new owner and value 11. Changing just the host while dispatching 3 and
  4 retains the owner and folds 13 to 20. Hide and reveal retain the
  edited value 13. Changing the empty key to dash and back gives two
  fresh owners. Substituting the wrong owner or attaching the replacement
  before layout blocks Publish for each word.
* As an extra runtime control after each word, calling a retired dispatch
  adds no commit. In each single-child case the current dispatch then
  advances the fresh value from 11 to 12. This checks the observed stale
  delivery separately from the publication model. ReactChildFiber.js:565,
  825 and 968 match children by type and key, ReactFiberHooks.js:1299
  allocates the reducer queue and dispatch, and ReactFiberCommitWork.js:1268
  disconnects deleted fibers.

The four configurations contribute 20 accepted words and 32 rejected
corruptions. These are trace checks for B1–B3 and B5–B8. They do not
extend the profile bounds or cover arbitrary JSX transformations.

## Verification and completion

The bound ledger ties each child-path and ref-lifetime configuration
to its generated and distinct state counts. Each negative control names
the property it must violate.

Run the models and their declared controls together:

```sh
output=$(mktemp -d)
printf 'Results in %s\n' "$output"
react-tla check --only CompositionChildPaths --only CompositionChildPaths.alt \
  --only CompositionRefLifetimes --only CompositionRefLifetimes.alt \
  --timings-json "$output/composition-lifetimes.json"
```

| Profile | Selected words and limits | Everystate 0.4.7 generated / distinct |
| --- | --- | ---: |
| CompositionChildPaths | Activity hide/shift/return, keyed reorder/removal/return, duplicate rejection. Up to four offers, four publications, four entries and path depth two. | 32 / 32 |
| CompositionChildPaths.alt | Same Activity and keyed words plus nested-to-depth-three and return. Up to four offers, four publications and four entries. | 34 / 34 |
| CompositionRefLifetimes | Six-turn Activity word and five-turn ordinary word with type remount, deletion and return. One live state epoch and host per turn. | 23 / 23 |
| CompositionRefLifetimes.alt | Both primary words plus the five-turn host-only replacement word with a two-action reducer batch. One live state epoch and host per turn. | 33 / 33 |

The controls reach the first explicit empty key, the duplicate offer,
the depth-three transition in the alternate, a key return after an empty
frame, the Activity slot shift, and a root publication with the newest
receipt omitted. A separate control reuses both the old receipt and its
visible context on the hide publication. The controls also hold the path
and state epoch steady while dropping the hide, and invent an empty prior
list on a retained reorder. Further controls substitute the prior list for
the requested reorder and omit the collision word, layout or publication.
The ref controls reach hide, type remount, a layout attachment with the
mutation window left open, and reducer reset on host-only replacement
in the alternate. They also attach during reveal mutation and omit the
prior list on deletion, losing both the ended notice and retirement.
In the replacement word, one control keeps the target clear on every
turn and another substitutes the stale initial cell both at capture
and in the fold at the host swap. Other controls ignore a key or type change,
save a replacement as the prior host, drop retirement, omit layout or
the ordinary scenario and invent a frame without a dispatch. All
twenty-eight controls fail on the declared properties. The B9 witnesses and
controls are concrete argument traces. The successful release production
checks for ChildPaths and ChildLifetime are existing leaf evidence.
A separate React 19.3.1
development smoke check with a DOM host observed a clear ref while
hidden, the original host on reveal, retained reducer text after a host
type change, and a fresh value after removal and return. These were DOM
checkpoints. The four new profiles are model evidence.
