# Commit and attachment composition

**Type:** Explainer
**Status:** Active
**Systems:** TLA+ commit phase, effects, refs and render commit

## Intent and status

The eight commit and attachment pairs are listed in the [assessment](0459-composition-assessment.guide.md#bounds-and-discharge-procedure).
[CompositionCommit](../tree/l2/composition-commit/CompositionCommit.tla)
uses one completed offer, one ordered chain and one attachment per
publication. Seven pair dispositions use the joint check. FL has a local
inductive argument with checked instances in the same caller.

| Pair | Disposition | Evidence |
| --- | --- | --- |
| EF | joint | CompositionCommit#EffectAttachment binds the root effect round to the same published host and checks the held target on mount, retention, replacement and deletion. |
| EI | joint | CompositionCommit#EffectDebt checks that the debt taken at Begin agrees with the independently derived passive word and that pending slots belong to the current round. |
| EL | joint | CompositionCommit#EffectDetach checks that deletion retires the ref target at mutation while the owner can still owe passive cleanup, and that true retention keeps the attachment. |
| EW | joint | CompositionCommit#CallbackWord checks exact effect membership and traversal across the retained prefix and removed suffix. |
| FI | joint | CompositionCommit#RefCommitWindow couples a ref publication to mutation and its finish to layout, preserving the preceding held ref in before-mutation. |
| FL | argument | For a legal host attachment, the RefAttachmentBoundary target and RefsContract held value implement EffectsRefsContract by the Publish and Finish case split in B6. |
| FW | joint | CompositionCommit#RefTicket checks the ref against the published screen while W still has a separate sealed ticket in before-mutation. |
| IW | joint | CompositionCommit#TicketLifecycle and CompositionCommit#TicketProjection check the same completed ticket, the exact mutation cut and the passive decision from Begin through Layout and Flush. |

## Boundary contract

I is CommitPhaseContract, E is EffectsContract, L is RefsContract,
F is EffectsRefsContract and W is RenderCommitContract. The caller
supplies a completed offer with one root, a dependency token per chain
position, an attachable host token for a nonempty chain and its ref mode.
Offers stand for completed work supplied by the environment. The model
certifies consumption after the offer boundary. Completion of a render
attempt and provenance before that boundary are separate claims in
[CommitTicket](0451-commit-observations.explainer.md#b1) and
[RenderCommit](0040-render-commit-cycle.explainer.md#b2).

The chain has at most a parent and a child. Each position has one effect
owner for the history. Growth adds the child and removal deletes a
suffix. A removed owner stays retired. Position 1 is the root effect
owner and the site of one host ref. Its host token can change while
the effect owner remains the same. Unchanged host tokens retain the
same object or callback ref. Different host tokens must be fresh within
the root history. The fixed child ID, host IDs, clear sentinel and handle
domain are disjoint. Each owner supplies a fixed layout slot and passive
slot with the same input token in both slots. The token preserves
dependency equality. Ordinary returning callbacks, stable ref identity
in the retained case, and an exclusive commit lifecycle are premises.

The caller owns writes to the completed offer, active ticket, screen,
effect records, event log, attachment and debt. Place initializes the
fixed slots. An offer is admitted when the preceding round is painted.
Begin consumes it and freezes the previous screen as `prior`. No
environment step edits a sealed ticket, the ref, a callback list, or
the phase. Mutate changes the screen, publishes the target, takes the
layout cleanup slice and detaches any outgoing ref in one abstract step.
Layout attaches to the published target and emits setups in one step.
A callback that can observe intermediate writes, reenter the caller, or
throw needs a finer model. [CommitErrors](0477-commit-errors.explainer.md)
supplies individual calls and synchronous capture for the listed throw
sites. Its traces exclude reentrancy and intermediate host reads. The order within the mutation step between a
layout cleanup and the ref detach is abstracted. The model does order
detach before the subsequent attach and before passive cleanup. It
represents paint as caller service after the debt is discharged.

## Behaviour

### B1: Couple effects to the published attachment

For EF, the parent E stage and cause distinguish a live owner from
an owner whose deletion is in progress. E's `mounted` bit is historical
and can remain set after retirement. F reads `live`, `held` and
`refWindow`. F's publication begins the E layout round together with
the I mutation. An equal target stays held, including during a
dependency update. A different target leaves the ref clear until layout.
A replacement host on a retained effect owner takes E Update. Removing the
owner takes E Unmount and publishes the clear target. F Finish resolves
the attachment at Layout; E may still await a passive turn. B9 conditions
service of both stages.

TLA tree/l2/composition-commit/CompositionCommit.tla#EffectAttachment

### B2: Charge passive service to the same commit

For EI, each E instance reads the same old and new position membership
as the commit. Begin takes one unit of I debt when the dependency word
changes. The observer independently enumerates passive cleanups and setups
from the previous and offered words. Mount and deletion contribute
effects by position membership, and only unequal dependencies trigger work
for a retained position. Debt is due from Begin if that word is nonempty.
Before mutation the retained old dependency vectors remain installed.
From mutation onward both slots of every present owner must contain the
published token, including on the last ticket without another Begin.
Mutation opens just the affected owners' E round, where “affected”
includes present or removed owners with empty callback lists.
Layout closes empty rounds with no I debt and leaves real debt for a
later Flush. The next Begin requires the previous round to be clear.
B9 gives the service premise for Layout and Flush.

TLA tree/l2/composition-commit/CompositionCommit.tla#EffectDebt

### B3: Retire attachment and effect ownership at the deletion cut

For EL, `currentInstance` is the root attachment and E's parent
stage and cause track its associated effect owner's logical lifetime.
The shared identity is the owner at position 1 with its attached host
token. When the position is deleted, mutation detaches the old instance,
retires its token and records the root layout cleanup. The old passive
cleanup may still be due. Same-target retention preserves the ref while E
updates. A fresh target on the same owner detaches the old host in
mutation even while the owner remains live. Layout can only attach the
new target. A later Flush can finish a deleted owner's passive cleanup
without restoring an attachment. B9 covers service of those turns.

TLA tree/l2/composition-commit/CompositionCommit.tla#EffectDetach

### B4: Match the exact callback word to the ticket

For EW, the two E instances produce local slot codes. The caller drops
zero padding and maps each code to a W event with one-based chain
position, one-based slot and phase kind. Mutate emits layout cleanups,
Layout appends layout setups, and Flush appends passive cleanups followed
by passive setups. Cleanup of a removed suffix comes first, parent to
child, followed by changed retained positions in child-to-parent order.
Setups run child to parent. The two-position chain gives one mixed case,
a removed child followed by a changed parent. The event observer computes
the complete prefix from `prior.values` and `ticket.values`, independently
of the E codes and traversal assembly. The before-mutation step preserves
the previous public word through W Begin. B9 supplies the turns that
complete the new word.

TLA tree/l2/composition-commit/CompositionCommit.tla#CallbackWord

### B5: Authorize ref publication only at mutation

For FI, I's `tree` is a proposed tree from Begin onward. Its first
node is the target for the ref; the empty tree yields clear. F's
`live` is the published target and its ref window has a separate
state field. Before mutation, `live` and `held` still correspond to
the old screen. Only I Mutate opens the F window, even when the
target stays the same. An idle F Publish could open that window
without changing the target or held value, so equality of those two
values alone would miss the fault. I Layout finishes the ref window.
I Flush preserves it. B9 supplies the service needed to get from the
open window to Finish.

TLA tree/l2/composition-commit/CompositionCommit.tla#RefCommitWindow

### B6: Project host ref steps to Publish and Finish

For FL, use the attachment boundary's `live` and `refWindow` and
L's actual `held` as F's three fields. Assume a serialized publication
and layout turn, the fresh-or-retained host inputs above and no
independent L writes. Initially L is detached and F is settled with
both tokens clear. Strengthen the settled condition with L's instance
equal to `live` and the held value. In mutation, derive F Publish by
cases.

- Equal target. The caller stutters every L field and preserves its
  instance, held value and outstanding callback cleanup.
- Changed target from a nonempty tree. The settled condition enables
  L Detach, which clears the instance, held value, mode and ref
  cleanup debt. Publication updates the target and retires the old token.
- Changed target from an empty tree. L already has clear instance and
  held value, which the caller preserves. Publication sets the new target.

The caller opens the ref window in all three cases. At Layout, a
nonempty new target with a clear L instance enables Attach. Either
allowed mode sets its held value to the new target. If the ref stayed
attached, its instance and held value already equal the target. If the
new target is clear, the detached state is already correct. Closing the
window therefore implements F Finish and reestablishes the settled
condition. The remaining actions stutter F and L's instance and held
value. Begin changes only the requested mode on the ref boundary.
Freshness follows from rejecting retired targets at Offer and adding to
the retired set exactly on release. RefProjection compares each change
to the published host with the full previous retirement set. An older
target must stay retired and no unused target may be retired in advance.
RefBinding checks the requested mode against the sealed ticket even on
retention, when Attach would otherwise never consult it. The induction uses neither profile's
commit count or host count. The checked caller exercises both host modes
and distinguishes L's per-attachment cleanup bit from I passive debt.
B9 gives eventual Finish in the finite caller.

TLA tree/l2/composition-commit/CompositionCommit.tla#RefBinding
TLA tree/l2/composition-commit/CompositionCommit.tla#RefProjection

### B7: Read the ref against the published screen

For FW, the ref target is the host token of W's `screen`, including
clear for the empty screen. An offer and W Begin can change the
pending ticket while the screen and held value stay at the previous
generation. Mutate installs that ticket and publishes its target at the
same cut. The F window is open exactly in W's layout window. W Layout
finishes the attachment, after which W's idle or passive window sees
the held value for the published screen. W's callback events and paint
cannot advance the ref on their own. B9 conditions Finish and eventual
paint.

TLA tree/l2/composition-commit/CompositionCommit.tla#RefTicket

### B8: Use one sealed offer and one passive decision

For IW, W's `ticket.id` is I's Begun commit count. The ticket
carries the ordered dependency word and the host token. The I tree
contains that host token and, if present, the fixed child ID. Before
mutation, I has reserved the tree and W permits its mutation while the
screen still shows `prior`. The same mutation sets the new screen
and passes W's layout cleanup rule. I Layout advances its completion
count; W Layout appends setups and uses the bit fixed by I Begin to
enter its passive or idle window. The passive word gives an independent
check of that bit. The caller tests the resulting actions against W's
Begin, Mutation, Layout, Passive and Paint relations. B9 covers
completion of the consumed ticket and caller paint.

TLA tree/l2/composition-commit/CompositionCommit.tla#TicketLifecycle
TLA tree/l2/composition-commit/CompositionCommit.tla#TicketProjection

### B9: Service an already offered ticket

Progress assumes weak fairness of the combined `Service` action. On
these serial histories, only one service turn is enabled at an
outstanding rank. Offer and Place cannot intervene while that turn is
pending. The enabledness check requires the applicable Begin, Mutate,
Layout, Flush or Paint step to satisfy both `Service` and `Next`. Without
that conjunction the fair specification could exclude all behaviors
that reach a stranded offer. Removing service from the primary driver
previously passed with just 26 states.

Before service, `Next` must allow placement and each eligible bounded
offer. The check enumerates both dependency lengths and the empty word
directly from the configured bound, independent of the driver set.
Neither an unclaimed offer nor a begun ticket may exceed the budget.
Remaining effects owners determine the permitted chain lengths.
A retained target keeps its ref mode, a fresh target admits both modes
and a nonempty chain can be removed. Each service
step decreases the remaining rank in the sequence offered,
before-mutation, mutation, laid out with debt, laid out ready to paint,
and drained. Layout without debt skips a rank. A continuously outstanding
ticket would have to stutter forever at some rank, contradicting weak
fairness. Adjacent tickets cannot hide starvation of a prior ticket,
because every new offer requires a drained previous one. Placement must
install both effects. Every accepted offer must record the exact ticket,
including target and ref kind, and its claim must enter mutation with
that ticket. Service must advance the window or record paint. The claim is
eventual drain of supplied work. Arrival, wall-clock deadlines and
strong fairness are outside this service premise.

TLA tree/l2/composition-commit/CompositionCommit.tla#ServiceEnabled
TLA tree/l2/composition-commit/CompositionCommit.tla#TicketDrains

## Sources

- [CommitTicket](0451-commit-observations.explainer.md#b1) supplies the
  mutation/layout pairing and the independent callback observer.
- [EffectsRefs](0042-effects-refs.explainer.md#b1) supplies the
  attachment boundary and layout/passive handoff.
- [RenderCommit](0040-render-commit-cycle.explainer.md#b4) supplies
  per-owner lists and traversal over an ordered chain.
- [pair assessment baseline and scratch controls](0459-composition-assessment.guide.md#scratch-tlc-experiments)
  identify the idle ref publication fault. The new control reaches it
  with an already-held target as well as an outstanding offer.

## Invariants

The model checks all eight pair predicates plus service enabledness on
every reachable state at both tuples, and checks both step projections
and conditional drain as temporal properties.

## Model

Both configurations check the same transition relation and assertions.
`OfferAny` bounds exploration by commit count and dependency tokens.
It uses a guard at admission, so an already accepted last ticket still
runs every service turn. There is no state or action constraint that
prunes outstanding debt. The chain and freshness restrictions are
caller guards. Each ticket presents at most two distinct I node IDs.
I's `MaxTreeSize` limits its own `BeginAny`; the joint caller invokes
`Begin` directly with IDs in its configured `NodeIds`. Commit counts
in the standalone I explorer give no bound on direct `Begin` calls.

Neither the standalone F witness nor the L enumerator covers every new
host-count and commit-count combination. Here F reads the actual host
token and L Attach and Detach use those tokens under the joint caller's
guards. L's imperative handles, retargeting and callbacks that reenter
are outside that projection. E's two slots are fixed here; its own
`Next` enumerates slot vectors and token inputs, while the direct
Mount and Update operators take the caller's complete vectors.
The W operators accept caller-supplied batches and logs without the
RenderCommit explorer's render-attempt or work-size budget. The joint
caller checks the relevant direct calls at its own configurations.
There is no state-count or identity cutoff for the whole joint model.
The FL argument applies separately to the scoped host-ref steps.
The existing React replay evidence retains its original scope.
These two profiles establish TLA caller evidence for ordinary commits,
with renderer correspondence for any additional schedules left to
separate evidence.

## Rulings

Pair assessment permits these
conditional arguments and finite joint checks. The already-decided
[joint profiles and exact matching audit scope](0458-joint-profiles.guide.md#b2) governs
consumer use of the existing public groups.

## Verification and completion

Run the two default-discovery profiles and their registered mutants.

```sh
react-tla check --only CompositionCommit --only CompositionCommit.alt --jobs 1 --workers 1
```

Source checkout only.

```sh
pnpm test test/contracts/composition-commit.test.mjs
```

| Configuration under `tree/l2/composition-commit/` | Commit budget | Host IDs | Dependency tokens | Generated / distinct |
| --- | ---: | --- | --- | ---: |
| `CompositionCommit.cfg` | 4 | a, b | 0, 1 | 36,698 / 28,874 |
| `CompositionCommit.alt.cfg` | 5 | a, b, c | 0 | 14,174 / 11,258 |

Both pass with an empty queue on native everystate 0.4.7 with one
worker. The [bound audit](0487-conformance-results.explainer.md#bound-audit)
distinguishes the two profiles by their complete configuration paths.

The focused tests invert explicit observations on the pristine model
to reach retained refs with equal and changed dependencies, a sealed
replacement before mutation, replacements with and without passive debt,
whole-chain deletion, mixed suffix deletion and retained update, idle
offer with a live ref, and five commits across three host names.
Source mutants then reject skipped E bookkeeping, missing deletion debt,
preserved deleted refs, omitted and reversed cleanups, idle publication,
detach on retention, stale replacement targets, early screen publication,
blocked layout, missing ref-window transitions and early paint. The
cleanup omission still passes isolated W projection and fails exact
callback membership. Removing the fairness premise gives a stuttering
counterexample for an outstanding ticket.
