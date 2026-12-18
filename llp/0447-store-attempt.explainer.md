# Store attempts, selector history and hydration ownership

**Type:** Explainer
**Status:** Active
**Systems:** Store bindings, selectors and DOM hydration

## Intent and status

**Scope update.** [Q114 and Q115](0458-joint-profiles.guide.md) promote
the six named histories at their checked bounds. Earlier internal scope
and audit exemptions below describe the original decisions. Only an exact
group binding with all its premises can discharge the composition notice.

Track a successful reader separately from the render attempt that
produced it. A selector can read before the hook, a new render can
abandon dependency tracking, and a local version can denote different
values across readers or remounts. Under [Q108](0003-sources-and-rulings.explainer.md#q108)
the public unit is an observation predicate. The two-reader application
and hydration schedules now have conditional joint profiles.

## Behaviour

<a id="b1"></a>
### B1: Check the registered sample of one identified attempt

Use `StoreAttemptEnvironment` from
`react-tla/environments/store-attempt.tla`. Supply a record with these
fields, keeping each column a single comparable TLA+ kind.

| Fields | Independent source |
| --- | --- |
| reader, lifetime, attempt | Reader name, positive mount number and increasing positive attempt ordinal |
| selector, props, context | Identity of the selection function and tokens for all other inputs |
| epoch, selected | Source revision at selection and observed label |
| subscription, getter | Identities of the functions passed to the hook |
| sampled, returned | Getter result at the read and value returned by the hook |

`Sample(row, select)` checks the label against
`select(epoch, selector, props, context)` and the hook value against
the getter. Use string versions as in [LLP 0444](0444-external-store-environment.explainer.md#b1).
Offer `Review(row, current, retry)` separately for each registered
sample. A changed or throwing comparison requires retry. The caller
records registration and supplies the current token. A write between
selection and the hook can leave a stale label even when review agrees.

TLA tree/l0/external-store/StoreAttempts.tla#RegisteredRead

<a id="b2"></a>
### B2: Check publication and track listeners through disposal

`Publication(row, previous, text, project)` takes previously committed
sample records in a sequence. For this text-only binding, both the
selected label and host text must equal the independently supplied
`project(row, returned)`. Use only the reader's fixed inputs and the
token in that projection. A reused version must keep its meaning
within the same reader, lifetime, selector, props, context, subscription
and getter. Supply all earlier rows and check each publication in turn.
A remount changes lifetime. Equal snapshots at two different readers
need not produce equal text.

`Listeners(committed, provisional, active)` compares sequences of
registration IDs. A provisional registration starts in render before
subscribe. A registration belongs to one group at a time and must be
observed exactly once. `Drain(pending, provisional, committed, active)`
also requires empty notification debt and no remaining provisional work.
A caller must obtain active IDs independently of the expected registrations.
Supply empty committed and active sequences after complete disposal.

TLA tree/l0/external-store/StoreAttempts.tla#AttemptPublication
TLA tree/l0/external-store/StoreAttempts.tla#RegistrationBalance

<a id="b3"></a>
### B3: Transfer a server reading and retire abandoned hydration work

The internal one-region fixture starts with a server render and a
distinct client store, each at version zero. The server text is
`one`. With equal initial text it retains the node. With initial client
text `three` it replaces the node and reports recovery. With a transferred
server reading and live value `three`, it retains the node and first
publishes `one`, then `three`. The fixture supplies one request-local
serialized value and an isolated client store. A matching version alone
cannot establish markup equality.

Each client attempt begins a distinct provisional registration. On
subscribe, the fixture claims its own ID and disposes older provisional
IDs. A subsequent notification must reach the committed owner. Unmount
releases that owner's registration. A separate faulty adapter retains
the abandoned ID through removal. The fixture limits this policy to
dependency tracking owned by the library.

TLA tree/l0/external-store/HydrationOwnership.tla#MarkupAgreement
TLA tree/l0/external-store/HydrationOwnership.tla#OwnedListener

## Sources

- [LLP 0019](0019-external-store.explainer.md#r-367) and
  [LLP 0043](0043-external-stores.explainer.md). R-001 still governs
  silent writes between readers. Synchronous notifications and the one
  queued microtask in the application fixture do not cover arbitrary
  delivery schedules.
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1720@bd1b10d8245d`.
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1782@bd1b10d8245d`.
- [LLP 0443](0443-release-capture.guide.md#b1) checks the StrictMode
  reconnect separately. [LLP 0444](0444-external-store-environment.explainer.md#b1)
  exercises the interrupted review and layout gap with actual getters.

## Invariants

Check the selected and returned values independently. No discarded
registration may enter a drain. An accepted publication must retain
its owning reader, version and projection.

## Model

`StoreAttempts` checks nine paths per reader, including replacement,
a changed comparison, a split selector, write-back, a missed write
before listen, a deferred notification and disposal. The attempt ID
also serves as the local tracking ID in this explorer. The runtime
adapter instead uses stable subscriptions per mounted reader.

`tree/l5/library-contracts/selector-attempts.mjs` exports the fixture's
`inputs({first, latest})`, `captureSelectorWord(source, mode, schedule)`
and `validateSelectorWord(schedule, observation)`. Choose first 1 or 2
and latest 0 or 3. The two readers observe separate bits of one source.
Compare equal selections by bit, memoize by bit and inputs and notify
after the last write in a batch. A prefetched result can be reused.
Only the current request may deliver its result. In the queued step a
render-time write schedules one microtask, then the driver services it.
The independent application oracle checks all inputs, including quiet
steps, reader debt, commit IDs, callback identities, cache reuse,
conditional removal and final unmount. The TLA+ replay checks the
committed sample history and the listener and delivery projections.
These choices belong to this application. Other libraries must supply
their own equality, cancellation, batching and service premises.

## Rulings

[R-373](#r-373) covers the store observations. [R-374](#r-374)
distinguishes the listener control from the library-specific observation.

## Verification and completion

Run `pnpm check --only StoreAttempts --only StoreAttempts.alt --only HydrationOwnership --only HydrationOwnership.alt`
and `pnpm exec vitest run tree/l0/external-store/attempts.test.mjs`.
From an installed project run both probes, substituting development
in both positions for the development controls.

```sh
NODE_ENV=production pnpm exec node node_modules/react-tla/tree/l0/external-store/attempts.mjs release production
NODE_ENV=production pnpm exec node node_modules/react-tla/tree/l0/external-store/hydration-ownership.mjs release production
```

## R-373

INTENDED. The two-reader and single-reader bounds reach 130 and 65
distinct states and catch nine mutants. Two runtime schedules have
18 steps each and 13 and 15 committed reads. Both modes on the pin
and React 19.3.1 reject eleven altered observations per schedule.
The application checks for stale requests and missing delivery are
stronger than a check of the last read alone.

In a separate check the [R-371](0446-store-boundary.explainer.md#r-371)
selector loaded with the supplied React peer returned version 0 and
text `one`, then 1 and `two`. A batch setting `three` then `four`
gave 2 and `four`. Each pair appeared on a frame and its drain. The
observable had zero listeners after teardown. The six rows agreed in
both modes on both builds. This observation concerns this input word
and supplies no coverage for other binding components.

MODEL-ERROR in the initial driver. Setting sync priority alone left
the sibling write unobserved when the harness checked the queue. Flush
the render before checking the queued flag, then service the microtask.
The queued step now records both the parent and notification commits.

## R-374

CONTRACT-VIOLATION of the fixture's disposal premise in the planted
adapter. Its recovered client has two registrations and retains one
after unmount. The control has one then zero. Both render the later
update. The one-region model reaches 22 and 15 distinct states and
rejects six mutants, including falsely retaining a node on counter equality.
Both builds in both modes reject the runtime leak and altered reuse,
refresh and unmount observations.

UNDOCUMENTED for the [R-371](0446-store-boundary.explainer.md#r-371)
Legend-State binding in the shared DOM process. Independent server and
client stores both returned zero. Equal text retained the node and
left one client listener then zero on unmount. Different text produced
one mismatch, replaced the node and left two client listeners then
one on unmount. Both accepted a later write. The server observable had
one listener in both cases. These counts agreed on the pin and React
19.3.1 in production and development. The count alone does not identify
the remaining callback or establish retention duration, the behavior of
a separate server process or an upstream defect.
