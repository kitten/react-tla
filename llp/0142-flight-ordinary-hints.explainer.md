# Resource hints beside the ordinary Flight DAG

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

Derive a source correspondence in prose at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Take the certified
main-only production ordinary DAG of
[LLP 0107](0107-flight-ordinary-certificate.explainer.md). Add one
server component that makes a finite program of public `react-dom`
resource-hint calls. B2–B7 derive registration and deduplication,
framing, queue order and priority, slot ownership, writer
independence, service and close. They use the flush cut of
[LLP 0135](0135-flight-flush-cut.explainer.md) and the sampled
capacity of [LLP 0137](0137-flight-sampled-capacity.explainer.md).

The source argument explains the proposed preservation of the LLP 0107 decoded observation and one ordered dispatch per certified hint in completed runs. The hint-before-model
order needs one of two local premises (B5). The family excludes hint
strings that begin with `$`, and B9 states the exact open premise for
them. B10 refines the queue-level flush to the flush loops at bounded
sizes and derives the byte bound there. This LLP does not compose
hints with the iterator families of
[LLP 0136](0136-flight-rejecting-x-flush.explainer.md) or LLP 0134.
[LLP 0143](0143-flight-iterator-hints.explainer.md) composes it with
one successful iterator of text yields. All-order coverage remains unmet.

## Behaviour

### B1: Fix the family

Prose-only. Use the LLP 0107 ordinary main-only production resource
profile: production, profiling off, no authored ledger use (the
Flight ledger flag is on in the pinned build, [LLP 0148](0148-flight-iterator-long-text-return.explainer.md)
B2), no debug destination, no tee, no temporary references, one writable passed to
`pipe` and the public Node client on the same main response. Load one
copy of the `react-dom` package under the `react-server` condition and
one Flight server binding.

The authored root is a plain record `R = {h: E, d: v}` with exactly
these two own fields, in this order. `v` is any value that LLP 0107
admits at a record field. `E` is a React element of a function
component `S`, with no key and no ref. `E` occurs once in the authored
graph and is not reachable from `v`. `S` is not async, uses no hooks,
does not suspend or throw and returns `null`. Before it returns it
makes a finite program `c1..cm` of calls of `prefetchDNS`,
`preconnect`, `preload`, `preloadModule`, `preinit` and
`preinitModule` from the `react-dom` package. Each call has fixed
arguments and does not throw.

Call `R0 = {h: null, d: v}` the **base input**. LLP 0107 certifies it.

**Admission D.** No string in any emitted hint model (B2) begins with
`$`. The models are computed from the authored arguments alone, so D
is decided before any schedule.

### B2: Registration and deduplication

TLA tree/l4/flight-wire/FlightOrdinaryHints.tla#RegisteredCert

`react-dom` under the `react-server` condition exports the six
functions
(`Source packages/react-dom/src/ReactDOMReactServer.js:17@f732f2ad70f3`).
Each one checks its arguments and either calls one method of the
current host dispatcher or calls nothing
(`Source packages/react-dom/src/shared/ReactDOMFloat.js:24@f732f2ad70f3`,
lines 58, 89, 154, 211 and 268). For example `preload` needs a string
`as`, and `preinit` dispatches only for `as` equal to `style` or
`script`. The dispatcher arguments are the authored strings and option
fields that pass these checks. Each option field is a string,
`null` or `undefined`.

Loading the Flight server binding replaces the dispatcher of the
shared `react-dom` internals with the Flight dispatcher
(`Source packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js:27@f732f2ad70f3`).
Each of its seven methods checks that its href is a string, and
`prefetchDNS` also checks that it is not empty. The method then
resolves the current request. With a request it computes a key
string, returns if the request hint set has the key, and otherwise
adds the key and calls `emitHint`
(`Source packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js:41@f732f2ad70f3`,
lines 46, 65, 91–100, 127, 155, 185 and 212). The key function `K` is
exactly this, with `+` as string concatenation:

| Method | Key `K` |
|---|---|
| `D` (`prefetchDNS`) | `'D\|' + href` |
| `C` (`preconnect`) | `'C\|' + c + '\|' + href`. `c` is `'null'` when the cross-origin value is `null` or `undefined`, and that value otherwise |
| `L` (`preload`), `as` is not `'image'` | `'L[' + as + ']' + href` |
| `L`, `as` is `'image'` and `imageSrcSet` is a nonempty string | `'L[image][' + imageSrcSet + ']'`, followed by `'[' + imageSizes + ']'` only if `imageSizes` is a string |
| `L`, `as` is `'image'`, otherwise | `'L[image][][]' + href` |
| `m` (`preloadModule`) | `'m\|' + href` |
| `S` (`preinitStyle`) | `'S\|' + href` |
| `X` (`preinitScript`) | `'X\|' + src` |
| `M` (`preinitModuleScript`) | `'M\|' + src` |

