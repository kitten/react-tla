# External store

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, Fizz Node, DOM hydration, useSyncExternalStore
**Date:** 2026-12-03

## Intent and status

Model a client reader of an external store, its subscription, and its local
decision to reject a stale checked read. B6 separately checks Fizz Node
and initial DOM hydration. The general work loop, Activity reconnects,
render-time errors outside B6 and impure getters remain outside this leaf.

## Behaviour

<a id="b1"></a>
### B1: A read returns the current snapshot

A successful render reads the supplied getter and returns that result.
Model tokens identify Object.is classes, not serialized object contents.

TLA tree/l0/external-store/ExternalStore.tla#SnapshotRead
TLA public/contracts/ExternalStoreContract.tla#PublicRead

<a id="b2"></a>
### B2: Subscribe after publication and clean up on replacement or removal

Keep the current listener when the subscribe function is unchanged.
On replacement, clean up before installing the new listener. Removing
the reader cleans up its last subscription. Changing only the getter does
not replace the listener.

TLA tree/l0/external-store/ExternalStore.tla#SubscriptionLifecycle
TLA public/contracts/ExternalStoreContract.tla#PublicListen

<a id="b3"></a>
### B3: Request synchronous-priority work when a listener detects change

Compare the installed getter's result to the last saved snapshot. If it
differs or throws, request synchronous-priority work. An equal result
does not request work. A request does not promise immediate publication.

TLA tree/l0/external-store/ExternalStore.tla#NotificationRequests
TLA public/contracts/ExternalStoreContract.tla#PublicNotify

<a id="b4"></a>
### B4: Catch writes missed before the listener is ready

After publication of a new or changed read, save the getter and snapshot
and check again using B3's comparison. This catches a write even if the
listener was not installed yet or was using older comparison inputs.

TLA tree/l0/external-store/ExternalStore.tla#RefreshRequests
TLA public/contracts/ExternalStoreContract.tla#PublicRefresh

<a id="b5"></a>
### B5: Reject stale reads offered for review

Yielding work registers reads on mount or when the snapshot, getter, or
subscribe function changes. Review compares the registered snapshots with
fresh reads. One mismatch or failed comparison rejects the attempt. The
work loop retries without yielding before publication. An empty review
succeeds. Existing readers with unchanged results and inputs do not
register new checks.

TLA tree/l0/external-store/ExternalStore.tla#RegistrationMatches
TLA tree/l0/external-store/ExternalStore.tla#ReviewRejectsStale
TLA tree/l0/external-store/ExternalStore.tla#RejectedCandidateNotPublished
TLA public/contracts/ExternalStoreContract.tla#PublicReview

<a id="b6"></a>
### B6: Read the server snapshot before switching to the live store

Fizz Node uses only the supplied server getter. It installs no listener.
A missing getter fails the shell. A throwing getter propagates the same
exception. To check hydration after either failure the fixture uses an
independent control span containing `one`. The failed render produced no
HTML. Successful cases hydrate the original Fizz output.

| Case | Fizz | Hydration getter | Live getter | Commits before notification | Original span |
| --- | --- | --- | --- | --- | --- |
| Equal | one | one | one | one | retained |
| Changed | one | one | three | one, three | retained |
| Missing | missing getter | absent | three | three | replaced |
| Throw | exception | throws | three | three | replaced |
| Mismatch | one | two | three | three | replaced |
| Separate stores, transferred snapshot | one | one | three | one, three | retained |
| Separate stores, split version and text | one | three | three | three | replaced |

The last two cases use independent origin and client stores, both at
version zero. In the first, hydration reads a serialized copy of the
server snapshot. The live client getter returns a different stable
object. In the second, both hooks return the integer zero but the
component selects text from the local store before invoking the hook.
The table records the rendered text, including the hydration render
that React discards. `Hydrated(shell, firstRead, live, retained, commits)`
takes the projected texts for successful getters, the observed reuse
bit and the sequence of host commits before notification.

