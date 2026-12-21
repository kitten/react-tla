# External store environment and snapshot projection

**Type:** Explainer
**Status:** Active
**Systems:** Client external stores, library contracts

## Intent and status

A version counter returned by a hook and the text computed by a selector
are separate observations. Check both. The public contract covers the store events in [LLP 0019](0019-external-store.explainer.md)
and a standard environment for one registered reader. The caller still
supplies getter results and the meaning of each snapshot token. This
model does not extract a protocol from a library's source.

## Behaviour

<a id="b1"></a>
### B1: Follow one offered read through publication and subscription

Use string snapshot tokens for Object.is classes and string subscription
tokens for subscribe identities. Reserve `"none"` for no subscription,
`"throws"` for a failed comparison and `"unset"` for an empty slot.
The environment owns `observation`, `subscription`, `sampled`,
`installed`, `phase` and `retryNeeded`. Bind `Snapshots`, `Subscriptions`
and the one-argument `Project` operator.

- `Read(current, returned)` opens a yielding read registered for review.
  Offer `Review(current, retry)` with the fresh comparison. A changed
  or throwing result rejects the candidate. A fresh read must precede
  publication. Use `ReadSync(current, returned)` for a blocking attempt.
- `Publish(text)` records an observation of this reader's output.
  `Listen(desired, removed, added)` checks the actual replacement.
  Supply `"none"` twice on a retained subscription. `Refresh(current,
  requested)` saves the sampled token and checks for an intervening write.
- `Notify(current, requested)` compares the installed token against a
  delivered notification. An equal delivery cannot cancel an earlier
  request. After a request or rejection this serialized environment
  requires a blocking read to retry. `Detach(removed)` releases
  the listener and drops work for the removed reader.
- `Quiescent` means that no attempt or observed request is outstanding.
  A queued microtask has no effect on this predicate before delivery.
  Include the caller's pending callbacks in any drain test.

The environment serializes these observations. It does not infer which
candidates React registers. To supply zero or several registered samples,
use `ExternalStoreContract!Review` or `Reviewing` with `Offer` directly.
For retained readers that skip a validation step, use the individual
event predicates. [R-001](0019-external-store.explainer.md#r-001) still
limits claims about silent writes between readers.

TLA tree/l0/external-store/StorePublication.tla#SampleAndReview
TLA tree/l0/external-store/StorePublication.tla#RefreshAndDelivery
TLA tree/l0/external-store/StorePublication.tla#ListenerIdentity

<a id="b2"></a>
### B2: Compare a published text with the hook's own snapshot

For a fixed caller context, define one function from snapshot tokens to
expected text before checking the observations. The library obligation
`ExternalStoreContract!Projected(snapshot, text, project)` tests the
observed pair. Do not build this function by copying a row's observed
text. A changed parent prop or another source of text needs a separate
context or an explicit projection premise.

The environment offers only the publications the caller intends to
check. Here every publication is checked, including the first publication
before repair. The [recorder](0443-release-capture.guide.md) checks
the drained frame by default. A stale committed value can agree with its
own snapshot while delivery is pending. This rule alone cannot detect
a lost notification.

TLA tree/l0/external-store/StorePublication.tla#PublishedProjection

## Sources

- [LLP 0019 B1–B5](0019-external-store.explainer.md#b1).
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1789@bd1b10d8245d`.
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1922@bd1b10d8245d`.
- `Docs useSyncExternalStore#caveats`.

## Invariants

The checked predicates compare offered events against separate facts
about the input, installed token, retry flag, listener and host text.

## Model

The explorer supplies two snapshots, two subscription identities and
a throwing comparison. It offers both request decisions, all removal
and addition pairs, both possible read results and both host texts.
The environment checks each observation. The explorer independently
checks that accepted histories satisfy B1 and B2.

The mutation-host fixture runs a yielding first read interrupted by a
silent write, a layout write between publication and subscribe, and
a render-time write in a sibling that queues a microtask notification.
The last schedule keeps the previous text before delivery and requests
a fresh read after delivery. In these isolated schedules the request
or retry is witnessed by the following reader render. The fixture checks
each getter call, subscription edge and publication before replaying
these events in order. A successful replay must visit each cursor
position from zero through the last offer, including detach. No
scheduling deadline is inferred.

## Rulings

[R-365](#r-365) records the caller obligation and bounded evidence.

## Verification and completion

Run `react-tla check --only StorePublication`.
In a source checkout run `pnpm exec vitest run tree/l0/external-store/observe-publication.test.mjs`.
In an installed project run
`NODE_ENV=production node node_modules/@0no-co/react-tla/tree/l0/external-store/observe-publication.mjs release production`.
Use `development` in both places for the development build.

## R-365

INTENDED within the public observation boundary. A prior publish-only claim over two tokens said
nothing about real delivery, subscription changes or a separate selector
read. The environment checks those edges at 645 generated and 181
distinct states. Seven mutants accept an incorrect read, yield on retry, approve a rejected
candidate, lose a refresh, clear pending work, keep the wrong subscription
or trust unrelated text.

MODEL-CORRECTION in an initial pending-bit assignment. After a successful
refresh of v0, notification of v1 requested work but the bit stayed
false. Parenthesizing the disjunction makes the next-state equality
cover both alternatives. The queued-work mutant checks a subsequent
unchanged notification. A second modelling error allowed a forged getter
to replace both sides of the read comparison. Recording the offered
getter separately exposes the wrong-return mutant.

CALLER-CONTRACT-BREACH in a planted split reader. Both React builds commit
`server` when the selector reads that string, the fixture changes the
store and the hook then returns v1, whose declared text is `client`.
The environment rejects that real history. Each control also rejects
a forged missed request and stale publication. The pin and React 19.3.1
agree in development and production. This is a constructed fault and
provides no finding about any third-party implementation.
