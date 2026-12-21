# External store

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, Fizz Node, DOM hydration, useSyncExternalStore

> **First publication can be stale.** Two `useSyncExternalStore` readers
> can agree on an old snapshot when a synchronous store write occurs
> during DOM insertion. To require first-publication freshness, prevent
> writes through publication. A later commit repaired both readers in
> [the observed case](0464-composition-resource.explainer.md#r-408). Subscription alone supplies no write fence.

## Intent and status

Model a client reader of an external store, its subscription, and its local
decision to reject a stale checked read. B6 separately checks Fizz Node
and initial DOM hydration. The general work loop, Activity reconnects,
render-time errors outside B6 and impure getters remain outside this leaf.

## Subscription handoff

Treat installation time as a caller premise. Give each reader a stable
getter and subscribe function. The store owns the current value and
calls each live listener after mutation. The reader samples during render,
publishes, installs its listener and refreshes the saved sample. Clean up
the exact previous listener before replacement and remove it on unmount.
The [selector caller](0329-library-selector-store.explainer.md) begins
with both subscriptions installed. It cannot justify that initialization.

Run the [DOM fixture](../examples/store-registration.mjs) in an installation.

```sh
NODE_ENV=production node node_modules/@0no-co/react-tla/examples/store-registration.mjs release
```

It records both getters, listener ownership, writes, layout text and live
value, then unmounts after a host turn. One synchronous mount in jsdom
samples 0 twice across two slots. Connecting a custom element triggers
one edit. The pin and 19.3.1 in both modes give these orders.

| Schedule | Mutation and listeners | First layout | Later layout |
| --- | --- | --- | --- |
| Cooperative | Defer the write itself to a microtask after layout and installation. Both listeners receive it. | 00 at live 0 | 11 at live 1 |
| Unfenced | Write during insertion before layout with zero listeners. Both post-install refreshes read 1. | 00 at live 1 | 11 at live 1 |
| Passive only | Same missed write, subscribe without refresh. | 00 at live 1 | None before removal |

To require a fresh initial quote, prevent mutations between the final
sample and publication. Merely delaying notifications leaves the mutation
visible. Later repair depends on refresh or notification and service of
the requested work. Neither this finite schedule nor the
[already-subscribed edit](0464-composition-resource.explainer.md#r-408)
provides a general deadline. The [StrictMode reconnect](0443-release-capture.guide.md#b1)
has a separate [window and corruption controls](0454-packed-verification.guide.md#r-386).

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

#### Store registration during a client render

The registration fixture ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/store-registration/capture.mjs`)
uses two mounting readers, one concurrent mutation root, stable getter
and subscribe identities per slot, and at most one silent write from
`v0` to `v1`. It runs in development and production on React pin
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` (runtime 19.3.0) and the
19.3.1 release. The pin records calls to `pushStoreConsistencyCheck`,
the before/current comparison, and the saved snapshot checked during
passive work. The release records getter calls, render results, host
publications and listener edges through the public hook and mutation
host. The scheduler mock yields after the left reader.

| Schedule | Read and listener evidence | Host publications before removal |
| --- | --- | --- |
| Stable Transition | Both readers capture `v0`. Both checks match. Listeners install after publication. | `[v0,v0]` |
| Write at the yield | Zero listeners at the write. The first attempt reads `[v0,v1]`. Review sees `v0` against `v1`, and the retry reads both slots again. | `[v1,v1]` |
| Blocking mount, write in layout | No render-time check on the pin. Zero listeners at the write. Each subscription is followed by a getter read of `v1` against the saved `v0`. | `[v0,v0]`, `[v1,v1]` |
| Transition with a pending resource | Both speculative readers capture `v0`, with zero subscriptions while waiting. The previous view stays visible. A write while waiting precedes fulfillment and new captures of `v1`. | previous, `[v1,v1]` |
| Transition with an already-ready resource | A write between the two reads makes a mixed candidate. Review rejects it before the resource result and reader pair publish. | previous, `[v1,v1]` |

The trace test ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/store-registration/registration.test.mjs`)
replays the first two schedules through `StoreCut`'s Read, Review,
Seal and Publish actions. Each slot has a registered sample and the
publication carries the observed host pair. `StoreCut` combines the
blocking retry into Seal. For the ready-resource write, the test replays
the left read, write, observed ready result (Settle), right read, Retry,
both new reads and Commit in `CompositionResource`. The retry observes
the same fulfilled value. The host records its payload independently
of the component result. A planted old payload with both correct reader
values violates the commit correspondence and is rejected at Commit.
For the pending resource, writes and readiness
advance while the previous view remains visible. The projection offers
only the new reads after fulfillment to the completion join. The raw
trace separately checks the speculative captures and absent listeners.
The model's `listening` input enables its notification action. This
silent-write projection takes no Notify action and supplies no evidence
for modeling physical subscription ownership with that input. A
single-slot projection of the layout write also replays B4 in
`ExternalStoreEnvironment`.

These schedules are INTENDED under B2, B4 and B5. The source selects
render-time checks by render lanes and executes the comparison as part
of completing concurrent work. The passive store instance effect
saves the rendered inputs and checks for a missed update. This
evidence concerns mounting readers on these schedules. R-001 continues
to qualify silent writes with an unchanged, unsampled reader.

The planted pin variant runs the comparison and ignores its failed
result. It publishes `[v0,v1]` before the passive repair publishes
`[v1,v1]`. Both composition traces reject the first publication
after accepting the preceding model actions. This is an induced
CALLER-CONTRACT-BREACH. Replacing the hook with a passive subscription
that skips the refresh leaves the layout-gap fixture at `[v0,v0]`.
That caller violates B4 if used as a substitute for the hook. Both
controls exercise live renderers. The projection ends at publication
for the composition joins. The layout-gap witness exercises B4 on a
separate blocking render. This evidence leaves the final write fence
in the composition models in place.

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
- B5 pinned source locations for the fixture are `ReactFiberHooks.js`
  (lines 1767, 1896, 1922 and 1945) and `ReactFiberWorkLoop.js`
  (lines 1198 and 1703) under `packages/react-reconciler/src`.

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

[R-001](0019-external-store.explainer.md#r-001) stays UNDOCUMENTED under store notification premise and qualifies INV-TEAR.
`silent-between-readers-r001` publishes `[0,1]` after a silent write.
The unchanged first read was not offered for review. The notifying
counterpart publishes only `[1,1]` after the write. A separate silent
first-mount replay retries because its first read was offered. Neither
silent case changes the ruling.

## Verification and completion

In a source checkout run both tests.

- B5 — `pnpm exec vitest run conformance/observations/store-registration/registration.test.mjs`
- B6 — `pnpm exec vitest run tree/l0/external-store/server-snapshot.test.mjs`

For B6, also run `react-tla check --only ServerSnapshot --only ServerSnapshot.alt`.
The server snapshot test checks 28 traces, each from initial state to removal.
The controls drop the server commit or claim false host reuse.
From an installed package run
`NODE_ENV=production node node_modules/@0no-co/react-tla/tree/l0/external-store/server-snapshot.mjs release production`.
Use `development` in both places for development.

The [model mutants](../tree/l0/external-store/external-store.mutants.mjs)
target each checked property. A planted reconciler build skips review,
and the first-mount replay rejects its mixed publication. All five
fixtures run on `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and the 19.3.1
release stack in development and production on both host types. The pin
records review entry, compared samples, listener and refresh inputs, and sync
requests. Release evidence uses only reader, subscription and host
observations. The kit checks the input labels in order. A bump or
silent write increments the version, unchanged notification preserves
it, and a layout gap writes before subscription. A notifying write
delivers to the installed listeners in order before the next reader
or publication. A pinned review and its comparisons follow the second
candidate read and precede the retry or the admitted publication. Both readers install
their listeners after the first publication. The replacement and unmount
publications each precede cleanup of both old listeners, with replacement
installing the new pair after both cleanups. A slice stops at reader
zero. A flush can restart a discarded attempt. A nonempty publication
must carry the ordered pair from its readers. Event payloads cannot
replace the operation, step label or sequence number.

For raw B5 registration traces in the checkout run
`NODE_ENV=production pnpm exec node conformance/observations/store-registration/capture.mjs main production`.
Use `release` for the black-box build or append `ignore-review` for the
planted pin variant.

<!-- Ruling records -->

## R-001

UNDOCUMENTED React behaviour. A silent
mid-render external store write caused a torn commit on the published spike
build. The silent replay ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/external-store-r001/trace-uses-silent.ndjson`) and
notifying replay ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/external-store-r001/trace-uses.ndjson`) show the difference.
[LLP 0486](0486-ruling-catalogue.explainer.md#rulings) records
the qualification to INV-TEAR. [LLP 0019](0019-external-store.explainer.md#rulings)
records the pinned and release silent-store replay; this does not change
the ruling.

Documentation gap. The [Transition caveat](../conformance/docs-index.md) describes an extra read on every Transition update. The pin schedules consistency checks on non-blocking lanes when the snapshot or hook functions change.

## R-185

The coverage audit for R-123 and R-154 includes the server snapshot.
The primary covers five cases in two modes for 50 generated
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

INTENDED hydration recovery and a CALLER-CONTRACT-BREACH in the split
reader's projection. Two independent stores can have the same version
without the same value. In the split case version zero maps to both
`one` and `three`. The server and initial client text disagree. Both
builds report a recoverable mismatch, replace the span and publish
`three`. With the transferred snapshot both preserve the span and
publish `one` then `three`. Each accepts a later write and unsubscribes
once. This fixture tests the projection independently of any library.

Consumer observation extends R-185 to seven cases per mode and 70 generated and
distinct states. The alternate remains at 20. Two additional mutants
trust an equal counter and skip the transferred snapshot respectively.
The pin and React 19.3.1 agree in development and production.

The first isolated consumer run failed to resolve `react-dom/package.json`
because only the workspace harness declared the DOM fixtures' dependencies.
The packaging needed correction. The root package now supplies the same
React DOM and jsdom versions. The packed test runs the release hydration
fixture before adding any caller dependencies for Flight.
