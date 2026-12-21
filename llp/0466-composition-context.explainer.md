# Fixed context readers across memo and root publication

**Type:** Explainer
**Status:** Active
**Systems:** Context, propagation, memo, render/commit, reconciler

## Intent and status

GJ, GR, GW, JM, JR and JW use a bounded caller for one root with a fixed
provider spine and a retained default-memo reader. See the
[pair inventory](composition/pairs.tsv) and
[assessment](0459-composition-assessment.guide.md). Every modeled publication is in scope, including mount and a
publication that acknowledges work without changing the observed value.

| Pair | Disposition | Discharge |
|---|---|---|
| GJ | argument | On the fixed six-node forest, the stack owner and Context's nearest matching ancestor coincide in both placements. Project each provider token and the four corresponding readings through the one publication. |
| GR | joint | CompositionContext#RootReads and CompositionContext#RootProtocol with G's slots 3 and 4 as the reconciler's two ordered context observations on the same generation. |
| GW | argument | The frozen provider/read frame occupies the render ticket's sole payload slot. Begin reserves the next generation and Mutation installs the ticket once, satisfying G's stronger consecutive-generation requirement. |
| JM | joint | CompositionContext#SelectedMemoWork against the selected replacement, the retained reader's cached dependency, and J's revision at mutation. |
| JR | joint | CompositionContext#RootReads and CompositionContext#RootProtocol against J readers 5 and 6 and their common nearest provider, including the root receipt's required value. |
| JW | argument | Opaque ticket payload and J publication consume the same immutable selection, with J's shown, earlier, reading and revised rows installed at Mutation and framed outside it. |

## Behaviour

<a id="b1"></a>
### B1: Bind the nearest provider to fixed observation slots

The parent sequence is `<<0,1,1,1,2,2>>`. Providers 1 and 2 and consumers
3 through 6 retain their positions and contexts. Readers 3 and 4 see
provider 1. Readers 5 and 6 see provider 2 when it shadows context A and
provider 1 when provider 2 supplies B. The two cases exhaust this
placement. Each reader has an A provider. A reader with no provider
would require a different projection for G, whose owner must name a
provider in the frame.

For GJ, before placement the context and visible frame are initialized
independently. Placement changes only topology. The pilot's stack lookup
uses the reader position and provider 2's context. The Context child
computes the ancestor relation, filters by context and chooses the nearest
match. The parent sequence gives the same owner in both computations,
including when the two providers have equal values. Both sides read the
selected token at that owner. The memo slot can supply a cached token
when its selected dependency is unchanged, as established in B4.
The first mutation establishes the G domains and owner map. Every
later mutation uses the same placement. Offers, capture, abort, arm
and layout preserve the published frame. This establishes nearest
ownership and consistent readings on every observed frame in this
placement, even when a replacement to the hidden outer provider
leaves the shadow readers unchanged.

TLA tree/l2/composition-context/CompositionContext.tla#NearestProjection

<a id="b2"></a>
### B2: Seal one selection and publish it once

The base propagation caller appends one payload and one class entry
per offer. A capture freezes an exclusive cut and the selected class.
The selection at admission is the union of prior receipts and the
eligible, captured entries. Each provider's value is the replacement
from its greatest selected submission index, or zero before any
replacement. Abort is possible before arm and leaves the old receipts,
screen and dependency intact. Offers during capture or after arm append
outside the cut. An armed ticket admits only appends before its
mutation. Every step without a screen change preserves the armed
window, ticket, memo observation and captured work once armed.
Layout follows mutation. The journal, cut and receipts
determine the values before either component's publication is used.

For GW, arm computes all four slots and stores the complete frame as
`ticket.values[1]` without changing the screen. Both the ticket ID and
the payload ID equal the previous screen ID plus one. Mutation installs the ticket and acknowledges the
selection in one step. Since the screen stays fixed until mutation,
the G view obtained from `screen.values[1]` advances by one. W's
operator permits a jump in isolation. The caller supplies the stronger
ID rule. The provider and owner fields come from B1 and the same
candidate as the readings. The ticket slot is opaque to W. Its single
position places no bound on the four G reader positions it contains.