The image rows are `getImagePreloadKey`
(`Source packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js:257@f732f2ad70f3`).
The public `preload` always passes an option object, so the image
branch depends only on `as`, and the two image fields are strings or
`undefined` (`Source packages/react-dom/src/shared/ReactDOMFloat.js:24@f732f2ad70f3`,
line 124). The public `preconnect` passes `null` without options, and
otherwise `getCrossOriginString`, which gives `undefined`, `''` or
`'use-credentials'`
(`Source packages/react-dom-bindings/src/shared/crossOriginStrings.js:12@f732f2ad70f3`).

Two calls are duplicates exactly when their key strings are equal. The
hint set is a `Set` of strings, so this is string equality. This LLP
uses `K` as given. It does not assume that `K` is injective, and it
does not assume that every key holds the href. Both are false at the
pin. An image preload with a nonempty source set has a key without its
href. So two such calls with different hrefs and the same source set
and sizes are duplicates. The fields are joined without escapes. So
`preload('b]c', {as: 'a'})` and `preload('c', {as: 'a]b'})` both have
the key `L[a]b]c`. Each key starts with the code of its method, and the
seven codes differ. So calls of different methods are never
duplicates.

The first call with a key sets the emitted model. A later call with
the same key emits nothing, whatever its other arguments are. The
model is the href, or a tuple with the fields that `trimOptions` keeps
(`Source packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js:236@f732f2ad70f3`).

The request has its own hint set, empty at creation
(`Source packages/react-server/src/ReactFlightServer.js:853@f732f2ad70f3`).
In the family nothing else adds to it: there are no host elements, so
the automatic image and link hints do not run.

`S` runs while the root task renders. `retryTask` runs it inside
`runWithRequest`, which sets the current request
(`Source packages/react-server/src/ReactFlightServer.js:1146@f732f2ad70f3`),
so `resolveRequest` returns the request
(`Source packages/react-server/src/ReactFlightServer.js:1129@f732f2ad70f3`).
`emitHint` writes a row only while a task is pending
(`Source packages/react-server/src/ReactFlightServer.js:2140@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:1125@f732f2ad70f3`).
`hasPendingTask` tests that the abortable set is not empty, not that
the root task is pending. Its source comment gives a tee as one reason
for the gate. The gate holds with or without a tee.
The root task enters the abortable set when it is created
(`Source packages/react-server/src/ReactFlightServer.js:3554@f732f2ad70f3`)
and leaves it only after its model row is queued
(`Source packages/react-server/src/ReactFlightServer.js:7822@f732f2ad70f3`).
So every call with a new key queues exactly one hint row.

**Certificate.** Take the calls that reach a dispatcher method, in
call order. Call `c_i` fresh when `K(c_i)` differs from `K(c_j)` for
every earlier such call `c_j`. Let `Hcert` be the list of
`(code, model)` of the fresh calls, in call order. It is computed from
the authored arguments alone, by the table above. The proposed producer correspondence requires the hint queue to receive exactly `Hcert`, in order. The models do not
compute `K`. They take the set `Repeats` of calls that are not fresh as
a constant.

### B3: The hint site does not change the ordinary walk

TLA tree/l4/flight-wire/FlightOrdinaryHints.tla#NoIdUse

Compare the run of `R` with the run of the base input `R0` under the
same external outcomes. The two runs differ only at field `h` of the
root walk:

1. The root task is the first task and runs at top level. The
   row-size counter starts at 0
   (`Source packages/react-server/src/ReactFlightServer.js:2852@f732f2ad70f3`).
   It changes only inside a task frame that restores it on exit
   (`Source packages/react-server/src/ReactFlightServer.js:7746@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:7868@f732f2ad70f3`).
   `h` is the first key of the root record, so the counter is 1 when
   `E` is visited
   (`Source packages/react-server/src/ReactFlightServer.js:4631@f732f2ad70f3`).
   That is below the outlining limit
   (`Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`).
   So `E` is rendered inline and is not deferred to a new task.
2. The element branch records a path entry for `E` only
   (`Source packages/react-server/src/ReactFlightServer.js:4799@f732f2ad70f3`).
   `E` occurs once, so no later visit reads that entry.
3. In production `renderFunctionComponent` calls `S` directly
   (`Source packages/react-server/src/ReactFlightServer.js:2509@f732f2ad70f3`).
   `S` tracks no thenables. The return value `null` passes through
   unchanged. The key path and implicit slot are set only for the walk
   of `null` and are then restored
   (`Source packages/react-server/src/ReactFlightServer.js:2581@f732f2ad70f3`).
   So field `h` serializes as `null`, as in the base run.
