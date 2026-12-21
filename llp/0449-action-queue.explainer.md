# Ordered queue receipts, serial Actions and search

**Type:** Explainer
**Status:** Active
**Systems:** Hook updates, Action state and one-root publication

## Intent and status

B1 specifies the public observations. B2 through B4 supply the conditional QueueSearch guarantee.
The [exact-group audit](0458-joint-profiles.guide.md#b2) discharges the composition
notice for one exact QueueSearch binding with a single queue, bounded
arrivals and weakly fair host, clock and network service. Direct uses of
ActionQueueEnvironment still need a coupling premise. See the separate
[scheduler obligations](0456-scheduler-environment.explainer.md)
for root selection, preemption and conditional progress.

## Behaviour

<a id="b1"></a>
### B1: Check the ordered calls and the complete Action cohort

Import `@0no-co/react-tla/environments/action-queue.tla` with the two contracts
for [updates](0010-update-queue.explainer.md) and
[transitions](0021-transitions.explainer.md). Bind `InitialValue` and
a pure binary `Apply(previous, call)`. Use positive, increasing integer
IDs, with one payload per ID. For example, to record the order of a
publication, represent each request by a record having an `id` field.

```tla
Put(ids, call) == Append(ids, call.id)
A == INSTANCE ActionQueueEnvironment WITH InitialValue <- <<>>, Apply <- Put
One == [id |-> 1]
Two == [id |-> 2]
Batch == <<A!Request(One, {"d"}, <<>>), A!Request(Two, {"sync"}, <<>>)>>
First == A!Receipt(Batch, {}, {"sync"}, 3, <<>>, <<Two>>, <<2>>)
Rebased == A!Receipt(Batch, {2}, {"d"}, 3, <<>>, <<One,Two>>, <<1,2>>)
```

Supply the complete ledger. Each `Request` carries its classes and
inherited adjustment calls. Before the exclusive boundary, select the
classes offered by the caller and include already acknowledged IDs.
Replay requests in submission order. An inherited adjustment shared by
several requests appears once, ahead of its first selected request.
Append the explicit adjustments at the boundary. `Receipt` compares
both the observed calls and their fold. The class set, captured cut,
prior acknowledgements, successful preparation and legality of the
inputs remain premises. Use `UpdateQueueClassSelection` separately
when a claim requires reservation and preemption.

`OptimisticView(base, changes, shown)` folds ordered changes with the
same pure operator. Supply the new base on rebase and the empty change
list after rollback. Use the existing `TransitionsContract!Scope` for
the synchronous callback and for explicit rewrapping after an await.
The two scope observations and the optimistic projection do not choose
a work class. The ordered call example uses digits. Different applications
can supply different pure operators.

`ActionWord(ids, events)` takes one nonempty, already submitted cohort
on one instance. `Start(id, previous)` must run the oldest waiting
action with the last successful result, starting with `InitialValue`.
`Resolve(id, result)` records that callback's return value. The caller
checks that value against its action. A `View(pending, shown)` before
completion shows the original value with pending true. Require either
one final view of the last result with pending false, or a terminal
`Reject(id, reason)` for the active action with no next start or
success publication. The reason is an observed token. Selection of an
error handler and settlement of the promise are separate premises.
A prefix ending on an unfinished callback cannot pass as complete.

TLA tree/l0/transitions/ActionQueueCheck.tla#CompleteCohort
TLA tree/l0/transitions/ActionQueueCheck.tla#SelectedCalls

<a id="b2"></a>
### B2: Preserve the captured cut through seal and publication

One available root accepts one deferred call or two caller-linked calls
before a synchronous arrival. Stage and transfer the calls to the
shared pending list. A new ticket reserves a root class and any
explicitly linked deferred class, captures an exclusive cut and drains
the pending list to durable history. Only that first ticket yields.
The service receipt records schedule, start, yield, continue or
cancel, and finish with their work classes. Seal and commit are
separate ticket stages. A canceled ticket loses its right to
publish. Staging and transfer retain its calls. The logical clock
advances through serviced turns with no elapsed-time assertion.

| Sync input | One deferred call, from empty | Linked pair, from empty |
| --- | --- | --- |
| While paused, before seal | 2 then 12 | 3 then 123 |
| Sealed, at host prepare | 1 then 12 | 12 then 123 |
| In commit, at host publication | 1 then 12 | 12 then 123 |

Digits stand for call IDs. On the first path discard, serve sync,
then rebase. On the other paths finish the frozen ticket, then process
the new input. The dispatch marker checks the two later windows
independently, even when their visible words agree. The next ticket
must retain the complete prior acknowledgement set. An arrival alone
cannot establish that a previously captured cut was abandoned.

TLA tree/l1/concurrent-updates/QueueSearch.tla#Ticketed
TLA tree/l1/concurrent-updates/QueueSearch.tla#ServiceEnabled
TLA tree/l1/concurrent-updates/QueueSearch.tla#LedgerRefinement

<a id="b3"></a>
### B3: Publish only a result belonging to the current query

A deferred completion of search 1 can race the sync input in B2.
That input clears old results. Carry its ID from the last queue
publication into the search. Replace query `b` before its debounce
turn with `c`, a return to `a`, or the empty query. A second response
for request 1 arrives either before the new cohort or after the final
publication. Compare request IDs even when two searches have the same
text. Empty input submits no Action. A nonempty query previews its own
ID and starts two serial Actions. Failure of the first ends the cohort
and removes the preview. Success publishes the current ID after both
callbacks. A separate modeled form variant counts one reset on success.
The hook-only fixture expects none. [LLP 0408](0408-dom-forms.explainer.md)
checks the form operations separately.

The every-frame property can fail on a stale display repaired by a
later callback. Derive the exact history independently from the script
phase and policy. Require the urgent `b` frame, the replacement frame,
then for nonempty queries the preview and the settlement frame. Compare
the displayed ID, result, preview and query text in every slot. Bind
the current values to the last frame, including across silent turns.
Match the callback prefix at each turn. The pending view shows zero,
both successful callbacks return the final request ID, and the terminal
view shows that result. The failing path reports `error`. Require
the reply marker to remain absent until the chosen early or late turn
and the form reset to wait for successful settlement.
The drained check observes the final result, stop or
success of the cohort, stale reply position and reset count. The
library owns debounce, cancellation, cache and error policy, network
inputs and the correlation from request to result.

TLA tree/l1/concurrent-updates/QueueSearch.tla#EveryFrame
TLA tree/l1/concurrent-updates/QueueSearch.tla#AtDrain

<a id="b4"></a>
### B4: State the service assumptions separately from the drained result

The finite script has stable inputs after the last submission, one
available root, a single pause and no persistent blocker. A debounce
turn eventually fires. Each awaited response settles once and its
promise callbacks and microtasks run. Cancellation consumes the
superseded timer or ticket. The host eventually takes a continuously
enabled turn. These are three weak fairness assumptions on host,
clock and network actions. Under them this script drains and each
waiting class clears. Without service a dirty state may stutter
forever. The finite postcondition alone places no deadline on a
host, pending input or external promise.

TLA tree/l1/concurrent-updates/QueueSearch.tla#Serviced

## Boundary contract

`QueueSearch` initializes the hook pending, root work and concurrent
ledgers together. A dispatch projects onto the concurrent and
starvation ledgers. Receipt growth projects as publication at the same
cut and service of precisely the newly acknowledged IDs. Other steps
stutter on those ledgers. The enabledness check requires another step
at every nonterminal state. The action word and search frames join
the final ticket. Real host observation is restricted to the input
schedule, yielded render, host preparation and publication, callback
sequence, caught error and visible values. Host prepare is the first
observation after seal. The paired calls run in one transition.
Distinct physical lanes, internal root data, service times and the
form variant receive no runtime credit from this fixture.

## Sources

- [LLP 0041](0041-concurrent-updates.explainer.md) supplies staged transfer,
  entitlement to publish and durable queue history.
- [LLP 0060](0060-reconciler.explainer.md) supplies the paused, discarded
  and sealed root-work distinction.
- [LLP 0445](0445-transition-schedule.explainer.md) supplies the single
  pre-seal replay and the separate passive service experiment.
- [LLP 0021](0021-transitions.explainer.md) checks scope, continuation
  marking and the serial action observations. Complete equality words
  remain in [LLP 0334](0334-usedeferredvalue-objectis.explainer.md) and
  [LLP 0335](0335-useoptimistic-passthrough.explainer.md).

## Invariants

B1 checks complete words and rejects unfinished prefixes. B2 checks
the ticket and cut at every publication. B3 separates every-frame and
terminal safety. Only B4 asserts eventual service.

## Model

`ActionQueueCheck` explores two and three calls, optionally observing
a pending frame, including rejection at every callback. Each active
callback must admit both rejection and resolution with the next folded
value. At the first start the explorer can also record a pending view.
A resolution must enable the next start or the final publication.
Terminal words admit no further step. `QueueSearch`
uses one or two deferred submissions, three interruption points, four
query policies, two stale-response orders and two reset variants.
The replay fixes the hook-only variant, then requires a reachability
witness matching all observations at the terminal state.

## Rulings

[R-377](#r-377) covers public projections.
[R-378](#r-378) covers the QueueSearch timing and application fixtures.

## Verification and completion

Run `react-tla check --only ActionQueueCheck --only ActionQueueCheck.alt --only QueueSearch --only QueueSearch.alt`.
In a source checkout run `pnpm exec vitest run tree/l0/transitions/queue-search.test.mjs`.
An installed release consumer can run
`NODE_ENV=production node node_modules/@0no-co/react-tla/tree/l0/transitions/observe-action-queue.mjs release production`.
Use `development` in both places for that build.

## R-377

INTENDED within the public observation boundary. The two Action bounds reach 15 and 21 distinct
states. Three driver controls suppress resolution, third-call rejection
or the optional pending observation. Eight contract mutants cover
ordered starts, predecessor transfer,
terminal status, adjustment inclusion, acknowledgement, fold order
and reported result. A continued failed cohort is a CALLER-CONTRACT-BREACH
of the Action observation. The public interface offers projections
only. Its independently supplied class and Action observations do
not discharge a scheduling premise.

## R-378

INTENDED for the checked QueueSearch cuts. The one- and two-call bounds
reach 1,036 and 1,084 distinct states. Twenty-three mutants fail, including
a lost class, a canceled publication, a continued failed Action, an
incorrectly retained preview, a text-based stale reply and each missing service
assumption. The pin and React 19.3.1 in production and development
each witness all 48 hook words. Each complete replay rejects a
corruption of a queue frame, completion, stale display, extra display
or continued failed Action. Claiming that a transfer of sync work
always invalidates an earlier ticket would be a modelling error. The
sealed and in-commit controls publish the captured value first.
[R-369](0445-transition-schedule.explainer.md#r-369) remains specific
to the paused pre-seal case.