For JW, the same mutation calls J's Publish with the values from the
still-frozen selection. On that step J installs provider values and
readings, copies the prior shown vector to earlier, and marks the
consumers whose nearest provider changed value. This follows from J's
Publish semantics, with the selected memo slot justified by B4.
Initialization and the one Place are legal J steps, and the remaining
actions frame J's fields. The two views have one observable
publication, with no intermediate frame containing only the new
J values or only the new W ticket.

TLA tree/l2/composition-context/CompositionContext.tla#TicketPublication
The pilot checks the selected topology, the appended offer and the
captured lane and cut after their turns. Abort must release the capture
and arming must enter mutation. These postconditions prevent a branch
that leaves the pilot unchanged from counting as service.

TLA tree/l2/composition-context/CompositionContext.tla#ArmedCanPublish

<a id="b3"></a>
### B3: Observe the same two readers on the root frame

In either placement the spine is J readers 5 and 6, also G slots 3
and 4. Those slots share one provider. The other J readers stay in the
model and can observe another token in the very same generation.
The root's fixed reader slots 1 and 2 take the spine's two observations
in this order. The memoized reader can retain its previously committed
observation. The slot represents that reader's value at publication,
so reuse does not manufacture a new body invocation.

Project the append-only journal to root requests by retaining only
offers for the spine provider. `RootIndex(i)` counts that provider's
entries through submission index `i`. On retained entries it is a
strictly increasing map to the projected positions. Every matching
append produces one root request, preserving old indices. An offer for
the other provider stutters at this boundary. At mutation, project
the selected receipts through the same map. The root's latest applied
request is therefore the last selected replacement for the spine,
with zero in both models if there is no such request. The root provider
field comes from that provider's selected value. Its reader observations
come from the sealed ticket's individual slots. This makes receipt
eligibility and reader provenance independently accountable from the
root contract's coherence guard.

The root has an empty keyed list, two inert store samples of zero,
empty logs, empty attachment and retirement sets, and no passive debt.
The ticket retains its single slot across updates, so W has no suffix
deletion or log traversal obligation in this profile.
The root phase is settled before and during ticket arm, becomes layout
at the common mutation, and returns to settled on layout. The root
publication record is written only by the common mutation. RootProtocol
checks exported Request, Publication and Layout steps or root stutters.
RootReads checks the exact projection of the post-mutation receipts and
both observer bindings. These checks inspect the producer's transitions.
A coherent root frame with old receipts can satisfy RootProtocol
while violating RootReads.

TLA tree/l2/composition-context/CompositionContext.tla#RootProtocol
TLA tree/l2/composition-context/CompositionContext.tla#RootReads

<a id="b4"></a>
### B4: Distinguish selected context work from a pending offer

Reader 5 is retained after mount, with one stable immutable prop token,
the same ref token, and no independent component updates. On mount
its body observes the initial stack value. For each admitted update
the work signal requires a newly selected replacement for the spine
provider and a different selected token from the retained dependency.
An unselected payload, a queued change to a shadowed provider, or a
replacement superseded by an already acknowledged later entry can
leave the dependency unchanged.

The old installed dependency equals the previous published reading.
That holds at mount and is preserved when a render installs the
selected value or a bailout retains the equal value. If the selected
token differs, the frozen receipt union must contain a newly selected
entry for this provider, since only those entries can change its
greatest selected index. Thus the work signal equals the change
test on the old dependency. It also equals J's revision at the
common mutation. The pilot decides whether the body runs from its
own work signal when it arms the ticket. Arm records the observed
value in the ticket and freezes the decision alongside it. The
publication checks the memo predicate, so dropping a render with
true selected work is observable even with
equal props and ref. The caller uses a legal bailout in the no-work
case. The public predicate also allows a render in that case.
The pilot checks its own fixed choice separately. Mount must render
with no selected replacement, including when the cached token happens
to equal the initial reading. A retained visit renders exactly on
revision in this pilot. Every other turn, including abort, preserves
the installed dependency. At mutation the frozen memo observation
must supply the published reading.

TLA tree/l2/composition-context/CompositionContext.tla#SelectedMemoWork