4. `emitHint` calls only `emitHintChunk`, `completeWork` and
   `enqueueFlush`
   (`Source packages/react-server/src/ReactFlightServer.js:2140@f732f2ad70f3`).
   `emitHintChunk` stringifies the model, pushes one row to the hint
   queue and calls `teeWireRow`
   (`Source packages/react-server/src/ReactFlightServer.js:5848@f732f2ad70f3`),
   which returns at once without a tee
   (`Source packages/react-server/src/ReactFlightServer.js:1000@f732f2ad70f3`).
   `completeWork` calls `completeLedgerWork`, which returns before any
   push without authored ledger use (LLP 0148 B2)
   (`Source packages/react-server/src/ReactFlightServer.js:7941@f732f2ad70f3`).
   **Counters.** None of these reads or writes the ID counter
   `nextChunkId` or the pending-chunk count `pendingChunks`. The hint
   set (B2) and the hint queue are the only request state that the
   hint path writes. The hint loop of a flush does not change
   `pendingChunks` either
   (`Source packages/react-server/src/ReactFlightServer.js:8065@f732f2ad70f3`).
   `enqueueFlush` first calls `closeTeeIfComplete`, which returns at
   once without a tee
   (`Source packages/react-server/src/ReactFlightServer.js:1014@f732f2ad70f3`).
   **Scheduler.** `enqueueFlush` schedules at most one flush, and only
   when no flush is scheduled, no task is pinged and a destination is
   set (`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`,
   lines 8327–8339). Its flag `flushScheduled` is read nowhere else.
   During the root render the pinged list is empty, because
   `performWorkWithRequest` takes it before it retries the root task
   (`Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`).
   The Node `scheduleWork` defers the flush to an immediate
   (`Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`),
   so it runs after the current `performWork` has returned. A flush
   only drains queues (LLP 0135 B1). So a hint creates, pings and
   retries no task.

These cases explain the proposed preservation of the ID counter, pending-chunk count, task order and pushes to the import, ledger, debug, regular and error queues. The base run has none in the
import, ledger and debug queues. The only extra output is the hint
queue of B2. The extra scheduled flush changes when rows are written,
not which rows are queued or their push order. It can change the
flush boundaries and the host write sequence. B6 does not use them.

### B4: Framing and slot ownership

TLA tree/l4/flight-wire/FlightOrdinaryHints.tla#NoSlotWrite

A hint row is `:H`, the code, the JSON of the model and a newline
(`Source packages/react-server/src/ReactFlightServer.js:5848@f732f2ad70f3`).
It has no ID and no length field. `JSON.stringify` writes no raw
newline and escapes lone surrogates, so the row is well-formed UTF-8
and its only `0x0A` byte is the last one. The LLP 0107 ID and length
inventory is unchanged, because the hint row adds neither.

The client reads the `:` with an empty ID, so the row ID is 0
(`Source packages/react-client/src/ReactFlightClient.js:6211@f732f2ad70f3`).
`H` is a newline-terminated tag
(`Source packages/react-client/src/ReactFlightClient.js:6242@f732f2ad70f3`).
At the newline the row is decoded as a string and the decoder is
flushed, so no partial character remains
(`Source packages/react-client/src/ReactFlightClient.js:5997@f732f2ad70f3`).
The `H` case ignores the row ID
(`Source packages/react-client/src/ReactFlightClient.js:6013@f732f2ad70f3`).
So row ID 0 is not the root chunk here. `resolveHint` parses the
model and dispatches it
(`Source packages/react-client/src/ReactFlightClient.js:4405@f732f2ad70f3`).