Hydration reads a successful server getter twice in development and
once in production. Throwing stops after the first call. Missing and
throwing getters cause recoverable hydration errors with the corresponding
cause. A text mismatch reports a recoverable mismatch. Each recovery
commits the live value. In all seven cases one listener receives a later
write to `four`, the host publishes `four` and unmount cleans up once.

TLA tree/l0/external-store/ServerSnapshot.tla#ServerRead
TLA tree/l0/external-store/ServerSnapshot.tla#HydrationRead
TLA tree/l0/external-store/ServerSnapshot.tla#LiveSubscription

## Sources

- COMMENTED B6, `Source packages/react-server/src/ReactFizzHooks.js:627@bd1b10d8245d`.
- COMMENTED B6, `Source packages/react-reconciler/src/ReactFiberHooks.js:1720@bd1b10d8245d`.
- COMMENTED B6, `Source packages/react-reconciler/src/ReactFiberHooks.js:1922@bd1b10d8245d`.

- `Docs useSyncExternalStore#caveats`.
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1636@f732f2ad70f3` and
  `Source packages/react-reconciler/src/ReactFiberHooks.js:1823@f732f2ad70f3`.
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1175@f732f2ad70f3` and
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1664@f732f2ad70f3`.

## Invariants

The L1 cross-reader agreement claim is qualified to notifying stores. The leaf supplies
the read, request and review decisions needed at that boundary. The
two-reader replay checks publication on one notifying interleaving and
separately records the silent outcome.

INV-SNAPSHOT Fizz selects the server getter, hydration preserves matching host output and the live subscription follows commit. TLA tree/l0/external-store/ServerSnapshot.tla#ServerRead TLA tree/l0/external-store/ServerSnapshot.tla#HydrationRead TLA tree/l0/external-store/ServerSnapshot.tla#LiveSubscription

## Model

`ServerSnapshot` fixes one reader outside Suspense. Its four steps are
shell completion, settled hydration, notification and removal.
`serverReads` counts Fizz calls at the first step and client calls to
the server getter thereafter. The commit sequence is the host text
observed in layout effects. The model tracks span identity and
subscription lifetime. [R-367](#r-367) adds the public hydration predicate.
[LLP 0444](0444-external-store-environment.explainer.md) checks read,
review, notification and projection for client publication.

The leaf tracks one candidate, subscription, and last saved comparison
per reader. The caller supplies each store read, allowing the value to
change between actions. Separate instances can model separate readers.
The leaf does not model the order of a multi-reader walk.

A library can instantiate the hand-written contract and use `Reads`,
`Replace`, `Request` and `Review` directly or project events to `Offer`.
These constrain results, not when callers choose to act. Use string
tokens for snapshot and subscription identities. Reserve `"throws"` for
a failed comparison read, `"unset"` for an uninitialized concrete read,
and `"none"` for no subscription. `Snapshots` and `Subscriptions` are
checker constants with two or three tokens in the `.cfg` files. The
standalone checker enumerates up to two samples per review. The imported
`Review` and `Offer` relations accept any caller-supplied review set.

`Reads` describes a successful read. Supply `"throws"` only as a
comparison result for notification, refresh, or review. The caller
supplies the samples actually registered and accounts for subscription
ordering and retry consumption. A set can collapse identical comparisons
because rejection depends only on whether any comparison fails.

For L1, the work loop must supply the actual offered samples, heed a
retry before publication, and account for synchronous work requested
by notified readers. Successful subset review alone says nothing about
an unsampled reader. Agreement requires notification and the scheduling
boundary, not an assumption that all reads were checked.

## Rulings

[R-001](0019-external-store.explainer.md#r-001) stays UNDOCUMENTED under [Q6](0003-sources-and-rulings.explainer.md#q6) and qualifies INV-TEAR.
`silent-between-readers-r001` publishes `[0,1]` after a silent write.
The unchanged first read was not offered for review. The notifying
counterpart publishes only `[1,1]` after the write. A separate silent
first-mount replay retries because its first read was offered. Neither
silent case changes the ruling.

## Verification and completion

Run `pnpm check --only ServerSnapshot --only ServerSnapshot.alt`
and `pnpm exec vitest run tree/l0/external-store/server-snapshot.test.mjs`.
The latter checks 28 traces, each from initial state to removal.
The controls drop the server commit or claim false host reuse.
From an installed package run
`NODE_ENV=production pnpm exec node node_modules/react-tla/tree/l0/external-store/server-snapshot.mjs release production`.
Use `development` in both places for development.

The [model mutants](../tree/l0/external-store/external-store.mutants.mjs)
target each checked property. A planted reconciler build skips review,
and the first-mount replay rejects its mixed publication. All five
fixtures run on `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and the 19.3.1
release stack in development and production on both host types. The pin
records review entry, compared samples, listener and refresh inputs, and sync
requests. Release evidence uses only reader, subscription and host
observations.