## Boundary contract

| Shared state | Owner and writer | Reader and interference |
|---|---|---|
| Placement, kinds, contexts and ancestry | J Place once | StackOwner and J's separate ancestor lookup use that placement. Neither admission nor a provider offer moves or removes a node. |
| Journal, submitted classes, capture and receipts | Base propagation appends offers, captures and aborts, or acknowledges on mutation | J values, memo and the root request projection use the same positions. A late offer extends only the tail. Other roots, rebinding and other journal writers are excluded. |
| Selected candidate, memo decision and prior dependency | W Begin and the memo adapter arm one candidate. W Mutation installs its payload and the memo adapter installs its dependency. | J mutation receives the frozen selection. G observes the payload, and the root observes two of its readings. Abort before arm leaves every observer unchanged. After arm no private step can replace this ticket or memo decision. |
| R root frame and lifecycle window | The common mutation writes `rootFrame` and moves the window to layout. Layout settles it. | Each R reader slot has a fixed J/G source on the same root and generation. There are no keyed edits, reentrant callbacks, external store writers, or competing committers. |

The order of discharge is placement and journal, frozen selection,
stack observations and the retained dependency, then the simultaneous
publication projections. G and R coherence are checked at the end.
Their predicates are never used as input to derive ownership, eligibility
or memo work. The caller invokes J and W actions and checks their
agreement with the other observers at the publication.

- **GJ.** Agreement of nearest ownership and tokens holds on every
  visible frame. Neither view schedules the next publication.
- **GR.** The two slots describe G's current generation. Armed mutation
  and subsequent layout each need their own service. The pilot ends
  the commit window at layout.
- **GW.** The frame stays private until mutation advances G's generation.
  The armed mutation and layout service conditions also apply here.
- **JM.** True selected revision work rules out bailout for a committed
  retained attempt. A pending offer can remain unselected or an unarmed
  capture can abort. Memo supplies no service premise.
- **JR.** The selected root request and J slot values agree at the
  common mutation. J supplies neither mutation nor layout service.
- **JW.** J's provider values, readings and revisions install at the
  ticket mutation. The armed mutation and layout service conditions
  apply after arm. An aborted attempt has no eventual commit obligation.