The parse revives strings that begin with `$` through
`parseModelString`
(`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
Under admission D there are none. The models are strings, arrays,
the number 0 and option records with known keys. So revival returns
the parsed value unchanged and reads or writes no chunk of the
response. The hint row owns no slot and changes no canonical slot.

### B5: Queue order, ownership and priority

TLA tree/l4/flight-wire/FlightOrdinaryHints.tla#DispatchFifo
TLA tree/l4/flight-wire/FlightOrdinaryHints.tla#HintsFirst

The hint queue is one FIFO. By LLP 0135 B2 and B3, each hint row is
submitted once, in push order, and the writable accepts all submitted
bytes in order. The client processes complete rows in byte order and
dispatches each hint row when its newline arrives. No demand is
needed. The proposed dispatch correspondence identifies the client dispatch list with an ordered prefix of `Hcert`, without duplicate entries.

**All hint rows are queued first.** `S` runs inside the first walk at
field `h`, before any fresh definition or model row of the request is
queued (B3). No flush runs inside a render. So when the first regular
row is queued, all of `Hcert` is in the hint queue, and no flush has
submitted any of it.

**Priority.** The hint loop runs before the regular loop of the same
flush
(`Source packages/react-server/src/ReactFlightServer.js:8065@f732f2ad70f3`).
The edge from the hint queue to the regular queue is not invariant
(LLP 0135 B5): if the hint loop samples `false` at entry `k`, the
regular loop still submits its first entry before the hint rows after
`k`. Either of two local premises removes that cut:

- **Accepting writable** (LLP 0135 B5). No in-loop write returns
  `false`.
- **Byte bound.** Each hint row has at most 1365 UTF-16 units, and all
  rows of `Hcert` have at most 4095 UTF-8 bytes together. The import
  loop is empty in the family. So the hint rows are the first entries
  of every flush, and by the LLP 0137 B3 corollary each of them samples
  `true` for every sequence of host results. The bound is computed from
  `Hcert` alone. B10 derives it at the loop level.

Under either premise, the first flush that submits a regular row
submits all of `Hcert` first. So the client dispatches every hint
before it processes any regular row: before any chunk of the response
resolves, and before any decoded value or renderer input exists.
Without both premises, a hint row can follow the first regular rows.
The proposed service correspondence requires dispatch before EOF (B7).

### B6: No writer dependency, and the decoded observation is unchanged

TLA tree/l4/flight-wire/FlightOrdinaryHints.tla#RegularFifo

No model row names a hint row, because a hint row has no ID. A hint
row reads no chunk (B4). So it is not a writer and not a reader in
the LLP 0107 rank and installation argument, and it needs no rank-0
premise. After its newline, the row parser, the string decoder and
the chunk map of the response are as they were before the row. Only
the host dispatcher has been called.

**Word erasure.** Take a completed run of `R`. Its accepted bytes are
the submitted rows of all its flushes, concatenated in order. A hint
row ends at its only newline and has no ID (B4), so it can be removed
from the accepted row word. Call the rest `w0`. The projection to `w0`
uses four premises, each stated before:

1. **Counters.** The hint path does not read or write `nextChunkId` or
   `pendingChunks` (B3 item 4). So the regular rows have the same IDs
   and length fields as in the base run.
2. **Scheduler.** The only scheduler effect of a hint is at most one
   extra scheduled flush, which creates, pings and retries no task
   (B3 item 4). So the regular rows are queued in a regular push order
   of `R0` under the same external outcomes.
3. **Close.** The close test reads `pendingChunks` and counts no hint
   row. It closes only with the destination still set, so with every
   queue empty (LLP 0135 B3,
   `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).
   So EOF follows every regular row and every hint row (B7), and the
   hints do not move the close.
4. **Transport.** Under the healthy writable premises of LLP 0135, the
   writable accepts every submitted byte once and in order, and each
   queue reaches the reader in its own push order, each row once
   (LLP 0135 B3).

The proposed erasure correspondence pairs `w0` with a regular push order of `R0`, taking each row once in push order followed by normal EOF. LLP 0107 needs only these
facts of a word: framing from its resource profile, FIFO installation
before read, normal EOF and service of demand. The transfer would use these word facts independently of flush cuts. The hint-row case motivates preserving the response state outside the host dispatcher. Extending that preservation through the whole word would match the response after `R` with the response after `w0`, and compare it to the LLP 0107 result for `R0`. The target observation includes field `h` present and `null`. Equality of renderer inputs would follow for a renderer that reads only the decoded model.

**Erasure is not replay.** This is a claim about row words, not about
host writes. It does not say that a run of `R0` with the same host
write results, or on the same writable, gives `w0` or the same chunk
boundaries. In general no such run exists. Each flush that submits a
hint row stages its bytes, so the staged count of every later entry of
that flush changes (LLP 0137 B3). That changes which regular entries
are write-bearing, how many host results the flush takes and where its
first `false` can fall, and so which regular rows each flush submits
(LLP 0135 B2). The extra scheduled flush can also split the
submissions in another way. The proposed erasure transfer takes admissibility of `w0` as a premise and uses the LLP 0107 observation as its comparison target. Whole-family correspondence remains open.
This LLP makes no claim that needs the same host writes in both runs,
such as equal flush boundaries or equal writable buffer states.

### B7: Service and close

TLA tree/l4/flight-wire/FlightOrdinaryHints.tla#CloseAfterHints
TLA tree/l4/flight-wire/FlightOrdinaryHints.tla#EofComplete
TLA tree/l4/flight-wire/FlightOrdinaryHints.tla#Completes

