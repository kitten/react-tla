# Resource hints beside the ordinary Flight DAG

**Type:** Explainer
**Status:** Active
**Systems:** Plan 9 round 3, pinned webpack Node main production transport and client (Q18)

## Intent and status

Prove one reusable source-only result at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Take the certified
main-only production ordinary DAG of
[LLP 0107](0107-flight-ordinary-certificate.explainer.md). Add one
server component that makes a finite program of public `react-dom`
resource-hint calls. B2–B7 derive registration and deduplication,
framing, queue order and priority, slot ownership, writer
independence, service and close. They use the flush cut of
[LLP 0135](0135-flight-flush-cut.explainer.md) and the sampled
capacity of [LLP 0137](0137-flight-sampled-capacity.explainer.md).

The result has two parts. The decoded observation of LLP 0107 does
not change. This is proved, not assumed. The client hint dispatches
are a second, certified observation: in every completed run they are
the certified hint list, each once, in order. The hint-before-model
order needs one of two local premises (B5). The family excludes hint
strings that begin with `$`, and B9 states the exact open premise for
them. This LLP does not compose hints with the iterator families of
[LLP 0136](0136-flight-rejecting-x-flush.explainer.md) or LLP 0134.
It advances Q62 coverage. It does not close Q62, give a qualified pass
or supply a Q60 cutoff.

## Behaviour

### B1: Fix the family

Prose-only. Use the LLP 0107 ordinary main-only production resource
profile: production, profiling and Flight ledgers off, no debug
destination, no tee, no temporary references, one writable passed to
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
Each of its seven methods resolves the current request. With a request
it computes a key, returns if the request hint set has the key, and
otherwise adds the key and calls `emitHint`
(`Source packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js:41@f732f2ad70f3`,
lines 59, 82, 119, 146, 180 and 204). The key holds the code and the
href. `preconnect` adds the cross-origin value. `preload` adds `as`, or
for an image the source set and sizes
(`Source packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js:257@f732f2ad70f3`).
The other option fields are not in the key. So the first call with a
key sets the emitted model, and a later call with the same key and
other options emits nothing. The model is the href, or a tuple with
the fields that `trimOptions` keeps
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
The root task enters the abortable set when it is created
(`Source packages/react-server/src/ReactFlightServer.js:3554@f732f2ad70f3`)
and leaves it only after its model row is queued
(`Source packages/react-server/src/ReactFlightServer.js:7822@f732f2ad70f3`).
So every call with a new key queues exactly one hint row.

**Certificate.** Let `Hcert` be the list of `(code, model)` of the
calls with a new key, in call order. It is computed from the authored
arguments alone. In every run the hint queue receives exactly
`Hcert`, in order.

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
4. `emitHint` reserves no ID and does not change the pending-chunk
   count. It queues one hint row, calls `completeWork`, which does
   nothing with ledgers off
   (`Source packages/react-server/src/ReactFlightServer.js:7941@f732f2ad70f3`),
   and may schedule one more flush
   (`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`).
   A flush only drains queues.

So the ID counter, the pending-chunk count and every push to the
import, ledger, debug, regular and error queues are the same in both
runs. The base run has none in the import, ledger and debug queues.
The only extra output is the hint queue of B2. The extra scheduled
flush changes when rows are written, not which rows are queued or
their push order.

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
needed. So the client dispatches a prefix of `Hcert`, in order, each
entry once.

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
  `Hcert` alone.

Under either premise, the first flush that submits a regular row
submits all of `Hcert` first. So the client dispatches every hint
before it processes any regular row: before any chunk of the response
resolves, and before any decoded value or renderer input exists.
Without both premises, a hint row can follow the first regular rows.
It is still dispatched before EOF (B7).

### B6: No writer dependency, and the decoded observation is unchanged

TLA tree/l4/flight-wire/FlightOrdinaryHints.tla#RegularFifo

No model row names a hint row, because a hint row has no ID. A hint
row reads no chunk (B4). So it is not a writer and not a reader in
the LLP 0107 rank and installation argument, and it needs no rank-0
premise. After its newline, the row parser, the string decoder and
the chunk map of the response are as they were before the row. Only
the host dispatcher has been called.

Remove the hint rows from a completed word of `R`. The rest is a word
of the base run: the same regular rows in a regular push order of the
base input (B3), with the same IDs and length fields, each once and in
push order (LLP 0135 B3), followed by normal EOF. LLP 0107 needs only
these facts of a word: framing from its resource profile, FIFO
installation before read, normal EOF and service of demand. They do
not depend on flush cuts. So the response state of the client is the
state of the base run on that word. The completed decoded observation
of `R` is the LLP 0107 certified observation of `R0`, with field `h`
present and `null`. The renderer reads only the decoded model, so its
inputs are the same as for `R0`.