<!-- Ruling records -->

## R-001

Q6: UNDOCUMENTED React behaviour. A silent
mid-render external store write caused a torn commit on the published spike
build. The [silent replay](../conformance/external-store-r001/trace-uses-silent.ndjson) and
[notifying replay](../conformance/external-store-r001/trace-uses.ndjson) show the difference.
[LLP 0003](0003-sources-and-rulings.explainer.md#rulings) records
the qualification to INV-TEAR. [LLP 0019](0019-external-store.explainer.md#rulings)
records the pinned and release silent-store replay; this does not change
the ruling.

Documentation gap. The [Transition caveat](../conformance/docs-index.md) describes an extra read on every Transition update. The pin schedules consistency checks on non-blocking lanes when the snapshot or hook functions change.

## R-185

Coverage ruling under Q56 for the server snapshot facet of R-123 and
R-154. The primary covers five cases in two modes for 50 generated
and 50 distinct states. The alternate keeps changed and missing for
20 generated and 20 distinct states. Six mutants select the live
getter in Fizz, accept a missing getter, skip the first commit, retain
mismatched markup, omit subscription or omit cleanup. All were rejected.

The pin and React 19.3.1 agree in both modes. Missing and throwing getters
fail Fizz and trigger client recovery on the control markup. A different
hydration value causes text mismatch recovery. These are expected error
paths. A changed live snapshot with matching server markup instead
retains the span and publishes the server value before the live value.
The bound covers one Fizz Node shell and one DOM hydration root.

## R-367

INTENDED hydration recovery and a CONTRACT-VIOLATION in the split
reader's projection. Two independent stores can have the same version
without the same value. In the split case version zero maps to both
`one` and `three`. The server and initial client text disagree. Both
builds report a recoverable mismatch, replace the span and publish
`three`. With the transferred snapshot both preserve the span and
publish `one` then `three`. Each accepts a later write and unsubscribes
once. This fixture tests the projection independently of any library.

A separate run using the Legend-State bundle identified in
[R-371](0446-store-boundary.explainer.md#r-371) created distinct server
and client observables. The server rendered `one`. The store hook
returned version zero on both sides. Initial client value `one`
preserved the server span with no recovery. Initial client value
`three` produced one recoverable mismatch, a fresh span and text
`three`. Both modes of both builds agreed. Supplying different initial
text violates the hydration premise even when counters match.

Q108 extends R-185 to seven cases per mode and 70 generated and
distinct states. The alternate remains at 20. Two additional mutants
trust an equal counter and skip the transferred snapshot respectively.
The pin and React 19.3.1 agree in development and production.

The first isolated consumer run failed to resolve `react-dom/package.json`
because only the workspace harness declared the DOM fixtures' dependencies.
This was a packaging MODEL-ERROR. The root package now supplies the same
React DOM and jsdom versions. The packed test runs the release hydration
fixture before adding any caller dependencies for Flight.
