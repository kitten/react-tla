# Authored text witnesses for sampled Flight halt pressure

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node development transport (Node webpack, explicit configuration), Node v24.12.0 writable service

## Intent and status

Realize the two first-pass sampled cuts of
[LLP 0123](0123-flight-split-halt-detachment.explainer.md) by changing
only the authored span children. Derive service orders for a healthy
Node Writable without injecting drain events or probing the wire.

## Behaviour

### B1: Derive the main and debug queues

Prose-only. Keep the synchronous unkeyed owned span with only its
children prop, early main pipe, write-only split debug already
installed, both readers and the same fresh pending native Promise in
the one console entry. Keep LLP 0123's halt and resolver, retention,
successful cleanup and no-new-work conditions. Use LLP 0119's off and
on timing profiles. Use no optional view, additional diagnostic
producer or authored alias.

Let D be the main prelude. It is D(O) when untimed, or D(Tb), D(O),
D(Te) when timed. The end-time attachment is enqueued before the final
model walk, hence before any text pair from that walk. The prelude is
one or three ASCII rows of the shape `0:D"$x"\n`, with x a one-digit
hex reference. Root is zero and the only post-root reservations are
O, C, P, S, optionally Tb and Te, and optionally one text ID X.
Each prelude row is eight bytes, so d, its byte length, is 8 or 24.
There is no import, hint, ledger or error entry.

The inline main word is D then M. The outlined main word is D,
then the atomic pair (text header, text body), then M. The outline
takes one main reservation for the text ID and one for its header.
The sentinel costs neither bytes nor debt. The root reservation pays
for M. The debug prefix is unchanged (O, C, W, S with timing off and
N, O, Tb, C, W, S, Te with timing on). In particular X is not debug
output and P is not a main reference. Debug submits the prefix before
main starts. One debug reservation remains until the marker is
submitted, even after it has been enqueued.

### B2: Force an immediate write on the final model

Prose-only. Author `'Hello, ' + '\u0000'.repeat(800)` as children.
The pre-JSON length is 807 < 1024, so the text stays inline. Each
of the 800 code units is represented by six ASCII characters in
JSON. These are escaped application characters, not injected wire
bytes or literal row delimiters. The children payload alone has
4807 ASCII bytes. The ordinary model traversal counts the source
string length, not the JSON-expanded length, and there is no later
element in this model to defer.

Apart from the children payload, M is the ASCII root framing and
the seven-slot development span tuple, with null key, one children
prop, two short by-value references and the one-digit validation
field. The template `0:["$","span",null,{"children":"..."},"$o","$s",v]\n`
has fewer than 64 fixed bytes independent of the short IDs and field
value. Thus 4807 < |M| < 4871 and the resulting ASCII row satisfies
both `3 * M.length > 4096` and `|M| > 4096`. The first inequality,
not the second, is the Node writer's raw-string branch condition.

Use an initially empty, uncorked byte-mode Node Writable with
`highWaterMark: 1024` and default UTF-8 string decoding. Use a FIFO
sink that accepts the bytes and calls its successful write callback
later, with no extra React work or reentrant service. Node's pending
length is measured after converting the raw string to bytes.
D stages with no destination write. During M the writer first
submits those d staged bytes (d < 1024), then submits M directly.
All callbacks are deferred, so d + |M| > 1024 and the second
write returns false. The regular loop samples it at M, debits M,
splices through M and detaches. Nothing is left in staging. Main
debt is zero but main end has not been called. P has not yet been
queued, and positive debug debt prevents debug end.

### B3: Stop after a complete text pair

Prose-only. Instead author `'Hello, ' + '€'.repeat(4096)`. Its
UTF-16 length is 4103 >= 1024, so ordinary nested string serialization
outlines it and returns the by-value reference `$x` for M. The raw
body is 7 + 3 * 4096 = 12295 bytes (hex 3007), with no JSON quoting
or terminating LF. Its header is `x:T3007,`, eight bytes.
The body takes the *string* branch, not the oversized typed view
branch: 3 * 4103 > 4096. M now has a two-byte children reference,
so |M| < 66, and `3 * M.length < 4096`.

