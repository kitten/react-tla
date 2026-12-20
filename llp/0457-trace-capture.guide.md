# Capture events and preserve trace values

**Type:** Guide
**Status:** Active
**Systems:** Consumer capture, host replay, store replay and settled outcomes

## Intent and status

Opt-in capture and a versioned trace codec extend
[the recorder](0443-release-capture.guide.md#b1). A property that depends on
cleanup needs evidence collected after the last drain. A property about
`Object.is` needs the original identity of each payload. Choose the events
and payload fields for the particular property being checked.

## Declare event requirements

<a id="b1"></a>

Prose-only. Run this example from the consumer project.

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { captureReleaseTraceAsync, checkCaptureEvents, replayStoreTrace, traceValues } from '@0no-co/react-tla'
const active = new Set()
const subscribe = notify => {
  active.add(notify)
  return () => active.delete(notify)
}
let sample = -0
const project = n => Object.is(n, -0) ? 'negative' : 'positive'
const requiredEvents = ['input', 'checkpoint', 'unmount', 'listeners', 'terminal']
const capture = await captureReleaseTraceAsync({
  captureEvents: requiredEvents, listenerCount: () => active.size,
  component(R) {
    return project(R.useSyncExternalStore(subscribe, () => sample))
  },
  async steps(s) {
    s.drain()
    s.input('advance', () => Promise.resolve().then(() => {
      sample = 0
      for (const notify of active) notify()
    }))
    await s.checkpoint('after advance', 2)
  },
})
const profile = checkCaptureEvents(capture, requiredEvents)
assert.ok(profile.pass, profile.reason)
const replay = replayStoreTrace({ ...capture, requiredEvents, project, reactTlaRevision: process.env.REACT_TLA_REVISION })
assert.ok(replay.accepted && replay.rejectedTampered, replay.reason)
assert.deepEqual(traceValues(capture, ['snapshot']).map(r => r.snapshot),
  ['number:-0', 'number:-0', 'number:0', 'number:0'])
JS
```

Both capture functions accept `captureEvents`. By default there is no
`events` array and no new event requirement. The selected events are frozen
through teardown. The optional `observe` callback remains available for live
diagnostics. The ordinary `rows` array still ends before root cleanup.
Use `checkCaptureEvents(capture, requiredEvents)` for a profile or pass
`requiredEvents` alongside the capture to `replayWordTrace`,
`replayLibraryTrace` or `replayStoreTrace`. Missing evidence fails by event
name before checking the word. Event checks are preconditions on the
recording. They do not add a temporal property to the caller's TLA model.

| Event | Evidence and checks |
| --- | --- |
| `input` | Each labeled stimulus increments the ordinal from zero. Events carry the current ordinal, including frame and drain records when selected. |
| `checkpoint` | Await `s.checkpoint(label, turns)` in async steps. Each turn yields to promise callbacks once and flushes the host once. The default is one turn and the upper bound is `maxRounds`. The event records turns and visible text. It earns no drain credit. |
| `unmount` | After automatic root removal and a host flush, the host must have zero remaining children. |
| `listeners` | The caller supplies a synchronous `listenerCount()` reading the actual registrations after that flush. The check requires zero. |
| `terminal` | The terminal report includes caught, recoverable and uncaught messages through teardown, with their phase. Requiring this report rejects uncaught errors. |
| `frame`, `drained`, `pending`, `setup`, `cleanup`, `caught`, `recoverable`, `uncaught` | Require an actual occurrence. Use `terminal` to check for the absence of uncaught errors. |

Frame, drain and pending events refer to a row with the same kind and text.
Setup and cleanup observe calls through the injected peer's insertion,
layout and passive effect hooks. Use `listeners` to check disposal of store
subscriptions. The recorder's own reader registration supplies no effect evidence.

Requesting `terminal` or `recoverable` observes successful retries. An uncaught
render error still aborts capture. A bounded checkpoint gives no assurance
about later microtasks, external work or a caller promise that never settles.
A listener counter only covers the registrations it measures. The original
rows retain their association with the recorded events. A supplied copy has
no verified origin.

## Select the value alphabet

<a id="b2"></a>

Prose-only. New captures write `codec: {version: 1, rows}` alongside
the ordinary rows. Keep both. The tagged rows preserve the top-level
payloads of `read` and each recorded reader or replay-window sample.
Use `traceValues(capture, ['value'])` to read the tagged `value` field
while leaving other fields alone. Set `valueFields: ['value']` on a
word or library replay to check the same projection. The TLA predicate
then compares expressions such as `Word[i].value = "number:-0"`.
Leave structural fields such as the operation, control flags and
counters in their original domains. Replay retains directly representable model domains. It tags a whole
payload column when a value cannot be carried as a TLA scalar, record or sequence,
for example an unselected NaN snapshot that JSON has rendered as null.
The recorder's related snapshot slots and caller payloads can therefore
share a word even if only one column needs an identity check. Use
`valueFields` to specify which legacy comparisons require unambiguous
identities. An incidental column cannot supply that evidence.

| Payload | Version 1 token |
| --- | --- |
| `0`, `-0`, `NaN`, `1.5`, infinities | `number:0`, `number:-0`, `number:NaN`, `number:1.5`, `number:Infinity`, `number:-Infinity` |
| `false`, `0n`, `null`, `undefined` | `boolean:false`, `bigint:0`, `null:`, `undefined:` |
| Empty string, `throws`, `ref:0` | `string:`, `string:throws`, `string:ref:0` |
| Backspace, NUL | `string16:0800`, `string16:0000` |
| Missing selected field | `missing:` |
| References | `ref:0`, `ref:1`, … by identity within the word |

Use `tagWord()` when writing an expected token. Strings with control
characters, quotes, backslashes, isolated surrogates or Unicode line and
paragraph separators use hexadecimal UTF-16LE after `string16:`.
Replay also reads the earlier v1 `string:` form for these values.

For hand-built observations allocate one `const tag = tagWord()` and use it
for the entire word and corruption. The recorder tags before cloning.
Replay uses the same reference numbers for unchanged objects and allocates
new numbers for fresh objects in the mutation. Keep unchanged payloads by
reference when constructing `tamperedRows`. If JSON would make a changed
slot indistinguishable from an unchanged one, supply `tamperedCodec` to
`replayWordTrace`. For example, to change the final `value` from negative
to positive zero before transporting both words, use

```js
const tamperedRows = rows.with(-1, {...rows.at(-1), value: 0})
const tamperedCodec = structuredClone(codec)
tamperedCodec.rows.at(-1).value = tagWord()(0)
const pair = JSON.stringify({rows, codec, tamperedRows, tamperedCodec})
```

Pass the four parsed fields together. Both sides must use the same
reference numbering. Without explicit negative tags, identical raw slots
inherit the original tags. Object tags carry identity only.
Project contents, array holes, key presence, statuses and literal marker
strings into separate fields when needed. Keep raw observations within
the recorder's structured-clone and plain-record restrictions. The tagger
accepts functions as references and rejects symbols with the supplied
field path. JSON cannot carry raw bigints or cycles. A JSON copy of raw
rows alone also loses signed zero, nonfinite numbers and undefined fields.

Store replay uses the versioned snapshot tokens automatically, including
the reader list, gap and StrictMode render and publication values. Supply
`project` over the recorded snapshot domain. Object snapshots are clones.
For comparison with the original reference, supply a stable primitive
`snapshotToken` during capture. Settled outcome replay tags
the supplied expected and observed payloads in the same alphabet.

Without a codec the existing integer, string and boolean model domains
remain available. Requesting an `Object.is` comparison on a legacy field
with zero, non-integer or unsafe numbers, nullish values, references or
legacy markers (`throws`, `none` or `unset`)
reports the ambiguous field and asks for a new capture. This restriction
applies only to selected fields. For a legacy store whose projection
depends on signed zero, explicitly request `valueFields: ['snapshot']`.
Selecting any of `snapshot`, `snapshots`, `gap` or `gapTrace` selects all
four in store replay. Additional requested payloads remain selected.
A homogeneous legacy token such as a version counter can keep its
existing domain. Unknown codec versions fail explicitly.
[The legacy converter](0450-evidence.guide.md#b2) remains available as
`tlaTraceValue`.

## Verification

With the pin built, run `pnpm exec vitest run kit/trace-capture.test.mjs`
in a clean checkout. The example above exercises the installed release.
The release word grader checks its version and package revision. The pin
fixtures exercise capture directly.

## R-392

MODEL-CORRECTION. A final drain alone accepted the same visible word when an
unsubscribe leaked or threw. One write between two drains and a two-turn
checkpoint reach both cases in development and production on the pin and
release. The listener and terminal requirements respectively reject the
faults. The ordinary teardown gives zero children, zero listeners and an
empty error report. Requiring any of the five events on an ordinary
capture fails with that event's name.

MODEL-CORRECTION. A store-only reader passed setup and cleanup requirements
through the recorder's internal insertion effect. The same reader now
fails both requirements on the pin and release in both modes. An explicit
component insertion effect supplies one setup and cleanup. A copied frame
with index 1000 or changed text fails the row check.

MODEL-CORRECTION in preflight order. A throwing store projection masked the
missing unmount event. The five missing-event controls now use a throwing
projection. All fail by event name before running that code.

## R-393

MODEL-CORRECTION. The legacy converter merges signed zeros and maps NaN and
1.5 to the same empty record. Cloning each frame also loses cross-frame
object identity. Version 1 word replay checks a two-row control and rejects
each of the three corresponding mutations. The legacy controls retain
an unambiguous integer and a separate label beside a colliding payload.
The three legacy markers fail only when selected. A JSON copy of the
StrictMode store fixture restores `-0` and NaN for the caller's projection.
This establishes the tested payload distinctions. It gives no claim about
mutations inside an object or the injectivity of a caller's prior projection.

MODEL-CORRECTION in the earlier settled-outcome alphabet in LLP 0446.
The outcome replay tests accept matching negative zero and matching NaN.
They reject zero in place of negative zero and 1.5 in place of NaN.
The comparison uses codec v1 even when the fixture renders JSON text.

MODEL-CORRECTION in partial projections. The parcel weight capture returned
NaN and then 1.5. Selecting just the weight after JSON left null in
the snapshot columns. The legacy converter threw before the property
could run. Generic word and store replays now both accept the supplied
word and reject altered observations. A separate integer-only claim
still replays when a legacy word contains an unused null payload.

MODEL-CORRECTION in nested payload handling. A store returning 7 beside an
unused record containing null failed in the recursive TLA converter,
including after JSON transport. Replay uses the outer identity token for
that column. The controls cover null, a nested array with undefined and
NaN, and a cycle in memory. A separate record with the sequence 1, 2
keeps its structure. Both word and store replays reject the planted fault.

MODEL-CORRECTION in transporting a negative word. JSON made a change from
negative to positive zero indistinguishable from an unchanged slot, and
likewise for NaN to null. The paired codecs distinguish both changes and
null to infinity. The controls reject an inconsistent negative tag at the
named field.

MODEL-CORRECTION in the converse control. Copying reader arrays through JSON
retagged an unchanged negative zero as positive zero. An unrelated label
change then appeared to break a snapshot property. Matching primitive
slots inherit their tags individually. That mutation no longer earns a
counterexample. An empty record, including one left after JSON removes
an undefined field, also uses the enclosing tag because the raw converter
would emit an invalid empty record expression.

MODEL-CORRECTION in solver string literals. The checker read JSON escapes for
backspace and NUL as the ordinary strings b and u0000. This could approve
a mismatched outcome. Word and outcome controls distinguish those pairs,
form feed from f and a lone high surrogate from ud800. Versioned store
replay also distinguishes a backspace on screen from a projected b.
The first fix left legacy store text vulnerable to the same collision.
The plain and snapshot-selected legacy controls both reject the wrong
projection. Committed text is a literal string, so the legacy screen
text none remains valid even though a selected payload with that spelling
could be a legacy marker.
Two consecutive raw snapshot keys, backspace and b, also collapsed in
the solver's projection table. The corrected legacy control calls the
projection with both original strings and checks the distinct entries.

MODEL-CORRECTION in selecting the reader list separately. The unversioned
string same was tagged twice in the list and once in the single reading.
Each of the four reader selectors now accepts the ordinary word, rejects
an ambiguous marker and still checks an additional selected zero. Only
literal screen strings in recorder rows have the committed-text exception.
An arbitrary legacy payload named text still requires an unambiguous value.
The initial test for a snapshots array also matched an unrelated payload
beside an empty list. Only the store replay entry now applies the exception.
The public export sweep caught an unintended extra entry point in the
first implementation. The store now passes its text interpretation
internally without adding a public replay function.
An imported symbol in a computed parameter name worked in Node but
was unbound under Vitest. The same private token is now compared in
the function body in both runtimes.
