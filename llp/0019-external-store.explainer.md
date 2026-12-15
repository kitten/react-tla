# External store

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, useSyncExternalStore
**Date:** 2026-12-03

## Intent and status

Model a client reader of an external store, its subscription, and its local
decision to reject a stale checked read. The work loop, hydration, Activity
reconnects, render-time error handling, and impure getters are outside this leaf.

## Behaviour

<a id="b1"></a>
### B1: A read returns the current snapshot

A successful render reads the supplied getter and returns that result.
Model tokens identify Object.is classes, not serialized object contents.

TLA tree/l0/external-store/ExternalStore.tla#SnapshotRead
TLA tree/l0/external-store/ExternalStoreContract.tla#PublicRead

<a id="b2"></a>
### B2: Subscribe after publication and clean up on replacement or removal

Keep the current listener when the subscribe function is unchanged.
On replacement, clean up before installing the new listener. Removing
the reader cleans up its last subscription. Changing only the getter does
not replace the listener.

TLA tree/l0/external-store/ExternalStore.tla#SubscriptionLifecycle
TLA tree/l0/external-store/ExternalStoreContract.tla#PublicListen

<a id="b3"></a>
### B3: Request synchronous-priority work when a listener detects change

Compare the installed getter's result to the last saved snapshot. If it
differs or throws, request synchronous-priority work. An equal result
does not request work. A request does not promise immediate publication.

TLA tree/l0/external-store/ExternalStore.tla#NotificationRequests
TLA tree/l0/external-store/ExternalStoreContract.tla#PublicNotify

<a id="b4"></a>
### B4: Catch writes missed before the listener is ready

After publication of a new or changed read, save the getter and snapshot
and check again using B3's comparison. This catches a write even if the
listener was not installed yet or was using older comparison inputs.

TLA tree/l0/external-store/ExternalStore.tla#RefreshRequests
TLA tree/l0/external-store/ExternalStoreContract.tla#PublicRefresh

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
TLA tree/l0/external-store/ExternalStoreContract.tla#PublicReview

## Sources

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

## Model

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

Phil Pluckthun, 2026-12-01, Q6: UNDOCUMENTED React behaviour. A silent
mid-render external store write caused a torn commit on the published spike
build. The [silent replay](../conformance/external-store-r001/trace-uses-silent.ndjson) and
[notifying replay](../conformance/external-store-r001/trace-uses.ndjson) show the difference.
[LLP 0003](0003-sources-and-rulings.explainer.md#rulings) records
the qualification to INV-TEAR. [LLP 0019](0019-external-store.explainer.md#rulings)
records the pinned and release silent-store replay; this does not change
the ruling.

Documentation gap. The [Transition caveat](../conformance/docs-index.md) describes an extra read on every Transition update. The pin schedules consistency checks on non-blocking lanes when the snapshot or hook functions change.