### B7: Service and close

TLA tree/l4/flight-wire/FlightOrdinaryHints.tla#CloseAfterHints
TLA tree/l4/flight-wire/FlightOrdinaryHints.tla#EofComplete
TLA tree/l4/flight-wire/FlightOrdinaryHints.tla#Completes

The close test does not count hint rows. It closes only when no
in-loop write returned `false` and every queue is empty (LLP 0135
B3). Every hint row is queued while the root task is pending, which
is before the pending count can reach 0. So close follows every hint
row. A hint row queued before `pipe` waits in the queue, and the
flush in `startFlowing` submits it
(`Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`).

Under the healthy writable premises and the service premises of
LLP 0135, every flush with a nonempty queue submits at least one
entry, and a later `drain` resumes on the same writable (LLP 0135
B6). The LLP 0107 premises give service of the ordinary work. So the
request closes, and the reader receives every accepted byte and then
EOF. The client dispatches every row of `Hcert` before EOF. With B5,
every completed run dispatches exactly `Hcert`, once each, in order.

### B8: Host effects and the designated observations

Prose-only. Keep three things separate:

1. **Decoded observation.** The INV-WIRE completed decoded model and
   the Q63 call outcomes. B6 proves that the hints do not change it.
   This is a proof from B4 and B6, not an assumption that hints are
   unobserved.
2. **Renderer inputs.** The decoded model given to a renderer. It is
   the same as for `R0` (B6).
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
does not discard it. In every completed run it equals `Hcert` (B5,
B7). Its order relative to regular rows is fixed only under a B5
premise. This LLP makes no claim about what a host does with a
dispatch, for example where a Fizz render puts a preload tag in its
HTML. It does not decide whether INV-WIRE includes the dispatch list
or its timing. Q1–Q65 and R-088 are unchanged.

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
  thenables, ledgers (which change request resolution and
  `completeWork`), a debug destination, the tee and its reader
  context, automatic host-element hints, more than one `react-dom`
  copy, and families with imports, symbols, collections or iterators.
- **Client host.** A dispatcher method that throws, or that calls back
  into the same response.

## Boundary contract

**Producer.** LLP 0107 main-only production resource profile and
input admission for `v`, B1 for `R`, `E` and `S`, and admission D.

**Transport.** The healthy writable host premises 1–4, the
configuration, stable binary storage, no-throw and service premises
of the LLP 0135 Boundary contract. The B5 priority claim also needs
the accepting writable or the byte bound.

**Client.** Full FIFO delivery to the public Node client, normal EOF
and service of demand, as in LLP 0107. Each dispatcher method returns
normally, does not throw and runs no code of this response.

**Not covered.** B9.

## Sources

- `Source packages/react-dom/src/ReactDOMReactServer.js:17@f732f2ad70f3`
  and `Source packages/react-dom/src/shared/ReactDOMFloat.js:24@f732f2ad70f3`
  give the public calls.
- `Source packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js:27@f732f2ad70f3`
  installs the Flight dispatcher. Lines 41, 236 and 257 give a method,
  option trimming and the image key.
- `Source packages/react-server/src/ReactFlightServer.js:2140@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5848@f732f2ad70f3`
  emit and queue a hint row. Lines 853, 1125, 1129, 1146, 3554 and
  7822 give the hint set, the pending test, request resolution and the
  abortable set.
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

Every completed run queues and dispatches exactly `Hcert`, once each
and in order. Hint rows reserve no ID, own no slot and write no
response chunk. Regular rows keep their push order, and the decoded
observation is the LLP 0107 observation of `R0`. With the accepting
writable or the byte bound, every hint is dispatched before the first
regular row. Close follows every hint row.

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
files (Q48).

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
walk and decoder, and the dispatcher. The proof is B2–B7. A pass shows
only that the finite profiles satisfy the rules.

## Rulings

Q1–Q65 and R-088 are unchanged. Q64 and Q65 each remain one exact
counted FAIL. Q62 remains open with no qualified pass. The
[decision index](../docs/decisions.md) names the next question.

## Verification and completion

1. **Proof.** B2–B7 with the cited lines and LLPs 0107, 0135 and 0137.
2. **Regressions.**

   ```sh
   sh scripts/check-flight-ordinary-hints.sh <new report dir>
   ```

   The script runs main, alt, zero and free, the six witnesses and the
   four controls. `pnpm check` runs main and alt with the mutants. Run
   `pnpm check:llp-refs` and `pnpm check:pairing` on the exact
   committed archive. No runtime, wire or boundary probe is part of
   this LLP.
3. **Gate grading.** Unchanged.