The close test does not count hint rows. It requires no false in-loop result and empty queues (LLP 0135 B3). The root-task queuing case and that test explain the proposed order of close after all hint rows. A hint row queued before `pipe` waits in the queue, and the
flush in `startFlowing` submits it
(`Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`).

Under the healthy writable premises and the service premises of
LLP 0135, every flush with a nonempty queue submits at least one
entry, and a later `drain` resumes on the same writable (LLP 0135
B6). With the LLP 0107 service premises, the proposed comparison requires close, full receipt followed by EOF, and exactly `Hcert` dispatched once per entry in order before EOF.

### B8: Host effects and the designated observations

Prose-only. Keep three things separate:

1. **Decoded observation.** The INV-WIRE completed decoded model and
   the post-rejection service call outcomes. B4 and B6 explain the proposed preservation
   when hints are erased. The fixed profiles check `RegisteredCert`,
   `NoSlotWrite` and the other properties listed in
   [R-108](0090-flight.explainer.md#r-108). Preservation of the full
   decoded observation beyond those checks remains open.
2. **Renderer inputs.** The decoded model given to a renderer. The proposed B6 correspondence would match it with the model for `R0`.
3. **Host hint effects.** The client calls `dispatchHint`, which
   calls one method of the current dispatcher of the client
   `react-dom` internals
   (`Source packages/react-dom-bindings/src/shared/ReactFlightClientConfigDOM.js:19@f732f2ad70f3`).
   The Node client config sets `usedWithSSR`
   (`Source packages/react-client/src/forks/ReactFlightClientConfig.dom-node.js:19@f732f2ad70f3`),
   and without a tee reader context the dispatch is direct. These are
   deliberate effects on the host: a DOM document, a Fizz request found
   through its own storage, or the default no-op dispatcher
   (`Source packages/react-dom/src/ReactDOMSharedInternals.js:34@f732f2ad70f3`).

This LLP keeps the hint dispatch list as a certified observation and
does not discard it. The proposed correspondence compares it with `Hcert` in completed runs (B5,
B7). Its order relative to regular rows is fixed only under a B5
premise. This LLP makes no claim about what a host does with a
dispatch, for example where a Fizz render puts a preload tag in its
HTML. It does not decide whether INV-WIRE includes the dispatch list
or its timing. Earlier assumptions and R-088 are unchanged.

### B9: Open branches and the exact open premise

Prose-only. Each of these is outside the family and stays open:

- **Hint strings that begin with `$`.** The server does not escape
  them. The client revives them through `parseModelString`, whose
  default case treats the rest as a chunk reference
  (`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`)
  and can create or read a chunk entry
  (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
  The exact open premise is: *revival of every `$` string of `Hcert`
  creates, reads, resolves and listens to no chunk entry of the
  response, leaves no initialization state set, and gives the same
  dispatched value in every completed run.* This LLP neither proves
  nor refutes it.
- **Hints after the last task.** A call when no task is pending adds
  its key and queues no row (B2). Calls in async continuations can
  fall on either side of the last task, so their rows can depend on
  the schedule.
- **Other hint sites.** A component in another position walks its
  result with a key path or an implicit slot, which changes the
  encoding of Promises and arrays. A component visited after the
  outlining limit is deferred to a new task. Hints from more than one
  task, or interleaved with regular rows, need their own order
  argument.
- **Other configurations.** Development, profiling with tracked
  thenables, authored ledger use, a debug destination, the tee and its reader
  context, automatic host-element hints, more than one `react-dom`
  copy, and families with imports, symbols, collections or iterators.
- **Client host.** A dispatcher method that throws, or that calls back
  into the same response.

### B10: Loop-level refinement of the normal hint flush

TLA tree/l4/flight-wire/FlightOrdinaryHintsFlush.tla#Refines
TLA tree/l4/flight-wire/FlightOrdinaryHintsFlush.tla#RenderAtomic
TLA tree/l4/flight-wire/FlightOrdinaryHintsFlush.tla#NoHintStop
TLA tree/l4/flight-wire/FlightOrdinaryHintsFlush.tla#StagedBytes
TLA tree/l4/flight-wire/FlightOrdinaryHintsFlush.tla#CutShape
TLA tree/l4/flight-wire/FlightOrdinaryHintsFlush.tla#SafeClose
TLA tree/l4/flight-wire/FlightOrdinaryHintsFlush.tla#HintsFirst
TLA tree/l4/flight-wire/FlightOrdinaryHintsFlush.tla#Completes

This section refines the queue-level flush of B5 and B7 to the flush
loops, inside the family of B1 under admission D. It covers no branch
of B9.

**Atomic synchronous render to queue.** The first pass is scheduled
as a microtask
(`Source packages/react-server/src/ReactFlightServer.js:8286@f732f2ad70f3`).
`performFirstPass` calls `performWork`, which runs
`performWorkWithRequest` with the request set
(`Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7896@f732f2ad70f3`).
That retries the root task, which runs `S` and the walk of `R`, then
completes work and flushes once
(`Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`).
This is one synchronous JavaScript call. No flush, `pipe` or `drain`
runs inside it, and a flush that `emitHint` schedules runs later
(B3 item 4). So when the root walk queues its first regular row, the
hint queue already holds all of `Hcert`, and no flush has submitted
any of it.

**The flush loop.** Each flush starts with `beginWriting`: staged
count 0 and capacity flag `true`
(`Source packages/react-server/src/ReactServerStreamConfigNode.js:56@f732f2ad70f3`).
The family has no import rows, so the import loop submits nothing and
the hint loop starts with staged count 0. There is no import prefix.
The ledger, debug and error loops are empty in the family. The hint
loop and then the regular loop submit one entry at a time. Each entry
updates the staged count as in LLP 0137 B3: a direct chunk writes and
leaves 0, a staged chunk of `b` bytes with `s + b < 4096` makes no
write, `s + b = 4096` fills the view exactly, and `s + b > 4096`
overflows. Only a write-bearing entry takes a host result. The flag is
the conjunction of the results so far. A `false` sample clears the
destination and ends the loop
(`Source packages/react-server/src/ReactFlightServer.js:8065@f732f2ad70f3`,
lines 8070–8073). Then `completeWriting` writes the staged tail, and
the close test reads `pendingChunks`
(`Source packages/react-server/src/ReactFlightServer.js:8204@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).

**No hint stop under the byte bound.** Assume the byte bound of B5:
no row of `Hcert` is direct, and the rows hold at most 4095 bytes
together. Take the first flush whose hint queue is not empty. By the
atomic render it holds all of `Hcert`, and it starts with staged count
0. By induction on the hint entries, the staged count before entry `j`
is the bytes of entries `1..j-1`. So `s + b` for entry `j` is at most
4095. The entry makes no in-loop write and samples `true`
(LLP 0137 B3). So that flush submits all of `Hcert`, and every later
flush has an empty hint queue. The argument uses the 4095-byte premise to explain why the candidate projection needs no `false` sample, regardless of the host results. The arbitrary-certificate extension remains open.

**Projection to the queue-level model.** Map the loop machine to
`FlightOrdinaryHints` like this. During a flush, the abstract hint
queue is the hint rows that this flush has submitted, followed by the
rest of the hint queue. The abstract regular queue is the same for
regular rows. The abstract destination is set during a flush. The
abstract word is the rows of the finished flushes. The constant
`Short` is the byte bound, computed from the row lengths. Under this
map, the start of a flush, each entry and each loop exit leave the
abstract state unchanged. The end of a flush is one abstract `Flush`,
with the hint stop at the entry that sampled `false` in the hint loop
(0 if none) and the regular stop likewise. A hint stop is followed by
at most one regular entry, because the flag stays `false` (LLP 0135 B2
item 2). The submitted rows of a flush are a prefix of the hint queue
and then a prefix of the regular queue. When the regular queue is not
empty, a stop on the last hint gives the same abstract cut as a regular
stop on the first regular entry. So the projection alone does not
show the hint claim, and it is a separate property.

**Staged counts.** The bytes of all submitted rows are the bytes handed
to host writes plus the staged count. Between flushes the staged count
is 0, because the tail write hands over the rest.

**Safe close.** The close test counts no hint row. It closes only when
the destination is still set, so no entry of that flush sampled
`false` and every loop ran to the end of its queue. So the hint queue
is empty at close. All of `Hcert` was queued before the last regular
row (atomic render). So close follows every hint row and every regular
row, and nothing is still staged.

**Model limits and assumptions.**

- The view has `View` bytes, a constant of 8 in the profiles, not 4096.
  Row lengths are small constants. The derivation above is for 4096
  and any `Hcert`. The checks are only at the profile sizes.
- Each row is one chunk. Regular header and content pairs, which
  sample once after both chunks (LLP 0135 B4), are not modelled.
- An overflow writes exactly `View` bytes. The source cuts a string
  after its last whole character, so that write can be up to three
  bytes short and the rest longer (LLP 0137 B2). So the model can miss
  a regular entry that is write-bearing in the source. Under the byte
  bound no hint entry overflows, and the queue-level model allows every
  regular stop.
- A direct chunk after a staged prefix makes two writes. The model
  takes one result, which stands for their conjunction (LLP 0137 B2).
- Host results are free inputs, except with an accepting writable.
  Which sequences a Node writable gives over a whole run is not
  composed (LLP 0137 B6).
- The client reads only rows of finished flushes. This changes when
  it reads, not the order of the rows.
- The model does not compute JSON or UTF-8. Each call has a constant
  byte length and a direct flag.
- `Prefix` stages bytes before the hint loop. It is used only by
  controls, because an import row is outside the family.
- The healthy writable premises of LLP 0135 hold: no `drain` inside a
  `write`, and no throw.

<a id="b11"></a>
### B11: Check ordinary alias grants with and without a DNS hint

TLA tree/l4/flight-wire/TraceHintOwners.tla#OrdinaryGrants

On production Node at bd1b10d8245d render two requests concurrently.
Each has a head component, one record, an array alias to that record
and a pending Promise settled with the same record. Call prefetchDNS
twice in the head or omit both calls. Use distinct URLs by request.
Settle in each order. Require one hint per hinted request at the
front of the first write. Remove only the leading hint rows from
each write and require identical ordinary bytes, including both
`$0:value:a` references. The root read precedes the later grant.
Require all three references to denote the same record. Check intact
writes and a cut before and after every hint newline. Compare the
dispatched URL list with the actual hint rows.

## Boundary contract

**Producer.** LLP 0107 main-only production resource profile and
input admission for `v`, B1 for `R`, `E` and `S`, and admission D.

**Transport.** The healthy writable host premises 1–4, the
configuration, stable binary storage, no-throw and service premises
of the LLP 0135 Boundary contract. The B5 priority claim also needs
the accepting writable or the byte bound. The B6 projection uses the
counter, scheduler, close and transport premises listed there. It
does not use equal host writes in the runs of `R` and `R0`.

**Client.** Full FIFO delivery to the public Node client, normal EOF
and service of demand, as in LLP 0107. Each dispatcher method returns
normally, does not throw and runs no code of this response.

**Not covered.** B9.

## Sources

- OBSERVED B11, `Source packages/react-server/src/ReactFlightServer.js:5889@bd1b10d8245d`.

- `Source packages/react-dom/src/ReactDOMReactServer.js:17@f732f2ad70f3`
  and `Source packages/react-dom/src/shared/ReactDOMFloat.js:24@f732f2ad70f3`
  give the public calls.
  `Source packages/react-dom-bindings/src/shared/crossOriginStrings.js:12@f732f2ad70f3`
  gives the cross-origin value of `preconnect`.
- `Source packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js:27@f732f2ad70f3`
  installs the Flight dispatcher. Line 41 gives a method, and its lines
  46, 65, 91–100, 127, 155, 185 and 212 give the seven keys. Lines 236
  and 257 give option trimming and the image key.
- `Source packages/react-server/src/ReactFlightServer.js:2140@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5848@f732f2ad70f3`
  emit and queue a hint row. Lines 853, 1125, 1129, 1146, 3554 and
  7822 give the hint set, the pending test, request resolution and the
  abortable set. Lines 1000 and 1014 give the tee no-ops. Lines 7896,
  7901, 8065, 8204, 8211, 8286, 8294 and 8323 give the first pass, the
  hint loop, the tail write, the close test and flush scheduling.
- `Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:56@f732f2ad70f3`
  schedule work and begin a view.
- `Source packages/react-server/src/ReactFlightServer.js:2509@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2581@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4799@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4811@f732f2ad70f3`
  render the hint site. Lines 2852, 4631, 7746 and 7868 keep the row
  size.
- `Source packages/react-client/src/ReactFlightClient.js:6211@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6242@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6013@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4405@f732f2ad70f3`
  frame, route and dispatch a hint row.
- `Source packages/react-dom-bindings/src/shared/ReactFlightClientConfigDOM.js:19@f732f2ad70f3`
  calls the client dispatcher.

## Invariants

The proposed correspondence requires completed runs to queue and dispatch exactly `Hcert`, once each
and in order. Hint rows reserve no ID, own no slot and write no
response chunk. The proposed regular-row correspondence preserves push order, with the LLP 0107 observation of `R0` as its decoded target. With the accepting
writable or the byte bound, every hint is dispatched before the first
regular row. Close follows every hint row. At the loop level, under
the byte bound no hint entry samples `false`, every submitted byte is
handed over or staged, and each flush projects to an abstract flush.

## Model

`FlightOrdinaryHints` models the call program, the request hint set,
the hint and regular queues, the flushes of LLP 0135 B2 with only
those two queues nonempty, `drain`, the accepted word and the client.
A program has `NCalls` calls, and `Repeats` names the calls that reuse
an earlier key. `NReg` regular rows stand for the ordinary run, each
with its own reservation. Host results are free unless `Accepting`
holds. With `Short` the hint loop never samples `false` (the byte
bound). `Dollar` and `Late` are outside the family and are used only
by controls. All bounds are constants with their values in the `.cfg`
files. This follows the explicit configuration convention. Explicit configuration binds public contracts,
and this model is not one.

The main profile has four calls with one repeat, three regular rows
and the byte bound. The alt profile has an accepting writable, three
calls with one repeat and three regular rows. The zero profile has no
calls and one regular row. The free profile drops the byte bound and
checks every property except `HintsFirst`. Six witnesses show a
deduplicated call, a late `pipe`, a resumed flush, close, a hint
residue after a stopped hint loop and a regular row before a hint row.
Four controls show that `HintsFirst` fails without both premises,
`NoSlotWrite` fails for a `$` string, `EofComplete` fails for a call
after the last task, and `Completes` fails without fairness. Nine
mutants, two on the alt profile, break one property each.

The model omits bytes, row lengths, the content of rows, the ordinary
walk and decoder, and the dispatcher. B2–B7 and B10 give the
source and flush arguments in prose.
At the recorded bounds, the general argument is prose evidence. Model-checking
evidence covers only the recorded profiles. A broader checked claim
needs a cutoff, and finite acceptance without one needs an explicit
checked-bound ruling for that bound.

`FlightOrdinaryHintsFlush` is the loop-level machine of B10. It has the
same call program and regular rows, with `NRoot` of them queued by the
root render. The render is one locked phase: no flush, `pipe` or
`drain` runs inside it. A flush runs the hint loop and then the regular
loop one entry per step. It tracks the staged count, the sticky flag,
the bytes handed to host writes and the rows submitted so far. It
instantiates `FlightOrdinaryHints` with the B10 map and with `Short`
replaced by the byte bound `ShortHints`, computed from the row lengths.
`Refines` checks that every step is an abstract step or a stutter. Row
lengths are constants, written as `100 * index + bytes` because a
`.cfg` holds no tuple. All bounds are constants in the `.cfg` files,
by the same convention.

The main profile has four calls with one repeat, three regular rows,
two of them from the root render, and `View` 8. Its certified hint
rows have 7 bytes together, so the byte bound holds with no spare
byte. A regular row of 8 bytes fills or overflows the view, and host
results are free. The alt profile has an accepting writable, a direct
certified hint row, so no byte bound, and a direct regular row. The
zero profile has no calls. The free profile has hint rows of 5, 4 and 2
bytes, so the second overflows, and checks every property. Five
witnesses show a regular stop, a staged tail at the end of a flush,
close, a hint stop and a regular row before a hint. Five controls show
that one byte over the bound allows a hint stop, that a staged prefix
of 1 byte breaks `NoHintStop` and of 3 bytes breaks `Refines`, that a
direct first hint row breaks the hint-first order, and that `Completes`
fails without fairness. Nine more mutants, one on the alt profile,
break one property each. The B10 limits apply.

In the main flush profile the certified calls are 1, 2 and 4.
All three are staged, with lengths 2, 3 and 2. This exercises the byte guard of `NoHintStop` and `HintsFirst`
under free host results. The alternate exercises the accepting
disjunct of `HintsFirst`; its direct hint disables `NoHintStop`.
The free-profile ordering witness and the prefix and fairness
controls test separate premises of the projection. They are changes
to the model inputs or steps and supply no React failure replay.

## Rulings

[R-108](0090-flight.explainer.md#r-108) records the exact checked profiles.
The every-size extension remains open.

the surplus-read and late-pipe failures each remain one exact counted FAIL. All-order coverage remains open with no
qualified pass. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the
applicable decisions.

## Verification and completion

At bd1b10d8245d, `pnpm flight hint-owners` checks sixteen ordinary deliveries. A repeated hint and a skipped alias grant violate `OrdinaryGrants`. These are R-129 observations.

1. **Prose derivation.** B2–B7 and B10 with the cited lines and LLPs 0107, 0135
   and 0137.
2. **Regressions.**

   ```sh
   pnpm flight ordinary-hints -- <new report dir>
   ```

   For the `9637fccc` archive, use
   `pnpm exec sh scripts/check-flight-ordinary-hints.sh <new report dir>`
   with the archive's locked dependencies. The standalone cfgs live
   under `scripts/` in that tree.

   For each model the script runs main, alt, zero and free, then its
   witnesses and controls: six and four for `FlightOrdinaryHints`, five
   and five for `FlightOrdinaryHintsFlush`.
   `pnpm check` runs main and alt of both models with the eighteen
   mutants. Run
   `pnpm check llp-refs` and `pnpm check pairing` in the current tree.
   Their archive equivalents are `pnpm check:llp-refs` and
   `pnpm check:pairing`. No runtime, wire or boundary probe is part of
   this LLP.
3. **Gate grading.** Unchanged.