`ArmedCanPublish` checks that `PilotNext` can take the same step as
each required action. It covers every topology and bounded offer,
capture of each outstanding lane, abort before arm, arm, mutation
and layout. Requiring only an enabled `CommitContext` would let the
pilot omit mutation entirely. That change leaves five states in the
primary profile and still permits the local action.
Appending offers leaves an armed mutation enabled, and that action
changes the screen. Layout is continuously enabled once mutation
enters the layout window and pending offers preserve that window.
Weak fairness of CommitContext and the Layout step framed by PilotNext
would suffice to service those windows in this model. The two profiles run
without any fairness conjunct or liveness property. No fairness of
capture, arm, abort, any Scheduler turn, clock, or delivery is supplied.
This uses the scope of conditional progress and weak fairness
and leaves the [scheduler premises](0456-scheduler-environment.explainer.md#b4)
with the caller.

## Sources

- B1 and B2 reuse the contract-level context forest and the fixed
  propagation caller. The existing React context fixtures exercise
  foreign and shadow providers and interrupted observations.
  [Context](0018-context.explainer.md) · [Propagation and fixture scope](0045-context-propagation.explainer.md#verification-and-completion)
- B2 and B3 use abstract commit and root windows. The root contract
  requires the caller to supply the real observations and obligations.
  [Commit pipeline](0040-render-commit-cycle.explainer.md) · [Root publication](0060-reconciler.explainer.md#b1)
- B4 uses the default memo gate for work, shallow props and ref. The
  existing memo work witness uses local state. This pilot adds a model
  for selected context work at the same retained reader. Applying the
  model to React needs an independently observed binding of the retained
  fiber and its context dependency, the selected render and dependency
  change, the body evidence and the committed root frame. The offer
  classes here do not implement React's lane propagation or priority
  policy. [Default memo source and evidence](0317-memoization.explainer.md#sources)

## Invariants

- INV-TEAR — TLA tree/l2/composition-context/CompositionContext.tla#NearestProjection
- INV-ATOMIC — TLA tree/l2/composition-context/CompositionContext.tla#TicketPublication

## Model

The two profiles explore both placements and singleton sync or deferred
captures. Every offer is for provider 1 or 2. The offer budget is a
guard on exploration in `Other`. It limits journal growth directly.
Each update commit consumes at least one newly selected offer.
Consequently a profile with N offers has at most N+1 publications
including mount. Aborts and extra attempts before arm do not consume
this budget. Both profiles have exactly four G readers and two R
context slots. Deadlock checking is off for finite schedules that
can finish with no enabled step. The guard checks stop requiring new
offers once the configured journal is full.

| Profile | Offer tokens, plus initial 0 | Offers | Maximum publications |
|---|---|---|---|
| CompositionContext | 1 | 2 | 3 |
| CompositionContext.alt | 1, 2 | 3 | 4 |

The six-node J binding comes from the existing G bridge. J's standalone
explorers at 3 and 4 fibers cannot enumerate it. The direct Place
and Publish actions can operate on the correctly instantiated six IDs
with the caller's acyclic maps and finite values. G Publish enforces
coherence, fixed domains after mount and successive generations.
G's ordinary offer budgets belong to its explorer.

For GR and JR the projected R root request count is at most the offer
budget. R's standalone explorer admits one publication and one or
two example requests. The direct Request and Publication actions can
take the projected records over successive commits. The two context and
two store slots are operator requirements, so larger request or attempt
bounds do not allow forwarding four context values. For GW and JW the
one W payload slot fits the producer representation. W's chain size,
effect and attempt budgets constrain the separate explorer, while the
direct operators take caller-supplied tickets and ordered logs. For JM,
the one prop shape and fixed ref suffice for the selected-work gate.
Memo's sample tokens, shapes and number of probes are explorer choices.
Its operator takes the supplied identity rows, ref and work signal.
These checks credit their exact bounded history and placement. Extending
either offer alphabet or topology needs its own transfer argument or
check. There is no search cutoff theorem.

## Rulings

The argument and joint rows conditionally discharge the six assessed pairs
for this one-root caller with a fixed provider spine and retained default-memo reader. The public catalogue and
composition notices continue to follow
[joint profiles and exact matching](0458-joint-profiles.guide.md). These pairs need no
additional ruling for the stated scope.

## Verification and completion

```sh
react-tla check --only CompositionContext --only CompositionContext.alt --jobs 1 --workers 1 --timings
```

Source checkout only.

```sh
pnpm exec vitest run test/contracts/composition-context.test.mjs
```

The primary exhausts 897 generated and 585 distinct states. The
alternate exhausts 75,161 generated and 45,065 distinct states. Both
have an empty queue and check the six properties in their configs.
The checked profile paths are
`tree/l2/composition-context/CompositionContext.cfg` and
`tree/l2/composition-context/CompositionContext.alt.cfg`. Add
`--timings-json composition-context-timings.json` to capture
the model counts and statuses together with the mutant results. The
bound records use full configuration paths, pass status and both
counts under [R-398](0476-composition-coverage.guide.md#r-398).

The [source controls](../tree/l2/composition-context/compositionContext.mutants.mjs)
run separately from the pristine profiles. They produce counterexamples
on reachable steps for wrong shadow ownership even at equal mount
tokens, a ticket jump, late offers that strand or disarm an armed mutation,
a changed spine value without its matching root receipt, a coherent yet
stale root observation, an omitted receipt under an unchanged context
token, missing or incorrectly marked mount work, a changed dependency
on abort, dropping the no-work bailout, a bailout despite selected
context work, and mistaking pending work for selected work. The stale and same-token receipt controls
exhaust RootProtocol successfully in isolation. As examples of
ordinary enabled histories, choose the shadow placement and offer
only provider 1 to reach a retained bailout of reader 5. Offer
provider 2 in a captured class to reach its selected render.
In the alternate, submit deferred value 1 then sync value 2 for the
spine, publish sync, and then capture deferred. The latter acknowledges
the older entry while preserving the version 2 dependency.