D and the header together stage d + 8 <= 32 bytes. The body
flushes this staged prefix and is then submitted raw. With the same
initial sink and service, d + 8 < 1024 < d + 8 + 12295, so the
first write returns true and the second false. React debits the
two entries together, writes the header without sampling, samples
after the body, and removes the sentinel and both entries together.
The first detached cut is after d + 8 + 12295 accepted main bytes,
with M alone still owed (one unit), not with text content owed.

Even with a lower mark making the staged prefix write return false,
this would not strand the body. The writer does not short-circuit
later writes on remembered false. The healthy transport can expose
only a header prefix or a partial body to the reader, but this is
delivery of bytes already submitted by React, not a producer cut
between the two entries. Atomicity does not require a single host
write or a single reader callback.

On drain the fresh view stages only the small M. The regular loop
samples the freshly reset true staging latch, with no host write
yet. The finally submits M once, clears staging and ignores that
write's return. There can be no second sampled stall, regardless of
the small row's trailing return. Nor can the first sampled stall
occur at this referring M if the text pair
returned true: the large body left an empty view and reset is not
needed to stage M. The nearest zero-debt detached case is the
inline witness, not another pressure stop at the outlined reference.

### B4: Place real drain relative to halt and the scheduled flush

Prose-only. Use Node's normal byte-mode write service as detailed
in the [Node source notes](0124-flight-split-halt-pressure.explainer.md#node-writable-pressure).
Write return false records need-drain, not rejection. For these
witnesses Node emits drain after the outstanding write length reaches
zero with need-drain set and the writable still live and not ending.
The first pass is already a microtask. Neither successful write
completion deferred to next ticks nor any later immediate can
interrupt its microtask checkpoint. Halt queues the marker and its
flush immediate before the console resolver and cancelled fulfillment
reaction finish that checkpoint. Drain before halt is not a healthy
ordering here. Completing every write synchronously on this empty
sink instead returns true at zero length, regardless of the write
sizes. It is not a way to get an earlier sampled drain.

The following source cases explain proposed service schedules for
both orders after halt. For
drain first, deliver each accepted write to the FIFO sink and
complete it via `process.nextTick`. After the checkpoint, completion
of the staged prefix starts the buffered large write, and the
next tick for that write is serviced before the flush immediate.
For callback first, complete each write on a nested `setImmediate`
(the outer immediate schedules the inner completion). The first
completion then falls in a later immediate batch than the already
scheduled flush. Neither schedule delays indefinitely or depends
on reader readiness, and neither emits a manual drain.

| First-pass stop | Drain before flush callback | Flush callback before drain |
| --- | --- | --- |
| Inline M | Drain installs main, submits P on debug, ends debug then main with no more main writes | Callback submits P and ends debug with main detached. Drain later installs and ends main with no more writes |
| Outlined text pair | Drain installs main, submits P on debug, submits M in main's finally, ends debug then main | Callback submits P but cannot end debug while M is owed. Drain submits M then ends debug and main |

In the drain-first cases the queued callback still runs but owns
nothing. In the callback-first cases it cannot restore main.
The proposed ordering requires marker submission before main end.
It allows main EOF before marker dispatch if debug delivery is
withheld behind the accepting FIFO. The outlined case cannot end debug
while still detached, but can deliver the marker while detached and
leave debug installed. In the inline callback-first case debug can
also reach EOF before main is reattached if its reader is serviced
first. End order is not EOF order.

### B5: Separate the unsampled and diagnostic controls

Prose-only. A short ordinary child stages the whole main word.
For a control that still outlines, use 1024 ASCII `a` characters.
The text body meets the outline threshold but 3 * 1024 <= 4096,
and D, header, body and M together use fewer than 1200 bytes.
Nothing is submitted before completeWriting. At a positive mark
of 1 with deferred callbacks the trailing write returns false
without detaching. In both small controls, with the diagnostic
reservation unchanged, main ends in the first pass before marker
submission, as in LLP 0122. A bypass-sized write with synchronous
successful callbacks is independently an unsampled-capacity
control (immediate writes, but no immediate false). Omitting the
Promise instead removes the reservation and marker without changing
the sampled main byte inequalities.

For either sampled witness, readiness still needs M and the
inherited owner and stack recipes (and end time when enabled).
X is authored children, fully submitted before M, not an extra
debug prerequisite. P dispatch retains the same explicit HALTED
handle through both EOFs and is not an authored settlement gate.

## Sources

- [LLP 0119](0119-flight-split-greeting.explainer.md) and
  [LLP 0123](0123-flight-split-halt-detachment.explainer.md) give the
  fixed greeting and the conditional ownership and halt rules.
- `Source packages/react-server/src/ReactFlightServer.js:2782@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7794@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`
  locate the tuple, end timing and final model walk.
- `Source packages/react-server/src/ReactFlightServer.js:5265@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`
  locate the threshold, length header and pair ownership.
- `Source packages/react-server/src/ReactServerStreamConfigNode.js:306@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:56@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:195@f732f2ad70f3`
  locate UTF-8 byte length, staging and capacity sampling.
- `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`
  locate the regular loop and the two scheduling mechanisms.

## Invariants

A consumed entry never returns to the producer queue. Text header
and body are consumed together. Only a main drain resumes sampled
main detachment. Debug discharge is unique. EOF and marker
dispatch remain separate from producer acceptance.

## Model

Prose-only source derivation. No new model, runtime probe, wire
probe, failing transport, abort or claim about arbitrary legal
schedules.

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records
the counted failures. These fixed successful authored words do not prove general
decoded convergence for independent producer publication orders.

## Verification and completion

In archive `607fd6dc` run `pnpm run check:llp-refs` and
`pnpm run check:pairing` with its locked dependencies. The derivation
uses React `f732f2ad70f3` and Node v24.12.0 source.
Seal the checked archive, React and Node source inputs,
check logs and predecessor manifest. LLP 0123 predecessor SHA256SUMS
digest:
`b28fe2c84be66c92d36ecd150e723cb5b5b748937108db88b3b9ba2d62b67a71`.

<!-- Ruling records -->

## Node writable pressure

The environment proof uses Node v24.12.0 source, not an observation
of the local Node used to run repository checks.

- A plain Writable implementing the documented successful
  `stream._write` callback owns FIFO completion. The internal
  `_write(stream, ...)` wrapper called by public `write` normalizes
  chunks before that sink method runs. With default string decoding
  the wrapper converts UTF-8 strings to buffers. A separate byte-mode
  branch normalizes the typed staging view to a buffer independently
  of the string-decoding setting. Then `writeOrBuffer` adds the chunk
  length, invokes or queues the write,
  then computes the return from the current length and high-water
  mark. Zero length is explicitly true. onwrite subtracts the finished
  length and services queued writes. afterWrite emits drain only with
  need-drain, zero outstanding length, and neither ending nor destroyed.
  It clears need-drain first. See [Node Writable API](../conformance/docs-index.md#node-v24120)
  and [writable.js, lines 458–508 and 543–704](../conformance/source-index.md#node-v24120).
- The callback boundary can perform the V8 microtask checkpoint before
  invoking the tick callback. In the tick loop, Node drains pending
  next ticks and runs the microtask checkpoint, repeating if new ticks
  were queued there. A next tick scheduled *inside* a running microtask
  does not preempt that checkpoint. Thus first-pass write service via
  next ticks can beat the Flight flush immediate, not the halt job
  from the same checkpoint. See [callback.cc](../conformance/source-index.md#node-v24120)
  and [task_queues.js](../conformance/source-index.md#node-v24120).
- Immediate callbacks are processed in creation order in a batch.
  An immediate scheduled from an immediate callback goes in the next
  iteration. Thus completing a write with an inner immediate guarantees
  it does not complete before the already queued Flight flush in the
  outer immediate's batch. See [timers API](../conformance/docs-index.md#node-v24120)
  and [timers.js](../conformance/source-index.md#node-v24120).
