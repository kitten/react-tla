# Capture store commits and test hook schedules

**Type:** Guide
**Status:** Active
**Systems:** Consumer recording, mutation host, external stores and StrictMode

## Intent and status

A model of a later read cannot discover a skipped hook or a promise gate
that never resumes. Exercise the binding itself on the React instance
supplied by the recorder. Use the resulting trace alongside a checked
consumer model. [Release capture](0484-adapters-and-replay.guide.md#capture-release-commits)
covers the general word replay and the difference between evidence from
a recording and evidence from a model.

## Capture snapshots and text

<a id="b1"></a>

In an installed project run the following example. The library returns a
version from the hook and reads the label separately. The caller supplies
the meaning of each version independently of the observed text.

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { captureReleaseTrace, replayStoreTrace } from '@0no-co/react-tla'
const labels = ['first', 'second']
let version = 0
const active = new Set()
function subscribe(notify) {
  active.add(notify)
  return () => active.delete(notify)
}
const capture = captureReleaseTrace({
  mode: 'development', strict: true,
  onReplayGap() {
    assert.equal(active.size, 0)
    version = 1
  },
  component(R) {
    const label = labels[version]
    R.useSyncExternalStore(subscribe, () => version)
    return R.createElement('label', null, label)
  },
})
assert.equal(active.size, 0)
const result = replayStoreTrace({ ...capture, project: n => labels[n], reactTlaRevision: process.env.REACT_TLA_REVISION })
assert.ok(result.accepted && result.rejectedTampered, result.reason)
console.log(capture.rows, result.traceOrigin)
JS
```

Each `frame` and `drained` row has `text`, the visible host text in tree
order. Hidden subtrees contribute no text. The hook wrapper records
`snapshots` through insertion effects so speculative renders cannot
overwrite the committed read. With exactly one reader, `snapshot` is
its returned value. With zero or several readers this field is the empty
string and the array gives the actual observations. No ordering of
multiple readers by tree position is promised. A caller's optional
`read(children)` can add fields. The recorder owns `kind`, `snapshot`,
`snapshots`, `text`, `gap` and `gapTrace`.

`replayStoreTrace` checks one reader per row using
`ExternalStoreContract!Projected` with the same function at every drain.
The default projection is `String`. A custom `project(token)` must return
a string. It is evaluated once per distinct token. Mapping the current
store or the captured text back to that token would assume the result.
For new captures the [versioned codec](0457-trace-capture.guide.md#b2)
records object identity, null, NaN and signed zero. Use
`snapshotToken(value)` for a custom projection or a legacy domain of
strings, booleans or safe integers. Preserve Object.is classes,
including distinct tokens for +0 and -0.
The caller owns this mapping as in [LLP 0019](0019-external-store.explainer.md).
The replay requires a final drain and checks a corrupted terminal text
as well as the supplied word. An intermediate mismatch can be repaired
before a drain. A caller requiring agreement after every publication
can use a stronger `replayWordTrace` model.

For the optional development StrictMode gap, supply one stable subscriber
and a synchronous `onReplayGap` that writes the store. The recorder
runs it after unsubscribing and before the second setup. It samples
`gap` when the second subscription returns, so the snapshot can
advance either at the write or on reconnect. It records render,
publication, setup, cleanup and
second setup observations in `gapTrace` on the first frame. The replay
checks the mount with `StrictModeContract!Window` and `Allows`, then
requires the next frame to carry the written token via `Follows`.
The first frame must carry both the sample and the setup log. Removing
both from an unauthenticated copy leaves no way to tell whether the caller
requested a window. Keep the original rows and verify the expected window.
The recorder itself unmounts after the final row. Check listener removal
after capture returns. [LLP 0024](0024-strict-mode.explainer.md#b6)
covers additional schedules.

## Capture async outcomes and transitions

<a id="b2"></a>

`captureReleaseTraceAsync` flushes once to observe the opening render,
advances the mock clock past fallback throttling, runs and awaits
`steps`, allows a turn for promise callbacks and drains the host.
The caller controls the external promises. The release host can call
`use` inside a child of `R.Suspense`. Wrap it in `R.ErrorBoundary` with
`fallback` (an element or function of the error) and `onError(error)`.
A caught error can publish that fallback. Uncaught errors still fail
capture. To replay the six [release outcomes](../kit/capture-outcomes.mjs),
save this as `replay.mjs` in the consumer project and run `node replay.mjs`.

```js
import { captureOutcomes } from './node_modules/@0no-co/react-tla/kit/capture-outcomes.mjs'
import { replaySuspenseOutcomes } from '@0no-co/react-tla'
const rows = await captureOutcomes('release', 'production')
console.log(await replaySuspenseOutcomes(rows))
```

Expect `pass: true` and `checked: 6` for five fulfillments and one rejection.
JSON text preserves the difference between the ready payloads 0, false,
the empty string and null, all of which can otherwise produce ambiguous
host output.

An unresolved gate normally exhausts the drain bound. Set
`allowPending: true` on the async capture to observe a stalled screen
after a publication when all remaining lanes are suspended and the mock
scheduler has no runnable work. Its last row is `pending`. It carries
no drain credit. With independent evidence that the source has settled,
supply the expected outcome, observed view, payload and boundary signal
to `replaySuspenseOutcomes`. A still-pending source by itself provides
no evidence of a broken gate.

The supplied React instance also exposes context, refs, memoization,
layout and passive effects, `useOptimistic`, `useDeferredValue` and
`useTransition`. In the transition fixture the host reads the pending
bit, old deferred value and optimistic draft in one frame, then reads
the committed value after the transition. The mutation host observes
commits and mock work. It makes no browser paint or wall-clock claim.

## Exercise hook schedules

<a id="b3"></a>

Use `checkHookOrder({ component: (R, input) => render(R, input), before, after })`
to run two renders of one retained component on the development host.
The result separates `diagnostics`, `exceptions`, `attempts` and `commits`.
Compare `hooks` on completed attempts of the same lifetime. Pass
`remount: true` to change the key as a control. Inspect `pass` and `changed`
alongside [the development schedules](0450-evidence.guide.md#r-381).
Unrelated messages are returned separately in `warnings`. A changed
list of direct hook calls, a hook-order diagnostic or a thrown error
fails the schedule. React's `use` can be called conditionally and does
not enter that list. Nested component diagnostics count even when the
outer function has no hooks. The fixture temporarily captures
`console.error` and restores it after the synchronous check.

Use the supplied React object for every binding in the run. For example,
build a factory accepting React once, and initialize its exported hooks
once inside the capture. A separate React loaded by a library's static
import may have a different dispatcher. The recorder does not translate
source code into a model.

For a bounded async schedule use `captureReleaseTraceAsync` and await
each labeled promise or microtask in the steps callback. Bound host
rounds with `maxRounds`. Avoid waiting on a promise the fixture never
resolves. The optional `observe` callback distinguishes inputs, commits,
drains, setup, cleanup, caught, recoverable and uncaught errors, teardown
and closure. With an observer a recoverable retry keeps the
recovered frame and drain. Without one the existing strict default
still surfaces the error. An uncaught render error fails either way.
Remove the child and drain to check explicit disposal.
Check listener counts after closure as well. Automatic root cleanup
follows the last recorded row, so a teardown error can accompany otherwise
valid rows. To retain those reports or require bounded checkpoints
and a final listener count, see
[capture events](0457-trace-capture.guide.md#b1).
An unsubscribed write after a drain need not render and a
later drain can still show the old text. Neither closure nor a finite
microtask checkpoint promises future quiescence. See
[the evidence example](0450-evidence.guide.md#b1).

## Verification

Run `node node_modules/@0no-co/react-tla/kit/capture-fixtures.mjs release`
from the consumer project. From a checkout with the pin built, run
`pnpm exec vitest run kit/release-capture.test.mjs`. The tests cover
the pin and React 19.3.1. Only release traces can receive the verified
origin through the release word grader.

## R-363

MODEL-CORRECTION. A read model that assigns the selected text to the version
by construction misses a binding that memoizes an old label. The
previous recorder did not observe that pair. In the two-version
fixture a stale binding returns token 1 with text `before`, while
the correct mapping gives `after`. The separate observation and
projection catch it in development and production on both builds.
A stalled Suspense lane also invalidates an assumption that every
recording reaches a drain. The async option preserves that pending
observation separately. Neither result extends a later-read proof
to arbitrary hooks or scheduling.

Sampling the replay window before reconnect also needed correction.
A write while disconnected may advance the version only when the
subscription resumes. Sampling too early rejects the correct next
publication. The recorder now takes the window snapshot at the second
setup as required by [LLP 0024 B5](0024-strict-mode.explainer.md#b5-account-for-store-writes-between-cleanup-and-the-second-setup).
Both immediate and reconnect-time increments must pass. The stale
next frame and missing second setup must fail in both cases.

## R-364

CALLER-CONTRACT-BREACH in the planted callers. Both development builds
reject the observer argument switch, omitted dependencies followed by
a list in each of two hooks, and a list component gaining `each`.
The last schedule logs the missing static flag despite publishing
content. The four stable hook controls pass. The StrictMode replay
rejects a missing second setup or a stale next snapshot. The stale
binding in R-363 violates the stated projection. These fixtures exercise
small implementations of the branches. They do not establish the
behaviour of an untested third-party package.

MODEL-CORRECTION in recovery reporting. A successful retry entered the
uncaught queue even with an observer attached. A component throwing
once and then returning `recovered` now gives one frame, one recoverable
event and one drain on both builds in both modes. A permanent throw
still aborts capture. Automatic teardown errors remain separately
observable after the final row.
