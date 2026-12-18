# Surplus next calls on Flight iterators with record yields

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

[LLP 0126](0126-flight-iterator-producer.explainer.md) B4 describes the
successful surplus law of a single-shot iterator: reserved extras get
done with `undefined` at `C`, and later extras take the fast path.
[LLPs 0145](0145-flight-iterator-scalar-return.explainer.md),
[0147](0147-flight-iterator-record-return.explainer.md),
[0148](0148-flight-iterator-long-text-return.explainer.md) and
[0149](0149-flight-iterator-record-long-fields.explainer.md) carry that
law to their returns. The record yield families of
[LLPs 0150](0150-flight-iterator-record-yield.explainer.md),
[0151](0151-flight-iterator-record-yields.explainer.md),
[0152](0152-flight-iterator-record-yields-scalar-return.explainer.md),
[0153](0153-flight-iterator-record-yields-record-return.explainer.md)
and [0154](0154-flight-iterator-record-yields-long-text-return.explainer.md)
leave calls past the terminal ordinal `M + 1` open.

This LLP describes one reusable law for those five families from the
pinned client source at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. The source explanation motivates the outcome law under B1.
The extension to arbitrary finite programs and `M` remains open. B10 adds one
bounded abstract model of the controller and its reader as finite
evidence. B11 composes a client over the dispatched rows with the
producer models of LLPs 0151, 0152 and 0153, and checks a refinement
to the B10 model with calls past `M + 1`. B12 adds the text writer of
LLP 0154 as its own writer kind and composition. It explains the
proposed induction from the record and text compositions to B10.
B13 records historical TLAPS work and two finite step profiles.
Current credit for `SurplusInd` and `SafetyLaws` is limited to the
[R-109](0090-flight.explainer.md#r-109) configurations. B14–B17
describe the candidate split mappings, liveness on their images and
owed-call service. B14 and B17 discuss demand through at least
`M + 1` calls. B15 and B16 discuss settled model sites, including
surplus. The every-size safety, refinement and liveness claims remain
open. B18 rules the exact completed-program bounds.

B1–B9 give the source argument, including delivery under the premises
of [LLP 0141](0141-flight-observation-service.explainer.md) B8.
B10–B13 give the controller, its producer compositions and their
induction. B14–B17 give the candidate split projections and owed
completion, with B17 using the split certificate of LLP 0152.

Current model-checking credit is limited to the profiles identified
in B18 and R-109. The general family correspondence remains open
under all-order coverage, and no cutoff has been established.

## Behaviour

### B1: Fix the families and the premises

Prose-only. Let `F` be one of the families of LLP 0150 B1, LLP 0151 B1,
LLP 0152 B1, LLP 0153 B1 or LLP 0154 B1, with exactly the inputs that
it admits. Let `M` be its number of items. For LLP 0150, `M = n + 1 + q`.
The terminal ordinal is `M + 1`. The **return writer** is the chunk
`U` of LLPs 0152–0154, with the return definitions of LLP 0153 and the
text chunk `U + 1` of LLP 0154. LLPs 0150 and 0151 have no return
writer: their `C` is empty. The **writer kind** is none (LLPs 0150 and
0151), plain (LLP 0152), record (LLP 0153) or text (LLP 0154). Only
the record writer makes an object `o` when chunk `U` initializes
(LLP 0153 B4). The plain and text writers give a value that is not an
object (LLP 0152 B4, LLP 0154 B4).

The premises are these. Each is used where it is named.

- **P1, source and producer.** The pinned production client, and the
  producer, transport and service premises of `F`. They give the
  regular word of `F`, and the client dispatches its rows in order,
  each once. The `M` item rows at the stream ID come before `s:C`, and
  no row at the stream ID comes after it (LLP 0151 B3 and B5,
  LLP 0152–0154 B3 and B5).
- **P2, one reader.** The stream chunk holds the one iterator that
  `startAsyncIterable` makes for `x`. Its async-iterator method returns
  the iterator itself
  (`Source packages/react-client/src/ReactFlightClient.js:4077@f732f2ad70f3`).
  So every call of `next` uses one read index
  (`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
- **P3, calls.** Each call is `next()` with no argument or with
  `undefined`. Another argument throws before any state change. The
  program does not write the iterator, its `next`, a chunk or the
  buffer. It uses only `next` and `then`, and the methods of
  `Promise.prototype` that call `then` (LLP 0141 B1).
- **P4, no reentrant input.** No program step and no callback gives
  bytes to the response, ends it or reports an error to it while a
  client step is running. Calls of `next` and `then` can be reentrant
  (B7). Input cannot.
- **P5, representation.** The designated prefix fits in an array:
  `M + 1 ≤ 2^32 - 1`. Each call that appends a reservation at index
  `L` while the controller is open needs `L + 1 ≤ 2^32 - 1`. These are
  the two conditions of LLP 0126 B4. Neither follows from the other or
  from the ID bound of `F`. Host allocation of each chunk and object
  succeeds.
- **P6, normal service.** For B7 and B8: the domain of LLP 0141 B6.
  Every function that the client calls returns normally (NT), the
  program is finite, and every cell is in an admitted state.
- **P7, host.** For a path-N registration only: H1–H3 of LLP 0141 B7.
- **P8, program.** For B9: the consumer program is fixed before the
  schedule, as in the Boundary contract of `F`. Which call or `then`
  it makes next depends only on the outcomes that it has observed. It
  does not depend on timing, row dispatch, EOF or host hint effects.

The source facts are those of the production client. The development
wrapper of `then` is outside this LLP (LLP 0141 B3).

### B2: The index equations while the controller is open

Prose-only. Let `w` be the number of item rows that the client has
dispatched, `d` the number of calls of `next`, and `L` the buffer
length. The **open equations** at a step boundary before the dispatch
of `s:C` are:

1. the write index is `w`, the read index is `d`, and `L = max(w, d)`;
2. the cells `0, …, w - 1` hold the items `1, …, w`;
3. each cell `w, …, L - 1` is a `PENDING` chunk that a call made.

They hold at the start. A text item row calls `enqueueValue`
(`Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`).
A record item row calls `enqueueModel` (LLP 0151 B4). Each appends at
index `w` when `w = L`, and otherwise fills the cell at `w`. Then it
increments the write index
(`Source packages/react-client/src/ReactFlightClient.js:4133@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4150@f732f2ad70f3`).
An append needs `w + 1 ≤ M + 1`, which P5 gives. A record fill calls
`resolveModelChunk` on the cell
(`Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`).
By item 3 and P3 that cell is `PENDING`: only a call made it, and a
production `then` on a `PENDING` cell only appends to its lists
(`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
So `resolveModelChunk` takes its pending branch and does not pass the
row to the controller again
(`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).

A call with `d < L` returns cell `d` and increments the read index. A
call with `d = L` appends a new `PENDING` cell at index `d` and then
returns it
(`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
P5 makes that append a real array element. The new cell has no
listener. In production, making a pending chunk changes no counter
(`Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`).

The cases explain candidate preservation of the equations across
item kinds, listeners and row or call orders. B7 describes the separate
reentrant cases inside a fill.

### B3: The terminal at M + 1 and the close loop

Prose-only. By P1 the client dispatches `s:C` after the `M` item rows.
So at that step `w = M`. Let `d_C` be the number of calls before it.
By B2, `L = max(M, d_C)`. `s:C` reaches `stopStream` and `close`, with
`"$undefined"` for LLPs 0150 and 0151 and `"$U"` for LLPs 0152–0154
(`Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`).

`close` does these steps in this order
(`Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`):

1. It sets the `closed` latch.
2. It writes the terminal cell at index `M`, which is ordinal `M + 1`.
   It appends a new recipe when `L = M`. Otherwise it resolves the
   reserved cell at `M`, which is `PENDING` as in B2
   (`Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`).
3. It increments the write index to `M + 1`
   (`Source packages/react-client/src/ReactFlightClient.js:4171@f732f2ad70f3`).
4. While the write index is less than the buffer length, it increments
   the write index and then resolves the cell that it passed with the
   done JSON `{"done":true,"value":"$undefined"}`
   (`Source packages/react-client/src/ReactFlightClient.js:4176@f732f2ad70f3`).

After step 1 no call appends a cell, because a call appends only when
the latch is not set (B4). The client dispatches no later row at the
stream ID (P1), and a second `close` returns at the latch. So the
buffer length is `max(M + 1, d_C)` from step 2 on, and it does not
change again. The loop of step 4 resolves exactly the cells
`M + 1, …, d_C - 1`, once each, in increasing index order. These are
the **reserved extras**: the calls of ordinals `M + 2, …, d_C` that
came before `s:C`. Each one is `PENDING` when the loop reaches it,
because only a call made it and only `then` touched it. The
payload `"$U"` is written only at index `M`. The loop writes only
`"$undefined"`.

The normal EOF sweep after `s:C` visits only the entries of
`response._chunks`. No iterator cell is one of them, and the
controller returns at its latch
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
LLP 0151 B13 fact 5). So EOF changes no cell of this LLP. This law
needs the dispatch of `s:C`. EOF without it is an error path, and this
LLP does not cover it.

### B4: The fast path at the closed boundary

Prose-only. After the latch, a call with read index `d < L` returns
cell `d` and increments the read index. A call with `d = L` returns a
new `INITIALIZED` chunk with the new result object
`{done: true, value: undefined}`. It does not append a cell, and it
does not change the read index
(`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).

So after the latch the read index is at most `L`, and once it is `L`
every later call takes the fast path. This holds for any number of
later calls. They need no representation premise, only allocation.
A fast-path chunk has no backing cell, is not an entry of
`response._chunks`, and reads no chunk. Name a fast-path call by its
invocation ordinal `k`. Then `k > L ≥ M + 1`, so `k ≥ M + 2`.

### B5: The outcome law

Prose-only. **Cursor after the latch.** Let `d_C` be the read index
when the dispatch of `s:C` sets the latch, and let `L_C = max(M + 1, d_C)`.
Under P1–P5, at every point after the latch where a call can run:

1. the buffer length is `L_C`, and it does not change again;
2. if the read index `d` is at least `M + 1`, then `d = L_C`;
3. if `d ≤ M`, then `d < L_C`. In particular, if `d = M`, the next
   call is the terminal call and reads the terminal cell.

*Explanation.* At the latch `w = M` (B3), so `L = max(M, d_C)` by B2. `close`
sets the latch and then writes the terminal cell at index `M`, with
no function of the program between the two steps. The write either
makes a new recipe or resolves the reserved cell at `M`
(`Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`).
Making the recipe calls no program function. A wake of the reserved
cell runs after the write. So every call after the latch sees the
terminal cell and the length `L_C`, which B3 keeps fixed. That is
item 1. The read index only grows, so `d ≥ d_C`. After the latch it
is at most `L_C` (B4). If `d ≥ M + 1`, then `d ≥ max(M + 1, d_C) = L_C`,
so `d = L_C`. That is item 2. If `d ≤ M`, then `d < M + 1 ≤ L_C`. That
is item 3.

So every cell past index `M` is a reservation that a call before the
latch appended, and that same call moved the read index past it (B2).
Each reserved extra is made and taken by one call before `s:C`. A call
at or after the latch never gets a reserved extra. When it is a
surplus call, its read index is at least `M + 1`, so it takes the fast
path. This holds for a call after EOF and for a reentrant call inside
the dispatch of `s:C` (B7).

**The outcome law.** Under P1–P5, the call with invocation ordinal `k`
gets this site:

- `k ≤ M`: the cell of item `k`;
- `k = M + 1`: the terminal cell;
- `k ≥ M + 2`: the reserved extra at index `k - 1` if the call came
  before the latch, and a fast-path chunk if it came at or after the
  latch.

*Explanation.* By B2 and B4 the read index before the call is `k - 1`, or
the call takes the fast path. A call that is not on the fast path gets
index `k - 1`, by a read or an append. By B2 and B3, index `k - 1 < M`
is item `k`, index `M` is the terminal cell, and every index past `M`
is a reserved extra, because no step appends after the latch. A
fast-path call has `k ≥ M + 2` (B4). For `k ≥ M + 2`, a call before
the latch is not on the fast path, because the latch is not set. A
call at or after the latch has read index `k - 1 ≥ M + 1`, so it takes
the fast path by item 2 of the cursor lemma.

So a call never gets the terminal cell or an item cell by its timing.
Its ordinal decides its role. The outcome of each site is fixed once
it settles:

- an item cell: the outcome that `F` derives, by LLP 0150 B4 or
  LLP 0151 B4;
- the terminal cell: `done` with the return value that `F` derives,
  `undefined` for LLPs 0150 and 0151 (LLP 0151 B13) and the value of
  LLP 0152–0154 B4;
- a reserved extra or a fast-path chunk: `done` with the value
  `undefined`.

A reserved extra initializes once. That happens in the loop if it has
a resolve listener, and otherwise at its first `then`
(`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
`initializeModelChunk` parses the done JSON
(`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`).
The member `"$undefined"` goes to `parseModelString`, and its case `u`
returns `undefined` with no chunk read
(`Source packages/react-client/src/ReactFlightClient.js:3243@f732f2ad70f3`).
`reviveModel` deletes a member whose value is `undefined`
(`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
No reference is read, so no handler is made, and the cell becomes
`INITIALIZED` with a new object `{done: true}`. So premise S3 of
LLP 0141 B8 for a reserved extra is derived, not assumed.

**Wrapper shape.** A reserved extra and the terminal of LLPs 0150 and
0151 give `{done: true}` with no own `value` member. A fast-path call
gives `{done: true, value: undefined}` with an own `value` member. With
the unmodified intrinsics of LLP 0145 B1, reading `value` gives
`undefined` from both. Whether a surplus call gets a reserved extra or
the fast path depends only on whether it comes before the latch, so on
the schedule. The two differ only in the shape of the iterator-result
wrapper. LLP 0126 B1 says that iterator-result wrappers are not named
allocations, and LLP 0145 B4 says that their object shapes are not
part of the observation. This LLP applies those two statements as they
stand. It does not use R-087 for the wrapper, and it adds no ruling.

### B6: Distinct objects, identity and role separation

Prose-only. Under P1–P5:

1. **Distinct sites.** Two calls never share a chunk. A call that is
   not on the fast path gets its own index (B5), and each fast-path
   call makes a new chunk. So two surplus sites never alias, unlike the
   readers of a repeatable `X` (LLP 0130 B4).
2. **Distinct objects.** Each reserved extra makes one new object, by
   its own parse. Each fast-path call makes one new object. No surplus
   object is an item value `oi`, the terminal object `o` of LLP 0153, a
   result object of another site or a value of the root record.
3. **Only the terminal reads the return writer.** The reference to `U`
   is only in the payload of `s:C`, and `close` writes that payload
   only into the cell at index `M` (B3). The loop and the fast path
   write no reference. A surplus site reads no chunk: not `U`, not a
   return definition, not an item definition and not an item cell. So
   chunk `U` is read only in the initialization of the terminal cell,
   as LLP 0152–0154 B4 state, also when surplus calls are made.
4. **Role separation.** An item cell reads only its own definitions
   (LLP 0151 B4). The terminal cell reads only chunk `U` and, through
   it, the return definitions (LLP 0152–0154 B4). A surplus site reads
   nothing. These sets do not overlap. So a surplus call adds no
   dependency, no listener and no read to an item cell or to the
   return writer. It does not change when `U` initializes, or which
   object is `o`.
5. **Creation order.** A surplus object can be made before or after
   `o` and each `oi`. That depends on when the program attaches `then`
   (LLP 0153 B4). This LLP claims no creation order.

### B7: Reentrant calls and independently attached listeners

Prose-only. Assume P1–P6. A function that the client calls can call
`next` and `then` again. The program can attach `then` to any site at
any time, or never. Three kinds of client step run functions of the
program.

**Item fills.** A record row that fills a reserved cell with a resolve
listener initializes the cell at once. Its parse reads only its own
definitions, which are initialized before its row (LLP 0151 B4). Then
the step wakes the resolve list in order
(`Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
A text row that fills a reserved cell wakes its list in the same way.
During the wake the write index is still the filled index `w`. The call
that reserved that cell already moved the read index past `w`. So a
reentrant call gets an index after `w`. While the controller is open,
it can append under P5. It never gets cell `w`, and it does not change
the write index or remove a cell. When the wake returns, the fill
increments the write index, and the open equations of B2 hold with the
larger `d`.

**The terminal.** The latch is set before the terminal write (B3). If
the terminal cell has a resolve listener, its initialization reads
chunk `U` for LLPs 0152–0154 (LLP 0152–0154 B4), and then its list
wakes. During that wake the write index is still `M`. A listener
needs a `then` on a chunk that a call returned, and a cell that
`close` appends has no listener. So a call before the latch reserved
the terminal cell, and `d_C ≥ M + 1`. By the cursor lemma of B5 the read
index equals the buffer length. So a reentrant call takes the fast
path. It gets no reserved extra, and it changes no cell, index or
buffer length. No call appends after the latch. So the loop starts at
`M + 1` and resolves the same cells as without the call.

**The close loop.** The loop increments the write index before it
resolves each extra (B3 step 4). During the wake of extra `j` the write
index is `j + 1`. A reserved extra exists only when `d_C ≥ M + 2`, so
by the cursor lemma of B5 the read index equals the buffer length. A
reentrant call takes the fast path. It never gets a later reserved
extra: a call before the latch already holds each of them. A `then`
on a later extra, through the site of that earlier call, appends to
its list, and the loop reaches that extra later with done/`undefined`.
Neither changes the buffer length, the write index or a cell that the
loop has passed. So the loop resolves each reserved extra exactly once,
in index order. By NT and a finite program each wake returns, so the
loop reaches the end (LLP 0141 B5).

**Late attachment.** A `then` on a written cell with no resolve
listener initializes it at that `then` (LLP 0141 B3). For an item cell
the parse reads only its own definitions, which stay initialized. For
the terminal cell it reads chunk `U`, which is resolved or initialized
after `s:C`. For a reserved extra it reads nothing. So the outcome of
each site is the outcome of B5, whether its listener was attached
before its row, during a wake or after EOF. A `then` with only a
reject function adds no resolve listener. So a cell with only such
registrations initializes lazily, as LLP 0153 B4 states. Under S3 of
B5 its dropped reject function was not the matching function.

The source cases motivate extending the B5 outcome law to reentrant
calls under P1–P6, with one write and at most one settlement per cell.
The extension beyond the configured checks remains open. This
covers synchronous demand from listeners that return. It does not cover
a listener that throws, reentrant input (P4) or a write to client state
(P3).

### B8: Delivery only under the premises of LLP 0141 B8

Prose-only. Take a registration on a surplus site under P1–P6, and
P7 for path N. The premises of LLP 0141 B8 hold for that site:

- **S1.** A fast-path chunk is settled at the call. A reserved extra
  becomes a recipe in the loop of `close` (B3), after the dispatch of
  `s:C` that P1 gives.
- **S2.** No cell of `F` is `HALTED`: `F` has no halt path.
- **S3.** Derived in B5: the done JSON has no dependency.
- **NT, finite program, admitted states.** P6.

The proposed delivery correspondence uses LLP 0141 B8 to require at
most one matching notification with done/`undefined`, exactly one
for path N or a present path-D resolve function, and none for a
reject-only attachment.

The proposed order follows the cases of LLP 0141 B9. In particular, the loop
handles the extras in increasing index order, and all functions of one
extra return before the next extra is resolved. No other callback
order is claimed: not between surplus sites and designated sites, not
between path D and path N, and not between calls. Without the
premises of LLP 0141 B8 this LLP claims no delivery.

### B9: Observation equality and limits

Prose-only. **Equality.** Take an input of `F` and two completing
schedules with any byte partition, any interleaving of row dispatch
with calls and attachments, any reentrant demand of B7 and EOF at any
time after `s:C`. Assume P1–P8 in both. By B5 the site and outcome of
each call depend only on its invocation ordinal. By P8 the program
then makes the same calls, in the same order, in both schedules, by
induction on the calls. The proposed comparison requires equal outcomes of every serviced
`next()`, including surplus calls, under the wrapper projection of B5.
The finite checks and separately recorded programs give only their
stated bounds on this part of the post-rejection service observation for `F`. It changes no other part of the observation, and it changes
no post-rejection service, surplus-read failure or late-pipe failure result.

**The models stay bounded.** `FlightYieldDemand` of LLP 0151 B12–B13
and the demand and split models of LLP 0153 B11–B14 have no call past
`NItems + 1`. Their checks and prose arguments are unchanged. They do not
model the loop of `close`, the fast path or a surplus listener. The
prose in B2–B9 explains the proposed surplus law of `F`. Its
every-size scope remains open. The model of B10 is a finite check of an abstract client, not
a model theorem about these models. B11 replaces their bounded client
with the client of B10 over the same producer steps; it does not
refine their client to it. B12 lists how the clients differ.

**Limits.** This LLP does not cover:

- Rejecting X, other rejections, the error path of the controller,
  EOF or abort before `s:C`, halt, cancellation and stopped paths;
- a listener that throws, reentrant input, an argument to `next`, a
  write to client state, or more than one reader of a single-shot
  handle;
- the development client, profiling, debug rows, ledgers in use and
  the tee;
- inputs that `F` excludes, malformed inputs, other lanes, security,
  and every gap of LLP 0150 B10, LLP 0151 B10 and LLP 0152–0154 B10
  other than surplus calls;
- callback order beyond LLP 0141 B9, and delivery without its B8
  premises;
- a time bound, concrete reachability of a schedule, a cutoff or
  a pass for all arrival orders.

### B10: A bounded model of the controller and its reader

TLA tree/l4/flight-wire/FlightSurplusNext.tla#CursorLaw
TLA tree/l4/flight-wire/FlightSurplusNext.tla#SharpCursor
TLA tree/l4/flight-wire/FlightSurplusNext.tla#SurplusSplit
TLA tree/l4/flight-wire/FlightSurplusNext.tla#OutcomeLaw
TLA tree/l4/flight-wire/FlightSurplusNext.tla#OnlyTerminalReadsWriter
TLA tree/l4/flight-wire/FlightSurplusNext.tla#DistinctSites
TLA tree/l4/flight-wire/FlightSurplusNext.tla#WriterObject
TLA tree/l4/flight-wire/FlightSurplusNext.tla#WriteOnce
TLA tree/l4/flight-wire/FlightSurplusNext.tla#WakeReady
TLA tree/l4/flight-wire/FlightSurplusNext.tla#CloseMicrostep
TLA tree/l4/flight-wire/FlightSurplusNext.tla#ExcludeWitness

**Model.** `FlightSurplusNext` models the client side of B2–B7 for one
family profile: the buffer, the write index, the read index, the
latch, the return writer chunk `U` and the result site of each call by
program ordinal. A cell has its state, its payload, a resolve-listener
flag, the step that made it, the chunks that its parse read and its
object. The rows are an abstract word that meets P1: the `M` item rows
in order, the row of `U` at any point before `C`, then `C`. `Recs`
names the record items; the other items are texts. `Ret` is the writer
kind of B1: `"none"` for LLPs 0150–0151, `"plain"` for LLP 0152,
`"ref"` for LLP 0153, where `U` reads its return definitions and makes
the object `o` (`uObj`), and `"text"` for LLP 0154, where `U` reads
its text chunk and makes no object.
`RefHasDefs` selects whether the record writer reads return definitions
in addition to `U`. The two B10 profiles set it to true. A zero-field
record can allocate `o` while reading only `U` (B11 and B18).

The program is any program of at most `K` calls of `next()` and
modeled first attachments of resolve functions at their sites.
Further resolve attachments that leave the cell state unchanged are
represented by stutters. The scheduler can choose the call and
attachment steps as it goes, including those of a fixed program of P8
at these bounds. Program
code runs between client steps or inside a wake (`ProgramRuns`). A
controller write to a cell with a resolve listener starts a **wake**.
The program can call `next` and `then` during the wake, and the
controller step ends only when the wake ends. As in the source, an
item row and the terminal write move the write index after the wake,
and the loop moves it before the write. `close` sets the latch and
writes the terminal in one step, because no program function runs
between the two (B5). From the latch until the loop ends, no program
code runs outside a wake: the loop turns follow each other and the
end of the terminal wake with no program step between them (B3 step 4).
Each call records whether the latch was set, whether a wake ran and of
which cell, and whether close had finished. A text row initializes its cell at once. A
record cell, the terminal and an extra initialize at the write when a
listener waits, and otherwise at the first `then`. A `then` on the
terminal reads `U`.

**Properties.** `CursorLaw` gives the program ordinal and the cursor:
equal while open, and from the latch the cursor is the smaller of the
ordinal and the buffer length, so the fast path does not move the
cursor. It also gives the open equations of B2. `SharpCursor` is the
cursor lemma of B5. `SurplusSplit` says that every cell past `M` was
reserved before the latch at the index of its call's ordinal minus
one, and that each surplus call after the latch takes the fast path.
`OutcomeLaw` is the outcome law of B5. `OnlyTerminalReadsWriter` is
B6 items 3 and 4. `DistinctSites` is B6 items 1 and 2, with `o` among
the objects. `WriterObject` says that only the record writer makes `o`,
once, in the initialization of the terminal cell, and that the other
writer kinds make no object for `U`. `WriteOnce`
says that each cell is written once, in write-index order, so the
close loop resolves each reserved extra once (B3 and B7). `WakeReady`
says that a wake runs on an initialized cell with a resolve listener:
an item row or the terminal at the write index, with the index move
still owed, or the extra that the loop has passed. `CloseMicrostep`
says that a call at or after the latch runs inside the wake of the
terminal or of an extra, or after close has finished, never between
the microsteps of close.

**Profiles.** The tree configuration has a record item and a text
item, `Ret = "ref"` and `K = 6`, so three surplus calls. It has
143,680 distinct states. The alternate configuration has one record
item, `Ret = "none"` and `K = 4`, with 2,312 distinct states. Neither
has `Ret = "plain"` or `Ret = "text"`. The plain writer of LLP 0152 is
checked only through the producer composition of B11
(`FlightSurplusReturn`), and the text writer of LLP 0154 only through
that of B12 (`FlightSurplusTextReturn`).

**Witnesses.** Each witness mutant makes `ExcludeWitness` exclude one
state, and the checker reaches it in both configurations: a reserved
extra that the close loop wakes (early), a terminal call after the
latch with `d = M` (terminal), a fast-path call made after close
finished (late), a fast-path call from a listener of the terminal
wake (reentrant), and a fast-path call from a listener of an extra
that the loop wakes (loop wake). The call itself records the late and
the wake cases, so a call between the microsteps of close cannot
stand in for either.

**Faults.** Each fault mutant breaks one property. **Advance after
latch**: the fast path moves the cursor (`CursorLaw`, on both
configurations). **Append after latch**: a call at the closed boundary
appends a cell (`SurplusSplit`). **Terminal past reservations**:
`close` appends the terminal instead of writing it at `M`
(`SharpCursor`). **Overwrite terminal**: the loop writes the cell
before the write index, so the terminal (`OutcomeLaw`). **Payload in
extra**: the loop writes the terminal payload (`OnlyTerminalReadsWriter`).
**Fast path reuses an object** (`DistinctSites`). **Record writer
makes no object** (`WriterObject`). **Loop rewrites**:
the loop does not move the write index (`WriteOnce`). **Wake
unready**: a write to a record cell with a listener wakes it without
its initialization (`WakeReady`). **Call between close steps**: `next`
is enabled outside a wake while the loop is still owed
(`CloseMicrostep`).

**Limits.** B10 checks finite profiles. B13 records historical TLAPS
evidence and the separate finite step checks in R-109. At the checked bounds, the
every-size laws remain open.
The model is a new abstract model. Its rows are an assumed
word; B11 derives that word from producer steps at fixed profiles. No
refinement links the bounded clients of `FlightYieldDemand` or of the
demand and split models of LLP 0153 to it. The link from the model to
the pinned source is the prose of B2–B7. The model does not
cover item definitions as rows, a `then` with only a reject function,
the order or count of notifications (B8), EOF, the observation
equality of B9 or the wrapper shape. It covers no limit of B9.

### B11: Producer compositions

TLA tree/l4/flight-wire/FlightSurplusYield.tla#SurplusRefines
TLA tree/l4/flight-wire/FlightSurplusYield.tla#DispatchReady
TLA tree/l4/flight-wire/FlightSurplusYield.tla#MappedLaws
TLA tree/l4/flight-wire/FlightSurplusYield.tla#ExcludeWitness
TLA tree/l4/flight-wire/FlightSurplusReturn.tla#SurplusRefines
TLA tree/l4/flight-wire/FlightSurplusReturn.tla#DispatchReady
TLA tree/l4/flight-wire/FlightSurplusReturn.tla#MappedLaws
TLA tree/l4/flight-wire/FlightSurplusReturn.tla#ExcludeWitness
TLA tree/l4/flight-wire/FlightSurplusRecordReturn.tla#SurplusRefines
TLA tree/l4/flight-wire/FlightSurplusRecordReturn.tla#DispatchReady
TLA tree/l4/flight-wire/FlightSurplusRecordReturn.tla#MappedLaws
TLA tree/l4/flight-wire/FlightSurplusRecordReturn.tla#WriterObjectMade
TLA tree/l4/flight-wire/FlightSurplusRecordReturn.tla#ExcludeWitness

The stand-alone zero-field record profile in
`tree/l4/flight-wire/manual-configs/FlightSurplusScalarRecordReturn.cfg` checks `ZRel`,
`DispatchReady`, `MappedLaws`, `ScalarTerminal` and `SurplusRefines`
with one record item and a bound of four calls. In this profile the
terminal reads only the writer, and its returned record identity is
distinct from the writer identity. [R-128](0004-conformance-and-verification.explainer.md#r-128)
records the exact passing profile.

**Boundary.** The reusable boundary is the sequence of **dispatched
rows**: the certificate rows of `FlightYieldJobs` that the client has
dispatched, in order. `FlightSurplusClient` is the client of B10 over
that sequence. It reads no producer state. A cell keeps the row that
was written into it and the chunk IDs that its parse read. Its mapping
`SN` derives the payload and the read set of B10 from them, and counts
the dispatched item rows in the sequence, not in the client. Each
composition supplies the sequence as the certificate rows of `dec`:

- `FlightSurplusYield` extends `FlightPublicationBlocks` (LLP 0151,
  no return writer);
- `FlightSurplusReturn` extends `FlightReturnDemand` (LLP 0152, the
  plain writer row);
- `FlightSurplusRecordReturn` extends `FlightRecordReturnDemand`
  through `FlightSurplusRecordRelation` (LLP 0153 with `RetText` false
  and `RetP ≥ 1`, the writer row with return definitions). B12 gives
  the text writer of LLP 0154.

The producer, transport and decoder steps are those of the extended
model. Its own bounded client and consumer do not step: they stay at
their initial state, with `Want = 0` where the model has one. The
program makes at most `Want` or `Calls` calls, past `M + 1` in every
profile. So the row word of P1 is not assumed here. The producer
pushes it, the flushes write it and the decoder reads it, and the
refinement to `FlightSurplusNext` checks it: `Row` needs the next item
in order and an open latch, and `Close` needs all `M` item rows and,
with a writer, the writer row.

**Accepted and dispatched prefixes.** A Read takes the next complete
row from the written chunks: a single chunk, or a pair header with its
content. A header whose content is not yet written is not read. The
read row is appended to `dec`, and the client dispatches it in the
same step. So the read (accepted) row prefix and the dispatched row
prefix are equal in every state. Inside a wake of an item row or the
terminal, the row is dispatched and its write is done, but the write
index move is still owed (`bump`). `CursorLaw` of B10 gives the
effective write index as the number of dispatched item rows while the
controller is open.

**Writer and definitions.** A definition row has its own ID, not the
stream ID. It initializes its chunk and changes no cell of the
iterator. The producer pushes the definitions of a record item in the
block of that item, before its yield row (LLP 0151 B5). The writer
row has the ID of chunk `U`, not the stream ID. It resolves chunk `U`.
One done job pushes the writer row and `C`, after the return
definitions for LLP 0153. A record cell parses its definitions, and
the terminal parses chunk `U` and the references of the writer row,
when the cell initializes: at its write if a listener waits, or at its
first `then`. `DispatchReady` says that every dispatched row is in
the word, each definition is initialized once, and each parse finds
its definitions initialized and chunk `U` resolved.

**Stutters.** These steps map to stutters of `FlightSurplusNext`:
every render, push, flush, pipe, drain and end step, a Read of a hint
row, and the dispatch of the start row, of a definition row and of the
root model row. The root model row gives the iterator to the program,
so no call comes before it. Each item row is `Row`, the writer row is
`URow` and `C` is `Close`. Each program step, loop turn and wake end
is the step of the same name.

**Wake and reentrant boundaries.** A Read is input. It is enabled only
when no client step runs: no wake, and `close` not inside its loop
(P4). Producer and transport steps can run during a wake. They change
no client state. Program steps run between client steps or inside a
wake, as in B10. So a reentrant call or `then` inside an item, a
terminal or a loop wake is a program step of the composition, and a
call after close has finished is one too.

**Properties.** `SurplusRefines` is the refinement to the safety spec
of `FlightSurplusNext`, with `M = NItems`, the record items of the
profile, `Ret` of the family and `K` the call bound. `MappedLaws` is
the conjunction of the B10 laws on the mapped state, so they are
checked at the constants of each composition. `WriterObjectMade` says
that the record composition makes `o` when chunk `U` initializes. The
writer kind is a constant of the client, chosen for the family. The
rows do not carry it: with `RetP = 1`, `CRow` gives the same rows with
and without `RetText`. `ExcludeWitness` is
that of B10. Each of its five witnesses is reached from producer
steps in each default configuration. The alternate yield profile
cannot reach the loop-wake fast path, which needs a fifth call.

**Profiles.** All with one hint call and the byte sizes of the cfg.

| Model | Items | Writer | Calls | Distinct states |
| --- | --- | --- | --- | --- |
| `FlightSurplusYield` | one record | none | 4 | 27,806 |
| `FlightSurplusYield.alt` | a record, then a text | none | 4 | 70,078 |
| `FlightSurplusReturn` | one record | plain | 4 | 40,589 |
| `FlightSurplusRecordReturn` | one record | one return definition | 4 | 50,337 |

The constants of `FlightSurplusYield` map to those of the alternate
configuration of B10. The text writer of LLP 0154 is B12.

**Faults.** **Records as texts**: the mapping names no record item, so
the lazy write of a yield row is not a step of B10 (`SurplusRefines`,
on both yield configurations). **Input in a wake**: a Read does not
wait for the client (`SurplusRefines`). **Definition unrecorded**: a
definition row does not initialize its chunk (`DispatchReady`, yield
and record return). **Writer unresolved**: the writer row does not
resolve chunk `U` (`DispatchReady`). **Terminal appended**: the client
appends the terminal past the reservations (`MappedLaws`). **Wrong
writer**: the mapping names another writer kind (`SurplusRefines` or
`MappedLaws`, and `WriterObjectMade` for the text kind in the record
composition). **Writer references dropped**: the writer row records no
references (`SurplusRelation` of B12, record return). Five witness
mutants for each composition.

**Limits.** This is a check of finite profiles: one or two items,
four calls, one hint call. The every-word claim and a cutoff remain open. The bounded clients of `FlightYieldDemand` and of the
demand and split models of LLP 0153 are replaced, not refined to
`FlightSurplusNext`. Their certificate refinements stay bounded
through `M + 1`, and LLP 0151 B12–B13 and LLP 0153 B11–B14 are not
carried past it. The composition checks safety only: no fairness,
completion of the loop or delivery. It has no EOF step, no `then`
with only a reject function and no split model of LLP 0152. The
premises and limits of each producer model apply. The link from the
client to the pinned source is the prose of B2–B7.

### B12: The text writer and an induction for the record and text compositions

TLA tree/l4/flight-wire/FlightSurplusTextReturn.tla#SurplusRefines
TLA tree/l4/flight-wire/FlightSurplusTextReturn.tla#SurplusRelation
TLA tree/l4/flight-wire/FlightSurplusTextReturn.tla#DispatchReady
TLA tree/l4/flight-wire/FlightSurplusTextReturn.tla#MappedLaws
TLA tree/l4/flight-wire/FlightSurplusTextReturn.tla#TextTerminalOnly
TLA tree/l4/flight-wire/FlightSurplusTextReturn.tla#ExcludeWitness
TLA tree/l4/flight-wire/FlightSurplusRecordReturn.tla#SurplusRelation

This section has three parts. The source part is prose about the pinned
client. The induction is a prose argument about two TLA modules. The finite
part is model checks. No part is a premise of another part.

**Source: the text writer.** LLP 0154 B4 derives the client side of the
done job of LLP 0154. The text pair at `U + 1` initializes its chunk at
its row, with the string `r`. The writer row makes chunk `U` resolved.
Only the initialization of the terminal cell reads chunk `U`, and only
the initialization of chunk `U` reads chunk `U + 1`. That
initialization gives the string `r` and makes no object. So the text
writer kind of B1 has these facts: the terminal cell is the only site
that reads `U` or `U + 1`; at that read the text chunk is initialized
and `U` is resolved; and no object is made for the return value. B6
items 3 and 4 hold for it as for the other kinds. A surplus site reads
no chunk.

**Model: the text writer kind.** In `FlightSurplusNext`, `Ret = "text"`
gives the terminal the read set `{U, tdef}`. Only `Ret = "ref"` makes
`uObj`. In `FlightSurplusClient` the C row reads chunk `U` and the
references of the writer row, and only the client with `Ret = "ref"`
makes `qwobj`. The mapping `SN` names the references of the writer row
`tdef` for the text kind and `rdef` for the record kind.

**Composition.** `FlightSurplusTextReturn` is the composition of B11
over `FlightRecordReturnDemand` with `RetText` and `RetP = 1`, and the
client of the text kind. It extends `FlightSurplusRecordRelation`, as
`FlightSurplusRecordReturn` does. The text pair is a definition row,
so a stutter. The writer row is `URow` and `C` is `Close`.
`TextTerminalOnly` says that no object is made for `U`, and that a cell
that reads the text chunk is the cell at index `M`, holds `C`, and
reads it after the latch, with the text chunk recorded, the writer
references recorded and chunk `U` initialized.

**Proposed induction.** The cases below use a symbolic profile of
`FlightSurplusRecordReturn` or `FlightSurplusTextReturn`: constants
that meet every `ASSUME` of the module and of the modules that it
extends. So `NItems ≥ 1`, `Want = 0`, `Calls` is any natural number,
and `RetP ≥ 1` without `RetText`, or `RetText` with `RetP = 1`. Let `Z` be `ZRel` of `FlightSurplusRecordRelation`. The proposed extension needs these two obligations:

1. Show that `CInit` establishes `Z` and that `CNext` preserves it.
2. Under `SC!SN`, map `CInit` to the `Init` state of
   `FlightSurplusNext` with `M = NItems`, `Recs` the record items,
   `Ret` the writer kind and `K = Calls`. For each `CNext` step under `Z`, identify its candidate `Next` step or stutter.

The case analysis explains the proposed extension of `SurplusRefines`
and `DispatchReady` (C5 of `Z`) beyond the fixed profiles listed below.
It uses the layout and the proposed preservation of R1 and R2 described
in LLP 0153 B13. The every-size refinement remains open.

**Projection direction.** The mapping goes from the composition to
`FlightSurplusNext` only. `SN` reads `drows = CRows(dec)` and the
client variables. It reads no other producer variable and no variable
of the client of `FlightRecordReturnDemand`. The claim does not say
that each behaviour of `FlightSurplusNext` is the image of a behaviour
of the composition, and it gives no fairness of the image. As in
LLP 0153 B13, the guard of each abstract action is shown true only for
a concrete step that happened.

**The relation Z.** Let `m = Len(dec)`.

- R1 and R2: `SRelTransport` and `SRelRead` of LLP 0153 B13. So
  `dec = ⟨1, …, m⟩`, and `m` is at most the number of submitted
  regular entries.
- C1: `qroot` holds exactly when `m ≥ 2`.
- C2: `qdefs` is the set of `DefId(k)` for the item definition entries
  `k ≤ m` and of `RetId(k)` for the return definition entries `k ≤ m`.
- C3: `qwst = "none"` exactly when `m < Writer`. `qwrefs` is `RetIdSet`
  when `m ≥ Writer`, and empty otherwise.
- C4: `qlatch` holds exactly when `m = Done`.
- C5: `qbad` is false.
- C6: the row of each cell is the empty row, the done row of the loop,
  or `CRow(k)` for some `k ≤ m`.

**R1 and R2 carry over.** In LLP 0153 B13, R1 and R2 name only
producer, transport and decoder variables. B13 supplies the candidate initial-state and `JobNext` preservation cases. Those cases use
R1, R2 and the layout lemmas, not the client clause R3. A producer
step of the composition is a `JobNext` step with more conjuncts: a Read
waits for `SC!Idle`, `SC!DispatchStep` constrains only client
variables, and the old client variables do not change. A conjunct only
removes steps. A client step changes no producer variable. The proposed reachability argument for R1 and R2 uses that restriction and the unchanged producer variables. R3 of B13 is not
used: the old client stays at its initial state.

**Base.** In `CInit`, `m = 0`. `QInit` gives no root, no definitions,
`qwst = "none"`, no references, no latch, no bad flag and no cell.
`Writer ≥ 4` and `Done = Writer + 1`. So C1–C6 hold. The image has the
empty buffer, both indexes 0, no latch, no rows, `uSt = "none"`, no
sites, no objects, no wake, no owed move and `uObj = 0`. This is
`Init`.

**Steps that read no row.** A producer, transport or decoder step that
does not append to `dec` takes the `ELSE` branch of `DispatchStep`. So
it changes no client variable, and `drows` does not change. Its image
changes no variable. This covers every render, push, flush, pipe,
drain and end step, and a Read of a hint chunk. C1–C6 depend only on
`dec` and the client variables.

**A Read of a regular row.** By R1 and R2, as in LLP 0153 B13, the
Read appends `k = m + 1`, not 0, and the client dispatches `CRow(k)`.
Before the step `SC!Idle` holds: no wake, and `close` is not inside its
loop. The cases follow L1.

- `k = 1` or `k = 2`: the start row changes nothing. The root model
  row sets `qroot`, which the image does not read. Stutters. C1 holds.
- A definition entry, of an item or of the return: a `T` row. With
  `RetText` the text pair at `U + 1` is such a row. `qdefs` gains its
  ID. By C2 and L2 the ID was not in `qdefs`, so `qbad` stays false.
  The image does not read `qdefs`. A stutter. C2 holds.
- The entry of item `a`, a `V` row or the owner `Y` row: `Row`. The
  latch is not set (C4). No wake runs (`SC!Idle`). By L1 the items
  before `a` have their last entry at most `m`, and the later items
  have theirs past `m + 1`. So `SRows = a - 1 < NItems` before the
  step, and `SRows = a` after it. The payload is `Item(a)`. The cell
  index is `qwi`, which is `wi`. The write is eager in the client
  exactly when it is eager in the model: `V` is `IsText(Item(a))`,
  because `Recs` is the set of record items. An eager `Y` reads its
  references, which are not empty and are the definitions of `a`
  (L1, L5), so its mapped read set is `Reads(Item(a))`. The
  definitions of `a` come before `k`, so they are in `qdefs` (C2), and
  `qbad` stays false. One object is made in each model. `qwst`, `uSt`
  and the writer object do not change. The wake and the index move are
  the same.
- `Writer`: `URow`. The writer kind is not none. `m = Writer - 1`, so
  `qwst = "none"` (C3), which is `uSt`. No latch and no wake. After the
  step `qwst = "resolved"` and `qwrefs = RetIdSet`. C3 holds.
- `Done`: `Close`. No latch (C4) and no wake (`SC!Idle`). Every item
  entry and `Writer` are at most `m` (L1), so `SRows = NItems` and
  `uSt ≠ "none"`. The latch is set, and the C row is written at `qwi`
  with the payload `Term`. The write is eager exactly when the cell has
  a listener, in both models. By C3, `qwst ≠ "none"`. An eager write
  reads `U` and `RetIdSet`. That set is not empty (`RetP ≥ 1`), and its
  IDs are above `U` (L2). So the mapped read set is `{U, rdef}` or
  `{U, tdef}`, which is `Reads(Term)`. `qwst` and `uSt` become
  `"init"`. The client tests `qwst = "resolved"` for the writer object,
  and the model tests `uSt = "resolved"`. `SN` maps `qwst` to `uSt`,
  so both models take the same branch, whichever it is. In that branch
  the record kind makes two objects, the result object and `o`, in both
  models, and otherwise one. The text kind makes one. The return definitions come before `Done`, so
  `RetIdSet ⊆ qdefs` (C2), and `qbad` stays false. A lazy write reads
  nothing and changes neither `qwst` nor the writer object. C4 and C6
  hold.

**Client steps.** They change no producer variable, so `drows` does not
change.

- `QLoop` is `Loop` and `QEndWake` is `EndWake`. Their guards and
  effects are the same under the mapping. The loop writes the done row,
  whose payload is `Undef` and whose parse reads nothing.
- `QCall` is `Call`. Its guard also needs `qroot`, so it implies the
  guard of `Call`. A reservation is made only while the latch is not
  set, so its mark is `"early"` in both models.
- `QThen(k)` is `Then(k)`. A pending cell gets the listener in both. A
  resolved cell initializes. A `Y` row is `CRow(j)` with `j ≤ m` (C6),
  so its definitions are in `qdefs`. The C row is in a cell only when
  `m = Done` (C6), so `qwrefs = RetIdSet ⊆ qdefs` (C2, C3). The read
  set and the objects are as in the `Done` case.

These steps change no clause of C1–C6, except that `qwst` can go from
`"resolved"` to `"init"`, which C3 allows. New cells hold the empty row
or the done row of the loop. The cases explain why these updates are candidates for preserving `Z` and matching the mapped step.

**Text-writer cases of the proposed extension.** For
`FlightSurplusTextReturn`, `qwobj` stays 0: only the record kind sets
it. A cell reads an ID of `RetIdSet` only when its row is the C row: a
`Y` row reads item definition IDs, which are below `U` (L2), and the
other rows read nothing. So `m = Done` (C6), the latch is set (C4),
`RetIdSet ⊆ qdefs` (C2) and `qwrefs = RetIdSet` (C3). The parse of the
C row set `qwst` to `"init"`, and no step resets it. The clause of
`TextTerminalOnly` that the cell is at index `M` is not part of this
claim. B13 describes the proposed transfer of that clause.

**Scope of the proposed safety transfer.** Transferring an invariant of
`FlightSurplusNext` requires both the invariant at the mapped constants
and the refinement. Their every-size transfer remains open. B12
concerns the compositions over `FlightRecordReturnDemand`, and B16
explains the distinct yield and plain-writer cases. Record returns
with `p = 0` are outside the composition's `RetP ≥ 1` assumption:
their terminal would read only `U`, while the record kind of B10 reads
`{U, rdef}`. B2–B7 explain that source case.

**Substitution, not refinement of the older clients.** The compositions
of B11 and B12 replace the client and consumer of
`FlightRecordReturnDemand` once: `Want = 0`, the old client variables
never change, and the client of `FlightSurplusClient` reads the same
`dec`. They do not refine the older clients to `FlightSurplusNext`, and
the older clients do not refine to them. The definitions differ:

- `Consume` attaches a resolve listener at the call and initializes a
  resolved cell at the call. `SCall` and `QCall` attach no listener;
  `SThen` and `QThen` attach it.
- In `Absorb` a write to a waiting cell initializes it in the same
  step. There is no wake, and no program step runs inside it. The
  surplus client starts a wake, allows calls and `then` inside it, and
  a Read waits for `SC!Idle`.
- `Want ≤ NItems + 1` in `FlightRecordReturnDemand`. `Calls` has no
  such bound.
- `alloc` counts the record values and `tobj`. `qobjs` counts every
  result object and `o`.

The two clients use the accepted row prefix. The proposed comparison relies on R2 making `dec` equal to `⟨1, …, m⟩` in both compositions after the same producer steps. This LLP claims no equality of
the outcomes of calls `1, …, M + 1` between the two clients as models.
The outcome law of B5 for those calls is source prose. The cell facts
of LLP 0153 B6 and B11–B13 are about the older clients only.

**Finite evidence.** `SurplusRelation` is `ZRel`. It is checked on the
reachable states of the profiles below, beside `SurplusRefines`,
`DispatchReady` and `MappedLaws`. No one-step check from arbitrary
states of `Z` was run.

| Model | Items | Writer | Calls | Distinct states |
| --- | --- | --- | --- | --- |
| `FlightSurplusRecordReturn` | one record | one return definition | 4 | 50,337 |
| `FlightSurplusTextReturn` | one record | text | 4 | 50,337 |
| `FlightSurplusTextReturn.alt` | a record, then an empty text | text | 4 | 119,438 |

The alternate text profile is the profile of
`FlightRecordReturnDemand.alt.cfg` (LLP 0154 B9) with `Want = 0`. The
five witnesses of B10 are reached from producer steps in the tree text
profile. In the alternate text profile `M = 2`, so a fast path inside
the wake of an extra needs a fifth call, and a run with the loop-wake
witness excluded finds no such state at four calls. The witness
mutants run only on the tree profile.

**Faults.** **Text as plain**: the client names the plain kind
(`SurplusRefines`, on both text profiles). **Text as record**: the
client makes `o` (`TextTerminalOnly`). **Text writer makes an object**
(`MappedLaws`, through `WriterObject`). **Item reads the writer**: a
record cell reads the writer references (`TextTerminalOnly`). **Writer
references dropped** (`SurplusRelation`, alternate text profile).
**Text pair unrecorded**: a definition row does not record its chunk
(`DispatchReady`, alternate text profile). Five witness mutants on the
tree text profile.

**Limits.** The source part has the premises of B1 and LLP 0154 B1. The
induction relates two models. It does not relate the composition to the
pinned client or server, which is the prose of B2–B7, of LLP 0153 B4
and B11 and of LLP 0154 B4. The finite checks cover the three profiles
only. None of the three parts gives completion, delivery, callback
order, EOF, a cutoff or a pass for all arrival orders.

### B13: An induction for the safety laws of B10

TLA tree/l4/flight-wire/FlightSurplusNextInduction.tla#SurplusInd
TLA tree/l4/flight-wire/FlightSurplusNextInduction.tla#SafetyLaws

This section records the historical TLAPS argument on
`FlightSurplusNext` and the separate model check of `SurplusInd`
and `SafetyLaws` at the two finite profiles in
[R-109](0090-flight.explainer.md#r-109).

**Historical theorem scope.** The archived argument took any
`M ∈ Nat`, `Recs ⊆ 1 .. M`, writer kind and `K ∈ Nat` admitted by
`FlightSurplusNext`. It targeted preservation of `J` and the ten
B10 safety laws: `CursorLaw`, `SharpCursor`, `SurplusSplit`,
`OutcomeLaw`, `OnlyTerminalReadsWriter`, `DistinctSites`,
`WriterObject`, `WriteOnce`, `WakeReady` and `CloseMicrostep`.
`ExcludeWitness` is a witness search outside those laws.

**Notation.** `L = Len(buf)`, `n = Len(sites)`, and `w` is the
effective write index `EffW`: `wi + 1` while a row or terminal wake
owes its move (`bump`), else `wi`.

**The invariant J.**

- J0 (type): `buf` and `sites` are sequences of records of the B10
  fields; the indexes and object counts are natural numbers; `rows ≤ M`.
- J1 (indexes, `IndexShape`): `w ≤ L` and `cr ≤ n`. While open,
  `w = rows`, `cr = n` and `L = Max(w, cr)`. From the latch,
  `rows = M`, `M + 1 ≤ w`, `L = Max(M + 1, cr)` and
  `cr = Min(n, L)`.
- J2 (wake, `WakeShape`): with no wake, no move is owed. A wake is a
  cell below `L`. With `bump`, it is `wi` and at most `M`. Without
  `bump`, the latch is set, the wake is `wi - 1` and above `M`.
- J3 (cells, `CellOK`): a cell `c < w` has `wr = 1`, the payload
  `Expected(c)` and the state resolved or initialized. A cell `c ≥ w`
  is a pending reservation with `wr = 0`, no payload and the tag
  `"early"`. An initialized cell has the read set `Reads(pay)` and an
  object in `1 .. objs`. Any other cell reads nothing and has no
  object. A resolved cell has no listener. A text cell is initialized
  if it is written. The tag of a cell below `M` is `"row"` or
  `"early"`, at `M` it is `"close"` or `"early"`, and past `M` it is
  `"early"`. The wake cell is initialized and has a listener.
- J4 (calls, `SiteOK`): call `k ≤ cr` has the cell `k - 1` and no
  object. Call `k > cr` has the cell `-1`, was made after the latch and
  has an object in `1 .. objs`. A call `k ≤ cr` with `k ≥ M + 2` was
  made before the latch. A call records a wake exactly when its wake
  cell is not `-1`. A call made before the latch records no finished
  close and a wake below `M`. A call made from the latch records the
  clause of `CloseMicrostep`.
- J5 (writer, `WriterShape`): with no writer, `uSt = "none"`. With a
  writer and the latch, `uSt ≠ "none"`. `uSt = "init"` exactly when
  there is a writer and the cell at `M` exists and is initialized.
  `uObj` is that cell's object plus one when `Ret = "ref"` and
  `uSt = "init"`, and 0 otherwise.
- J6 (objects, `ObjectShape`): the nonzero objects of the cells, the
  calls and `uObj` are distinct, at most `objs`, and `objs` counts them.

Two facts follow. (a) A controller write (`Row`, `Close`, `Loop`) needs
no wake, so no move is owed (J2), and it writes the cell `c = wi = w`.
That cell is a pending reservation, or `c = L` and the write appends.
(b) Every object that a step makes is `objs + 1` or `objs + 2`, so it
is new (J6).

**Base.** `Init` has no cells or calls, both indexes 0, no latch, no
rows, `uSt = "none"`, no wake, no owed move and no objects. `w = 0`.
Every clause of J holds.

**Row.** Open, no wake, `rows < M`. By J1, `w = rows < M`, so the
payload `Item(rows + 1)` is `Expected(w)`. The write is eager exactly
when the cell had a listener or the item is a text. An eager cell
initializes with `Reads(Item(rows + 1))` and the object `objs + 1`,
and `objs` grows by one. Item payloads do not read `U`. A lazy cell is
resolved with no listener. An appended cell has the tag `"row"`, below
`M`. After the step `w' = w + 1 = rows'`, with or without a wake.
`L' = Max(w', cr)`: if the write appends, `c = L` and `cr ≤ w`, and
otherwise `L = cr > w`. A wake starts exactly at a cell with a
listener, owes the move and is at `wi' = c < M`. The cell at `M` is
still pending or absent, so `uSt ≠ "init"` by J5 before and after.

**URow.** A writer, `uSt = "none"`, open, no wake. Only `uSt` changes,
to `"resolved"`. The latch is not set, and the cell at `M` is not
initialized, since `w ≤ M` while open. J5 holds.

**Close.** Open, no wake, `rows = M`, and with a writer
`uSt ≠ "none"`. So `w = wi = M`, and `Term = Expected(M)` is written
at `M`. `L' = Max(M + 1, cr)` as in Row, `w' = M + 1`, and
`cr = n ≤ L'`, so `cr = Min(n, L')`. The write is eager exactly when
the cell had a listener. Then the cell reads `Reads(Term)` and gets
`objs + 1`. With a writer, `uSt` was not `"none"` (guard) and not
`"init"` (J5, the cell at `M` was pending), so it was `"resolved"`. It
becomes `"init"`. With `Ret = "ref"`, `uObj' = objs + 2`, which is the
cell's object plus one, and `objs` grows by two; with the other kinds
`uObj` stays 0 and `objs` grows by one. A lazy write leaves `uSt` and
`uObj`, and the cell is resolved with no listener. A wake is at
`wi' = M` and owes the move. An appended cell has the tag `"close"`.

**Loop.** Latch, no wake, `wi < L`. So `w = wi ≥ M + 1`, and the cell
`wi` is a pending reservation past `M`. It gets `Undef =
Expected(wi)`. `wi' = wi + 1` with no owed move, so `w' = w + 1 ≤ L`.
`L`, `cr` and `n` do not change. An eager cell reads `Reads(Undef) =
{}` and gets `objs + 1`. A wake is `wi' - 1 > M` with no owed move.

**EndWake.** The wake ends and an owed move is made, so `w` does not
change. Nothing else changes.

**Call.** At most `K - 1` calls so far, and `ProgramRuns`. The new call
is `k = n + 1`.

- Open, `cr = L`: a pending reservation is appended at `L ≥ w` with
  the tag `"early"`. `cr = n`, so the call has the cell `cr = k - 1`,
  and `cr' = k = n'`. `L' = cr' = Max(w, cr')`.
- Open, `cr < L`: `L = Max(w, cr)`, so `L = w ≥ cr + 1`. The call has
  the cell `cr = k - 1`, and `cr' = n'` with `L = Max(w, cr')`.
- In both open cases the call is made before the latch and records no
  finished close. A wake while open owes the move and is
  `wi = w - 1 = rows - 1 < M`.
- Latch, `cr < L`: `cr = Min(n, L) < L` gives `cr = n`, and
  `L = Max(M + 1, cr) > cr` gives `L = M + 1`. So `k = cr + 1 ≤ M + 1`,
  the call has the cell `k - 1`, `cr' = k = Min(n', L)` and
  `L = Max(M + 1, cr')`. The clause on calls `k ≥ M + 2` does not
  apply.
- Latch, `cr = L`: the fast path. `cr = Min(n, L) = L` gives `n ≥ L`.
  The call has the cell `-1` and the new object `objs + 1`, and `objs`
  grows by one. `cr` does not change, and `Min(n', L) = L = cr`.
- In both latched cases `ProgramRuns` gives a wake or `wi = L`. With a
  wake that owes its move, J2 and J1 give `wake = wi ≤ M` and
  `wi + 1 ≥ M + 1`, so the wake is `M`. A loop wake is above `M`.
  Close has not finished, since a wake runs. With no wake no move is
  owed, so `w = wi = L` and close has finished. This is the clause of
  `CloseMicrostep`.

No other variable changes. The old calls do not change. The bounds on
their objects hold, since `objs` does not shrink.

**Then.** `Then(k)` needs `ProgramRuns` and a call `k` with a cell, so
`k ≤ cr` (J4) and the cell `c = k - 1 < L`.

- Eager attachment: a pending cell with no listener gets one. It is a
  reservation `c ≥ w` (J3). Only `lis` changes.
- Lazy attachment: a resolved cell, so `c < w`, with no listener,
  initializes with `Reads(Expected(c))` and `objs + 1`. If `c ≠ M` the
  payload is an item or `Undef` and does not read `U`. If `c = M`, the
  latch is set (`w > M`, and `w ≤ M` while open). With a writer, `uSt`
  is `"resolved"` as in Close, and the writer facts follow as in the
  eager Close case.
- A `then` on an initialized cell or on a pending cell with a listener
  is not a step.

**Stutters.** A step that changes no variable keeps `J`.

**Historical derivation of the laws from J.**

- `CursorLaw`: J1, and J3 for the pending cells past `w`.
- `SharpCursor`: from the latch `L = Max(M + 1, cr)` (J1).
- `SurplusSplit`: cells past `M` have the tag `"early"` (J3). Take a
  call `k ≥ M + 2`. If it was made before the latch, it is not a fast
  path (J4), so `k ≤ cr` and its cell is `k - 1`. If it was made from
  the latch, J4 rules out `k ≤ cr`, so its cell is `-1`.
- `OutcomeLaw`: each payload is `None` or `Expected(c)` (J3). A call
  `k ≤ cr` has the cell `k - 1`. A call `k > cr` means `n > cr`, so the
  latch is set (J1 while open gives `cr = n`), `cr = L ≥ M + 1`, and
  `k ≥ M + 2`. Its outcome `Undef` is `Expected(k - 1)`. A read
  outcome is the payload of an initialized, so written, cell `k - 1`.
- `OnlyTerminalReadsWriter`: a nonempty read set is `Reads` of the
  payload of a written cell (J3). Only `Term = Expected(M)` reads `U`,
  and only cell `M` holds `Term`. If cell `M` reads `U`, there is a
  writer and the cell is initialized, so `uSt = "init"` (J5). `Reads`
  of `Item(c + 1)` is at most `<<"def", c + 1>>`, and `Reads(Undef)`
  is empty.
- `DistinctSites`: calls with cells have the distinct cells `k - 1`
  (J4), and the objects are distinct (J6).
- `WriterObject`: J5. With `uSt = "init"`, the object of cell `M` is
  at least 1, so `uObj ≠ 0`.
- `WriteOnce`: by J3, `wr = 1` exactly for `c < w`, and `wr ≤ 1`. With
  an owed move, `w = wi + 1` and the wake is `wi` (J2).
- `WakeReady`: J2, with the wake clause of J3.
- `CloseMicrostep`: J4.

**Coverage of the actions.** The cases are every disjunct of `Next`:
row and writer row, close, each loop turn, a wake end, a reservation, a
read before and after the latch, the fresh fast path, and an eager or
lazy `then`, with program steps inside a row, terminal or loop wake.
The writer kind enters only through `Reads(Term)`, `MakesObj` and J5,
so the plain and text kinds make no object for `U`, and the record kind
makes exactly one.

**Proposed transfer from B12.** If the open refinement from B12 and the
ten abstract safety laws extend to arbitrary record and text profiles,
the image of each reachable composition state would satisfy the
following properties:

- `MappedLaws`, which is the ten laws on the image;
- `WriterObjectMade` of the record composition: `SN` maps `qwst` to
  `uSt` and `qwobj` to `uObj`, and `WriterObject` gives `uObj ≠ 0`
  when `uSt = "init"`;
- `TextTerminalOnly` of the text composition. B12 shows that a cell
  that reads an ID of `RetIdSet` holds the C row, so its mapped payload
  is `Term`, and gives the other clauses. `OutcomeLaw` on the image
  then puts the cell at index `M`, so it is cell `NItems + 1` of
  `qbuf`.

**What it does not carry.** `ExcludeWitness` is not a law, and the
witnesses stay finite checks. B16 explains the proposed transfer of the laws to
`FlightSurplusYield` and `FlightSurplusReturn`. A record return with `p = 0` is not an
admitted profile of the record composition. The bounded clients of
`FlightYieldDemand` and of the demand and split models of LLPs 0151
and 0153 are not linked to `FlightSurplusNext`. The results are about
models. The link to the pinned client is the prose of B2–B7. There is
no liveness, completion, delivery or callback order, no source
refinement, no TLAPS proof and no cutoff.

**Step check.** `FlightSurplusNextInduction` checks one step from every
state of a finite domain that satisfies `J`, reachable or not, as in
LLP 0153 B12. `StepInit` is `Init` or such a state, and `StepNext` is
one `Next` step. The domain has at most `K` calls, `Max(M + 1, K)`
cells, every payload, tag and read set of the profile, and up to
`MaxObj` objects. Each filter of `IndState` is a conjunct of `J`. The
check also checks `SafetyLaws` on every state of the domain.

| Profile | Items | Writer | Calls | States that satisfy `J` | Distinct states |
| --- | --- | --- | --- | --- | --- |
| `FlightSurplusNextInduction` | one record | record | 3 | 51,050 | 88,646 |
| `FlightSurplusNextInduction.alt` | one record | text | 3 | 51,050 | 88,646 |

The two profiles have the same counts. They differ in the read set of
the terminal and in the object of `U`. Neither has `Ret = "none"` or
`Ret = "plain"`. The third call is a surplus call.

**Faults.** **Fast path advances**: `J` is not kept by one step (both
profiles). Two controls each drop one conjunct of `J`, and a state of
the domain breaks a law: **late read past the terminal** drops the J4
clause for calls `k ≥ M + 2` (`SafetyLaws`, through `SurplusSplit`),
and **free extra tag** drops the J3 tag clause past `M` (`SafetyLaws`,
alternate profile).

**Bound review.** The finite step checks do not justify a cutoff.
Deleting cells can change cursor position, the close latch boundary
and whether a wake is current or already advanced. No projection was
established that retains those relations and preserves both object and
ordinal witnesses. [R-109](0090-flight.explainer.md#r-109) records
the two finite `SurplusInd` and `SafetyLaws` checks.

**Historical TLAPS run.** The archived `FlightSurplusNextProof`
encoded the induction with assumption `SurplusConsts`: any
`M ∈ Nat`, any `Recs ⊆ 1 .. M`, each of the four writer kinds and any
`K ∈ Nat`. Its invariant `SurplusIndP` is `J` without the count clause
of J6. The objects stay distinct and at most `objs`, and no law reads
the count. The proof has one theorem for `Init` and one for each action
of `Next`, with a case for each branch: `RowJ`, `URowJ`, `CloseJ`,
`LoopJ`, `EndWakeJ`, `CallJ` (fast path, reservation and read) and
`ThenJ` (eager and lazy attachment), and `StutterJ`. `LawsJ` encoded
the derivation of the ten laws, and `SafetyAlways` was the PTL theorem
for `Spec ⇒ □ProvedLaws`. The historical proof runner
ran the prover on a copy of the folder and required a summary with all
obligations discharged since tlapm can also accept an omitted proof.
The archived run on tla-ts 0.0.10, the former pin, reported all 1236
obligations discharged.

**Historical proof mutants.** The archived proof registration applied each of the ten B10 edits and
reported failure of its named step theorem: advance after latch, append after
latch, fast path reuses an object and call between close steps break
`CallJ`; terminal past reservations and record writer makes no object
break `CloseJ`; overwrite terminal, payload in extra and loop rewrites
break `LoopJ`; wake unready breaks `RowJ`. A failed proof shows only
that the proof needs the edited text. The same edits are B10 mutants,
and there each one breaks its law in a reachable state.

**Limits.** The historical TLAPS check covered every admitted constant of the
abstract model. At the checked bounds, that evidence does not expand the finite
model-checked credit. The prover
is the in-process port of tla-ts, not a tlapm install; the recorded
run used tla-ts 0.0.10. The step
check covers the two small profiles only and is not a justified bound. The
transfer to the record and text compositions (B12) and to the yield
and plain-writer compositions (B16) is still a prose argument. The finite
profiles of B10–B12 are finite regressions. The general client
refinement of B12 remains open beyond the checked profiles. The archived prover
procedure could process nonrecursive operators without cardinality.
The producer models of LLPs 0151–0154 use both.

### B14: A projection of the record and text compositions onto the split certificate

TLA tree/l4/flight-wire/FlightSurplusRecordSplit.tla#SplitRefines
TLA tree/l4/flight-wire/FlightSurplusRecordSplit.tla#SplitListener
TLA tree/l4/flight-wire/FlightSurplusRecordSplit.tla#SplitLaws
TLA tree/l4/flight-wire/FlightSurplusRecordSplit.tla#SplitTerminates
TLA tree/l4/flight-wire/FlightSurplusTextSplit.tla#SplitRefines
TLA tree/l4/flight-wire/FlightSurplusTextSplit.tla#SplitListener
TLA tree/l4/flight-wire/FlightSurplusTextSplit.tla#SplitLaws
TLA tree/l4/flight-wire/FlightSurplusTextSplit.tla#SplitTerminates

This section links the surplus compositions of B11 and B12 to the
split certificate `FlightRecordReturnSplitCertificate` of LLP 0153 B11,
which has no call past `M + 1`. It explains the proposed safety transfer and the liveness obligation
for `Calls ≥ NItems + 1`.

**The projection `PS`.** `FlightSurplusSplitProjection` maps a state
of a composition over `FlightRecordReturnDemand` to a state of the
split certificate.

- The producer and transport variables map as in `QS` of LLP 0153 B11
  (`YIt`, `YNid`, `YDebt`, `YDd`, `YQ`, `YWire`, `YClosed`), and `rd`
  maps to `Len(dec)`.
- `cells` is the cells `1 … Min(Len(qbuf), M)`: the state, the
  references and the job of the row, and the listener flag. `tc` is
  cell `M + 1`, which is the reservation of call `M + 1` or the write
  of `C` at index `M` (`SharpCursor`). No cell past `M + 1` is mapped.
- `ri` is the **program ordinal** cut at the terminal ordinal,
  `Min(Len(qsites), M + 1)`. It is not the cursor `qcr`. The two
  agree after the cut, by `CursorLaw`: the cursor equals the ordinal
  while open and is `Min(ordinal, Len(qbuf))` from the latch, with
  `Len(qbuf) ≥ M + 1`.
- `wi` is the number of dispatched item rows. Inside a wake of an item
  row the client still owes the index move (`qbump`), and `wi` maps to
  the value after the row. So the row is the certificate step, and the
  end of the wake is a stutter.
- `objs` counts the objects of the initialized record item cells and
  the object `qwobj` of chunk `U`, and each `val` and `tval` is the
  rank of its object in that set. The objects of text items, of the
  terminal result, of extras and of the fast path are not certificate
  objects.
- `chunk` and `xch` come from `qdefs`. `wch`, `wrefs` and `bad` are
  `qwst`, `qwrefs` and `qbad`.

**Auxiliary variable.** The check modules `FlightSurplusRecordSplit`
and `FlightSurplusTextSplit` extend the record and text compositions
with one variable `pv`, which is `PVal`, the producer part of the
mapping, in `PInit` and after each `PNext` step. So `pv` is a function
of the other variables. It adds no state and constrains no step: each
check has the distinct-state count of its composition at the same
constants. It only lets the checker compute the mapping once a state.
The following explanation concerns `CSpec`, with `pv` replaced by `PVal`.

**Open every-size safety claim.** The case analysis explains how the
projection `PS` could extend `SplitRefines`, `SplitLaws` and
`SplitListener` to arbitrary admitted record and text compositions.
Checked credit is limited to the record and text profiles listed below.

The proposed extension assumes these reachable-state relations and
laws: `Z` of B12 (R1, R2 and C1–C6); the B10 laws
on the mapped state (B13, through the refinement of B12); and the
layout lemmas L1, L2 and L5 of LLP 0153 B13.

**Producer and transport steps.** A `CLift(JobNext)` step with no
regular read changes no client variable and does not change `dec`. The
producer, flush, drain, end and hint-read cases of LLP 0153 B13 name
only producer variables, `dec`, R1 and R2. So each maps, word for
word, to `QYield`, `QReturn`, `QFlush` or a stutter.

**Read steps.** A read of a regular entry `k = Len(dec) + 1` dispatches
`r = CRow(k)`. The read waits for `Idle`, so no wake runs and close is
not inside its loop. Before `C` the latch is open, so `qwi` equals the
number of dispatched item rows (`CursorLaw`), which is `wi` in the
image. The cases are by L1.

- `k ≤ 2`: the start row or the root row. Only `rd` and `qroot`
  change. In the certificate this is `Read` of `X` or `M0`.
- An item definition or a return definition: `Read` of a `T` row or
  `ReadRT`. `qdefs` gains the ID, and `qbad` changes exactly when the
  ID was already initialized, as `bad` does.
- A text item: `Read` of `V`. The cell `wi + 1 ≤ M` is the reserved
  cell or a new cell, as in the certificate. It initializes with
  empty references, the job and its listener flag, and its object is
  not a certificate object.
- A record owner: `SReadY`. The cell initializes at once exactly when
  it has a listener, as `Waiting` does. Its new object is larger than
  every earlier object, so its rank is `objs + 1`. `qbad` changes as
  `bad` does (L5).
- The writer row: `ReadW`. By C3, `qwst` is `"none"` before the step,
  so `qbad` stays false and `wch` becomes `"resolved"`.
- `C`: `SReadC`. Every item row is read, so `qwi = M`, and the latch
  write is at index `M`. By C3 the writer row is read, so `qwst` is
  `"resolved"` and `qwrefs = RetIdSet`. With a listener on the
  reserved cell `M + 1`, the cell initializes and the parse of `C`
  makes chunk `U` initialized. With `"ref"` it makes `qwobj` as its
  second new object, so `tval = objs + 1`; with `"text"` it makes no
  certificate object. This is `Settle`. With no listener, the cell is
  resolved with the job `RObj`, as a new cell when no call reserved
  it. The latch and the terminal wake are not mapped.

**Program steps.** These change no producer variable.

- A call with ordinal `n + 1 ≤ M`: `SDemand`. A call before `M + 1`
  never takes the fast path, because the latch gives
  `Len(qbuf) ≥ M + 1 > n`. While open the call appends a pending cell
  with no listener exactly when `qcr = Len(qbuf)`, which in the image
  is `ri ≥ Len(cells)`. After the latch it reads a written cell, and
  `cells` does not change.
- The call with ordinal `M + 1`: `SDemandDone`. It appends cell `M + 1`
  as pending with no listener exactly when `C` is not read and no cell
  `M + 1` exists; otherwise `tc` does not change.
- A call with ordinal at least `M + 2`: a stutter. It reserves an
  extra past `M + 1` (`SurplusSplit`), reads one, or takes the fast
  path. `ri` stays `M + 1`, and no mapped cell or certificate object
  changes.
- A `then` on the cell of call `k ≤ M`: `SAttach(k)`. Its cell is
  `k - 1`, so the mapped cell `k`. A pending cell with no listener
  gets the flag. A resolved cell is a record cell, because a text cell
  initializes at its row; it initializes with a new object of rank
  `objs + 1`, and `qbad` changes as `bad` does (L5).
- A `then` on the cell of call `M + 1`: `SAttachDone`, with
  `ri = M + 1`. A resolved terminal cell initializes as in the `C`
  case with a listener.
- A `then` on the cell of a call `k ≥ M + 2`: a stutter. Its cell is an
  extra past `M + 1`, its row is empty or the done row of the loop, and
  its parse changes neither the writer chunk nor `qbad`.

**Controller steps.** A turn of the close loop writes an extra past
`M + 1`, and the end of a wake changes only `qwake`, `qbump` and
`qwi`. Neither changes `dec`, a mapped cell or a certificate object.
Both are stutters.

**Projection direction.** The mapping goes from the composition to the
certificate only, and the composition is not equivalent to the
certificate or to `FlightRecordReturnSplitDemand`. The composition has
behaviours that the certificate forgets: surplus calls, extras, the
fast path, the close loop and wakes, and its reads wait for `Idle`
(P4). The claim does not say that each behaviour of `SSpec` is the
image of a behaviour of the composition. As in LLP 0153 B13, each case
shows the guard of the certificate action true only for a concrete
step that happened. So this claim gives no fairness of the image. The bounded client of
`FlightRecordReturnSplitDemand` is unchanged and still makes at most
`M + 1` calls. It is not refined to `FlightSurplusNext`. The two
models have the same proposed target `SSpec`. The separate proposed
composition refinement in B11–B12 targets `FlightSurplusNext`.

**Liveness.** `PFairSpec` of each check module has four separate
weak fairness obligations on the steps of the composition:

- Transport: the `Service` steps of `FlightRecordReturnDemand`,
  lifted by `CLift`. A read also waits for `Idle`.
- Controller: every wake ends (`QEndWake`) and every turn of the close
  loop runs (`QLoop`).
- Calls: `next()` through the terminal ordinal. No surplus call is
  owed.
- Attachments: a `then` on the cell of each call through the terminal
  ordinal. No `then` on a surplus site is owed.

`SplitTerminates` is `STerminates` of LLP 0153 B11 on the image. The
controller obligation is new. It is not one of the three obligations
of LLP 0153 B11, because the certificate has no wake and no loop.
Without it a wake can last forever, and no later row is read: the
control drops it and `SplitTerminates` fails with a behaviour that
stays in the wake of a record cell.

**Open every-size liveness claim.** The explanation describes how
`PFairSpec` could imply `SplitTerminates` when `Calls ≥ NItems + 1`.

The prose explanation uses the method of
LLP 0153 B14: a measure in `Nat` that no step increases and that each
step of a named set of fair actions decreases, with one action of the
set enabled in each state that is not the goal. It uses the safety
claim above, `Z` of B12, the B10 laws on the mapped state (B13, through
the refinement of B12), and C1–C5 of LLP 0153 B14 part b. The every-size liveness claim remains open. In this section `Idle` is `SC!Idle` of the
client, and `fl = "idle"` is the `Idle` of the transport in LLP 0153
B14. The `pv` variable is replaced by `PVal`, as in the safety claim.

Each fairness conjunct of `PFairSpec` names a step of the composition,
so `ENABLED` is read in the composition only. The explanation does not read
`ENABLED` of a certificate action, so it does not depend on the
`ENABLED` reading of LLP 0153 B14. It does not show that the image
satisfies `STransport`, `SCalls` or `SHandlers` of the certificate (the
analogue of `QSMFair` of LLP 0153 B14 item 4), and it uses none of
them.

- K0, **the frame of the controller.** Only a read changes `dec`. Only
  the dispatch of a `V`, `Y` or `C` row, `QLoop`, `QEndWake` and a
  `QCall` that reserves a cell change `qwake`, `qbump`, `qwi`,
  `qlatch` or `Len(qbuf)`. Each read needs `Idle` (`CLift`). Each other
  transport step keeps `dec`, so its `DispatchStep` keeps `qvars`.
  `QThen` keeps these variables, and every client step keeps `dvars`.
  From the latch `Len(qbuf)` is constant: `C` is the last row of the word,
  `QLoop` writes at `qwi < Len(qbuf)`, and a call with
  `qcr = Len(qbuf)` takes the fast path. The candidate measure needs
  `qwi ≤ Len(qbuf)`, which follows from the `CursorLaw` premise while
  open. The dispatch of
  `C` writes at `qwi`, and appends a cell when `qwi = Len(qbuf)`. After
  that `qwi` moves only by `QLoop`, whose guard has `qwi < Len(qbuf)`,
  or by `QEndWake` with `qbump`, where `WakeReady` gives
  `qwake = qwi < Len(qbuf)`. Let
  `ρ = (IF qwake ≠ -1 THEN 1 ELSE 0) + (IF qlatch THEN 2 · (Len(qbuf) − qwi) ELSE 0)`.
  Then `Idle` holds exactly when `ρ = 0`.
- K1, **each wake and the close loop end.** Assume that `Idle` is
  false. Then no read runs until `Idle` holds. Of the other steps,
  only `QEndWake` and `QLoop` change `ρ`. A `QCall` that reserves a
  cell needs `¬qlatch`, where the second term of `ρ` is 0. A
  `QEndWake` step removes the wake, and with `qbump` also moves `qwi`,
  so `ρ` decreases. A `QLoop` step moves `qwi` by one and can start one
  wake, so `ρ` decreases by at least one. If `qwake ≠ -1`, `QEndWake`
  is enabled. If `qwake = -1` and `Idle` is false, then `qlatch` and
  `qwi < Len(qbuf)`, and `QLoop` is enabled. The guards of the two
  actions read only `qwake`, `qlatch`, `qwi` and `Len(qbuf)`. While
  `Idle` is false, no other step changes `qwake`, `qlatch` or `qwi`.
  Another step changes `Len(qbuf)` only before the latch, where
  `QLoop` is disabled and the guard of `QEndWake` does not read it.
  This is the candidate persistence argument for reaching `Idle`
  by the controller obligation and then keeping it until another
  `V`, `Y` or `C` dispatch.
- K2, **the transport.** C0 of LLP 0153 B14 holds in this form. Each
  conjunct of the transport obligation other than `CLift(Read)` needs
  no `Idle`. Its added conjuncts `UNCHANGED cvars` and
  `SC!DispatchStep`, which is `UNCHANGED qvars` there, can always be
  met. So its enablement depends only on `vars`, and no client step
  changes `vars`. C2–C5 of LLP 0153 B14 use only these conjuncts, the
  frames of the transport steps, and assume R1 and R2 from the
  proposed `Z` relation of B12. In the proposed C1 transfer,
  `CLift(Read)` also needs `Idle`.
  The C2–C5 cases describe the proposed milestones: ending render, reaching `reg = NReg`, and closing. C6 changes as
  follows. After `closed`, `wire` is constant. By C1 and K0,
  `CLift(Read)` is enabled exactly when `rd < Len(wire)` and `Idle`.
  Assume that `rd < Len(wire)` in every later state. Only a read
  changes `rd`, and `rd ≤ Len(wire)`, so `rd` is eventually constant.
  After that no read runs. The proposed contradiction uses K1 and K0 to obtain persistent `Idle`. So `CLift(Read)` is enabled forever with no
  step. This breaks the transport obligation. This explains the proposed progress to stable `GC = closed ∧ rd = Len(wire)`. The paragraph on
  the image of `GC` in LLP 0153 B14 uses only R1, R2 and the frames of
  the transport steps, so the image of `GC` satisfies `GT`. Applying the T3 and T4 cases to the image would require `SInd` from the proposed safety transfer in LLP 0153 B12.
- K3, **the finished client.** After `GC` no read runs. The proposed K1 and K0 transfer targets stable `G2`, where `GC` and `Idle` both hold. At `GC`, `Len(dec) = Done`, so `C` is
  dispatched, `qlatch` holds (C4 of `Z`), and `qroot` holds (C1 of
  `Z`). With `Idle`, `qwi = Len(qbuf)` (K0). So `ProgramRuns` holds,
  and `QLoop` and `QEndWake` are disabled in every later state.
  `SharpCursor` gives `Len(qbuf) ≥ NItems + 1`. `WriteOnce` gives that
  every cell below `qwi` is written. `Fill` makes a cell resolved or
  initialized, and `QThen` changes a cell only from pending or from
  resolved. So each of the cells `1 … NItems + 1` is resolved or
  initialized. In `G2` only `QCall` and `QThen` steps change a client
  variable, and the close loop has written each reserved extra.
- K4, **the calls.** In `G2`, the step of the call obligation is
  enabled exactly when `Len(qsites) ≤ NItems`: `ProgramRuns` holds,
  and `Calls ≥ NItems + 1` gives `Len(qsites) < Calls`. Only `QCall`
  changes `qsites`. By the method with
  `NItems + 1 − Min(Len(qsites), NItems + 1)` and the call
  obligation, the intended stable target is `Len(qsites) ≥ NItems + 1`, with image `ri = NItems + 1`.
- K5, **the attachments.** Let `ν` be the number of cells in
  `1 … NItems + 1` that are not initialized. In `G2` the call with
  ordinal `k ≤ NItems + 1` has the index `k − 1` (`OutcomeLaw`), so
  `QThen(k)` changes only the cell `k`. A call with ordinal
  `k ≥ NItems + 2` has the index `-1` or `k − 1 ≥ NItems + 1`
  (`SurplusSplit`), so a cell past `NItems + 1`, and a `QCall` in `G2`
  appends no cell. So no step
  increases `ν`. While `Len(qsites) ≥ NItems + 1` and some cell
  `k ≤ NItems + 1` is resolved, the conjunct `k` of the attachment
  obligation is enabled. Its resolved branch initializes the cell `k`
  and decreases `ν` by one. Its guard reads `qsites[k]`, the cell `k`
  and the variables of `ProgramRuns`. In `G2`, `qsites[k]` does not
  change once it exists, only `QThen(k)` changes the cell `k`
  (`DistinctSites`: no other call has the index `k − 1`), and the variables of `ProgramRuns` are constant.
  The proposed attachment argument uses `ν` to target initialization of cells `1 … NItems + 1`.
- K6, **the goal on the image.** In that state the image has `GT`,
  `ri = NItems + 1`, each item cell initialized (`ItemCells` is
  `1 … NItems`, by K3) and `tc.st = "init"`. `SWriterReady` on the
  image (the safety claim) then gives `wch = "init"`, as in item 2 of
  LLP 0153 B14, and T4 gives the return definitions initialized. This
  is the body of `STerminates`. This identifies the goal the proposed `SplitTerminates` argument would have to reach.

**The premise `Calls ≥ NItems + 1`.** With `Calls ≤ NItems`, every
state has `Len(qsites) ≤ Calls < NItems + 1`, so the image never has
`ri = NItems + 1`, and `SplitTerminates` fails on every behaviour. The
explanation needs no premise on surplus calls, and it gives no claim about
them: none is owed, and none needs to run. K3 shows only that the
close loop writes each reserved extra. It does not show that a surplus
call is made, or that a `then` on a surplus site runs. This section
does not show that each of the transport, call and attachment
obligations is needed at every admitted profile.

**Checks.** `pnpm check` runs, with three calls, so one surplus call:

| Model | Items | Writer | Properties | Distinct states |
| --- | --- | --- | --- | --- |
| `FlightSurplusRecordSplit` | one record | record | `SplitLaws`, `SplitRefines`, `SplitListener` | 14,237 |
| `FlightSurplusRecordSplit.alt` | one record | record | `SplitTerminates` under `PFairSpec` | 14,237 |
| `FlightSurplusTextSplit` | one record | text | `SplitLaws`, `SplitRefines`, `SplitListener` | 14,237 |
| `FlightSurplusTextSplit.alt` | one record | text | `SplitTerminates` under `PFairSpec` | 14,237 |

Each count is the distinct-state count of a tla-ts 0.0.10 run of the
committed module and configuration archived at
`30d52f578441dd591d4ddf423eb92929c0e5982f`.

`surplus-split.mutants.mjs` has eleven faults. Projection: the fast-path
objects counted as certificate objects (`SplitRefines`); the raw write
index `qwi` in place of the dispatched item rows, which breaks at a
wake that owes its move (`SplitRefines`, both writers); the last cell
in place of cell `M + 1` as the terminal, which maps a retained extra
(`SplitRefines`); and the program ordinal not cut at `M + 1`
(`SplitLaws`). Client: a yield row that initializes a reserved record
cell with no listener (`SplitListener`, both writers). Writer: the
text composition with the record writer kind, which makes an object
for the string (`SplitLaws`, through `SWriterReady`). Controller: the
control with no controller obligation (`SplitTerminates`, both
writers). Program: a program bound of `NItems` calls, so
`Calls < NItems + 1` (`SplitTerminates`, record writer).

Each default check took about 24 s on tla-ts 0.0.10 (historical). With
four calls, the call count of B11, the safety properties passed once
for both writers and `SplitTerminates` passed once for the record writer, each on
50,337 distinct states, the count of `FlightSurplusRecordReturn`, in
about 86 s each. Four calls reach a call inside a loop wake. The
safety properties also passed once on the alternate text profile of
B12, a record and then an empty text with four calls, on 119,438
distinct states, the count of `FlightSurplusTextReturn.alt`, in 5 min.
These runs are not part of `pnpm check`. They used a scratch copy of
the modules. In that copy the definitions of the four properties were
at the end of `FlightSurplusSplitProjection`, not in the two split
modules. The text of each definition was the same, and each name in
it refers to `FlightSurplusSplitProjection` or a module that it
extends, so the checked formulas are the same. The three module files
were not byte-identical to the committed files. The other modules and
the constants other than `Calls` were the committed ones.

**Limits of the three-call checks.** With one item and three calls a
program makes at most one surplus call. So at most one extra is
reserved, the close loop runs at most one turn, and no call runs
inside a loop wake. The checks have one record item and one profile
of each writer, with `RetP = 1` and no text item. They are regressions at the stated bounds. The general claim remains open.

**Scope of the open claim.** The safety claim concerns the record compositions with
`p ≥ 1` and the text compositions only, for every admitted profile.
The liveness claim covers the same compositions, for every admitted
profile with `Calls ≥ NItems + 1`, under the four obligations. Both
are prose arguments, not TLAPS. Neither is a justified bound. The liveness argument targets `STerminates` on the image only. It does not give the fairness of
the certificate on the image, and it does not give completion of
surplus calls or of a `then` on a surplus site. B15 proposes that
separate extension on the composition. That the server, the
host and the program supply the four obligations is a premise, as
source liveness in LLP 0153 B14. The yield and plain-writer
compositions of B11, `FlightYieldDemand` and the demand model of
LLP 0151 are not projected here. B17 projects the plain-writer
composition onto the split certificate of LLP 0152 B11. Delivery,
callback order, EOF, rejection, a `then` with only a reject function
and the development client are not covered. The link to the pinned
client is the prose of B2–B7 and of LLP 0153 B4 and B11.

### B15: Completion of an owed program on the record and text compositions

TLA tree/l4/flight-wire/FlightSurplusRecordOwed.tla#OwedCalls
TLA tree/l4/flight-wire/FlightSurplusRecordOwed.tla#OwedThens
TLA tree/l4/flight-wire/FlightSurplusRecordOwed.tla#OwedWitness
TLA tree/l4/flight-wire/FlightSurplusTextOwed.tla#OwedCalls
TLA tree/l4/flight-wire/FlightSurplusTextOwed.tla#OwedThens
TLA tree/l4/flight-wire/FlightSurplusTextOwed.tla#OwedWitness

B14 targets image completion through `M + 1`. The cases below explain the open extension to composition-level completion for programs that can owe calls and attachments past `M + 1`. It adds no step, variable or obligation
to B14, and the claims, modules, checks and mutants of B14 are
unchanged.

**The owed program.** Fix `NeedCalls` and a set `NeedThens` with
`NeedCalls ≤ Calls` and `NeedThens ⊆ 1 … NeedCalls`. The program owes
the calls `1 … NeedCalls` and a `then` with a resolve function on the
site of each call in `NeedThens`. It owes nothing else. A call past
`NeedCalls`, up to `Calls`, and a `then` on another site can run or
not. The program is finite: `Calls` bounds its calls.

**Obligations.** `OFairSpec` of `FlightSurplusRecordOwed` and
`FlightSurplusTextOwed` keeps `PSpec`, the transport obligation
`PService` and the controller obligation `PClient` of B14, and has
two obligations in place of `PCalls` and `PThens`:

- Calls: weak fairness of `QCall` while `Len(qsites) < NeedCalls`.
- Attachments: for each `k` in `NeedThens`, weak fairness of `QThen(k)`
  once call `k` is made.

Each one names a step of the composition, so `ENABLED` is read in the
composition only, as in B14. With `NeedCalls = NItems + 1` and
`NeedThens = 1 … NItems + 1` the two are equivalent to `PCalls` and
`PThens`, so `OFairSpec` is equivalent to `PFairSpec`.

**Settled.** A site is **settled** when its chunk is initialized: the
cell of the call is `"init"`, or the call took the fast path, which
makes an initialized chunk at the call (B4). A text item cell settles
at its row, and another cell at its write with a listener or at a
`then` after its write (B10).

**Open every-size owed-completion claim.** The proposed extension would
carry `OwedCalls` and `OwedThens` to arbitrary admitted profiles and
owed programs. K4 and K5 also explain a candidate stability argument.
The configured eventuality properties check completion at the finite
profiles listed below.

The prose explanation uses the method of B14
and these steps of B14 as they stand.

- **K0–K3 need no call or attachment obligation.** K0 is about the
  steps of the composition. K1 uses only the controller obligation. K2
  uses only the transport obligation, `Z` of B12 and LLP 0153 B14, and
  no transport step waits for a call or a `then`. K3 uses only K0–K2
  and the B10 laws. Under `PSpec`, `PService` and `PClient`, the proposed program-independent goal is `G2`: `GC` and `Idle` hold, `qlatch` holds,
  `qwi = Len(qbuf) ≥ NItems + 1`, `ProgramRuns` holds, and `QLoop` and
  `QEndWake` are disabled, in every later state. Every cell of `qbuf`
  is below `qwi`, so it is written (`WriteOnce`), and it is resolved or
  initialized, as in K3. In `G2`, `QCall` appends
  no cell, because `qlatch` holds, and only `QCall` and `QThen` change
  a client variable.
- **K4 with `NeedCalls`.** In `G2` the step of the call obligation is
  enabled exactly when `Len(qsites) < NeedCalls`: `ProgramRuns` holds,
  and `NeedCalls ≤ Calls` gives `Len(qsites) < Calls`. Only `QCall`
  changes `qsites`, and it appends one site. By the method with
  `NeedCalls − Min(Len(qsites), NeedCalls)` and the call obligation,
  the proposed goal for `OwedCalls` is `Len(qsites) ≥ NeedCalls`. After that,
  call `k` is made for each `k` in `NeedThens`, and `qsites[k]` does
  not change again.
- **K5 with `NeedThens`.** Take `k` in `NeedThens`, in a state of `G2`
  after K4. The site of call `k` is one of these, by `OutcomeLaw` and
  `SurplusSplit`:
  1. *An item or terminal site,* `k ≤ NItems + 1`: the cell `k − 1`.
  2. *An early reserved extra,* `k ≥ NItems + 2` and the call came
     before the latch: the cell `k − 1 ≥ NItems + 1`, which only the
     close loop writes, with the done row (B3). If a `then` gave it a
     listener before that write, the write initializes it at once, so
     the site is settled at that write, and the write starts a wake,
     which K1 ends. Call this the **loop** route.
     Otherwise the write leaves it resolved, and a `then` after the
     write initializes it. Call this the **late** route. Its parse
     reads no chunk, so it changes neither the writer chunk nor `qbad`.
  3. *A fast-path site,* `k ≥ NItems + 2` and the call came at or after
     the latch: no cell. The site is settled from its call on. The
     model has no `then` step on it, so the conjunct `k` of the
     attachment obligation is never enabled and owes nothing.

  In cases 1 and 2 the cell `k − 1` is below `qwi`, so it is resolved
  or initialized. If it is initialized, the site is settled. If it is
  resolved, the conjunct `k` of the attachment obligation is enabled:
  `ProgramRuns` holds and the cell is not `-1`. It stays enabled until
  `QThen(k)` runs. In `G2` no read, `QLoop` or `QEndWake` runs, a
  `QCall` does not change `qbuf`, and only `QThen(k)` changes the cell
  `k − 1`: no other call has that index (`DistinctSites`). So the
  attachment obligation gives a `QThen(k)` step. Its resolved branch
  initializes the cell. An initialized cell does not change again,
  because `QThen` is disabled on it and no write reaches it. This identifies the intended `OwedThens` goal.

**Separation of the routes.** The claim does not say which route a
surplus site takes. The schedule decides it. A surplus call before the
latch reserves an extra that the close loop writes; a surplus call at
or after the latch takes the fast path (B5). The loop route needs a
`then` before the loop write, and the late route needs one after it.
Only the late route needs the attachment obligation. An early reserved
extra with no owed `then` can stay resolved forever, and a fast-path
site needs no step. An item, terminal or extra cell that is
initialized at a late `then` keeps no listener flag. The flag records
only a `then` on a pending cell.

**Delivery is not claimed.** Settled is a state of the model: an
initialized chunk. A fill that writes a cell with a listener
initializes it, so the site is settled at that fill, before the wake
that the fill starts ends. This holds on the loop route and for an
item or terminal cell. Settled does not need the wake to end. The model
does not run callbacks. It has no `then` on an initialized cell or on
a fast-path chunk, it does not count notifications, and one wake
stands for all listeners of a cell. So the claim gives no callback
call, count or order. Delivery and order are only those of B8, under
the premises of LLP 0141 B8, which B8 derives from the source, not
from this model.

**Premises.** `NeedCalls ≤ Calls`: with `NeedCalls > Calls`, every
state has `Len(qsites) ≤ Calls < NeedCalls`, so `OwedCalls` fails on
every behaviour. `NeedThens ⊆ 1 … NeedCalls`: a `then` on a call that
is not owed can stay disabled forever. The explanation needs both, and no
premise on a call or `then` that is not owed. It does not need
`NeedCalls ≥ NItems + 1`. With `NeedCalls ≥ NItems + 1` and
`1 … NItems + 1 ⊆ NeedThens`, Transferring `SplitTerminates` under `OFairSpec` would require the K4 and K5 goals above and the image argument in B14 K6. That corollary is a prose argument and is not checked.

**Checks.** `pnpm check` runs, with one record item, `RetP = 1`,
`Calls = 3`, `NeedCalls = 3` and `NeedThens = {1, 2, 3}`, so one owed
surplus call with an owed `then`. So `NeedCalls = Calls = NItems + 2`,
and a `then` is owed on every site. No checked profile has
`NeedCalls < Calls`, `NeedCalls ≤ NItems + 1` or a `NeedThens` that
leaves out a site:

| Model | Writer | Properties | Distinct states |
| --- | --- | --- | --- |
| `FlightSurplusRecordOwed` | record | `OwedCalls`, `OwedThens`, `OwedWitness` under `OFairSpec` | 14,237 |
| `FlightSurplusTextOwed` | text | `OwedCalls`, `OwedThens`, `OwedWitness` under `OFairSpec` | 14,237 |

Each count is that of the B14 checks at the same constants, so the two
new constants add no state. Each check took about 31 s on tla-ts
0.0.10 (historical).

`surplus-owed.mutants.mjs` has ten mutants. Faults: the call
obligation only through `NItems + 1`, as `PCalls` (`OwedCalls`, both
writers); and no attachment obligation on the site of call
`NItems + 2` (`OwedThens`, both writers). Witnesses: `OwedWitness`
excludes the states where an owed surplus site has settled by one
route, and the checker reaches each route, fast, loop and late, with
both writers.

**Limits of the checks.** One item and three calls give one surplus
call. So at most one extra is reserved, the close loop runs at most
one turn, and no call runs inside a loop wake. The checks are
finite checks. The general claim remains open.

**Scope of the open claim.** The claim concerns the record compositions with `p ≥ 1` and
the text compositions, for every admitted profile and every owed
program with the two premises, under the four obligations of
`OFairSpec`. It is a prose argument, not TLAPS, and not a justified bound. That
the server, the host and the program supply the obligations is a
premise. It gives no callback, no fairness of the image and no claim
about a call or `then` that is not owed. B16 describes a proposed
transfer to the yield and plain-writer compositions of B11. The link to the pinned
client is the prose of B2–B7.

### B16: Transfer of owed completion to the yield and plain-writer compositions

TLA tree/l4/flight-wire/FlightSurplusYieldOwed.tla#SurplusRelation
TLA tree/l4/flight-wire/FlightSurplusYieldOwed.tla#OwedCalls
TLA tree/l4/flight-wire/FlightSurplusYieldOwed.tla#OwedThens
TLA tree/l4/flight-wire/FlightSurplusYieldOwed.tla#OwedWitness
TLA tree/l4/flight-wire/FlightSurplusReturnOwed.tla#SurplusRelation
TLA tree/l4/flight-wire/FlightSurplusReturnOwed.tla#OwedCalls
TLA tree/l4/flight-wire/FlightSurplusReturnOwed.tla#OwedThens
TLA tree/l4/flight-wire/FlightSurplusReturnOwed.tla#OwedWitness

B12–B15 cover the compositions over `FlightRecordReturnDemand`. This
section explains a proposed transfer of B15 to `FlightSurplusYield` (LLP 0151, no writer) and
`FlightSurplusReturn` (LLP 0152, the plain writer) of B11. It has
three steps, in this order: row dispatch safety, transport progress and
owed completion. Each step is a prose argument, not TLAPS. It adds no step,
variable or obligation to the B11 compositions. The claims, modules,
checks and mutants of B11–B15 are unchanged.

**Admitted profiles.** For each composition: constants that meet every
`ASSUME` of the module and of the modules that it extends. For
`FlightSurplusYield`: `NItems ≥ 1`, `NRoot = 2`, `NReg = JobNReg`,
`RPair = JobRPair` and any call bound `Want ∈ Nat`. For
`FlightSurplusReturn`: the same with `NReg = RetNReg`,
`RPair = RetRPair`, `Want = 0` and any call bound `Calls ∈ Nat`. In
this section `K` is the call bound, `Want` or `Calls`. `Done` is the
entry of `C`: `JobNReg` in the yield word and `Done` of
`FlightReturnDemand` in the plain word. In both words `Done = NReg`.
`Writer` is the entry of the plain writer row. The yield word has no
writer row.

**Step 1a: the word relation.** Let R1⁻ be R1 of LLP 0153 B13 without
its two job clauses (on `InBlock` with `JobStart`, and on `InRet`),
with `Done = NReg`. R2 is as it stands. `WordRel` and `ReadRel` of
`FlightSurplusWordRelation` state them.

*Candidate word relation (Lemma W).* To extend R1⁻ and R2 beyond the checked words, the loop model needs initialization for both clauses and preservation by `Next` at arbitrary words.

*Explanation.* The cases of LLP 0153 B13 for these clauses use only the
guards and effects of the actions of `Next`, the definition of
`Chunks` and R1⁻ and R2. They use no job clause and no `JobNext`
guard. `QueueRow` appends `Chunks(reg + 1)` to `rq`. `RegEntry` takes
`Width` chunks from the head of `rq`, which is the first chunk of
`Chunks(N + 1)` by R1⁻. That chunk is `"P"` exactly when the entry is
a pair, so the whole block moves to `sub`, and `N` grows by one.
`HintEntry` appends one hint block. `End` appends `sub` to `wire`, so
`wire ∘ sub` does not change. It sets `closed` only with
`reg = NReg` and `rq = ⟨⟩`, and `EntryWord(N + 1, reg)` is empty only
when `N = reg`, so `N = NReg`. After `closed`, `Begin` is disabled, so
no later entry is submitted. `Begin` and `End` make `sub` empty, and
only `Begin` leaves `Idle`. A `Read` at the end of a block of `wire`
takes the whole next block, and appends its regular ID or nothing.


A step of either composition is a `Next` step with more conjuncts:
`BlocksNext` or `JobNext`, the wait of a read for `SC!Idle`,
`SC!DispatchStep`, and `UNCHANGED cvars` in the plain composition. A
client step changes no producer variable. The proposed lift relies on the restriction of transport steps and on client steps leaving producer variables intact. The job clauses serve the
certificate images of LLP 0153 B13, and this section does not use
them.

**Layout.** L1, L2 and L5 of LLP 0153 B13 hold for the two words with
these changes, from the definitions of `EStart`, `ItemWidth`, `DefId`
and `CRow`. L1: the item spans are consecutive from entry 3. The yield
word then has only `C`. The plain word then has `Writer` and
`C = Writer + 1`. No word has a return definition entry. L2: `DefId` is
one-to-one from the item definition entries onto `2 … MaxId`. In the
plain word `U = MaxId + 1`. L5: the references of the owner of record
`a` are the `DefId` values of its own definition entries.

**Step 1b: the relation Z′.** Let `m = Len(dec)`. Z′ is R1⁻, R2 and
these client clauses:

- C1, C5 and C6 of B12 as they stand.
- C2: `qdefs` is the set of `DefId(k)` for the item definition entries
  `k ≤ m`.
- C3, yield: `qwst = "none"` and `qwrefs = {}`. C3, plain:
  `qwst = "none"` exactly when `m < Writer`, and `qwrefs = {}`.
- C4: `qlatch` holds exactly when `m = Done`.

`SurplusRelation` of `FlightSurplusYieldOwed` and of
`FlightSurplusReturnOwed` states Z′.

**Open row-dispatch safety claim.** The case analysis explains how
preserving Z′ and mapping each `CNext` step to `Next` or stuttering
could extend `SurplusRefines` and `DispatchReady` to arbitrary admitted
yield and plain-writer compositions. Extending `MappedLaws` also
requires the B10 safety laws at those constants. Checked credit is
limited to the one-item, three-call profiles listed below.

*Explanation.* The case analysis of B12, with Z′ for Z and the layout above.
These cases change.

- Base: `m = 0`. `QInit` gives C1–C6. In the yield word
  `Done = JobNReg ≥ 4`, and in the plain word `Writer ≥ 4`.
- A read that appends no regular entry, the start row, the root model
  row, an item definition row and an item row: word for word as in
  B12. No return definition row exists.
- The writer row, plain only: `URow`. `Ret ≠ "none"`.
  `m = Writer − 1`, so `qwst = "none"` (C3), which is `uSt`. No latch
  (C4) and no wake (`SC!Idle`). After the step `qwst = "resolved"` and
  `qwrefs = {}`, the references of the row. `qbad` stays false. C3
  holds.
- `C`, yield: `Close`. No latch (C4) and no wake. Every item entry is
  at most `m` (L1), so `SRows = NItems`. With `Ret = "none"` the guard
  of `Close` needs no writer. The yield `C` row has no references, so
  its parse reads nothing and changes neither `qwst`, `qwobj` nor
  `qbad`, and it makes one object. In `FlightSurplusNext`,
  `Reads(Term)` is empty for `Ret = "none"`, `ReadsU` is false, and one
  object is made. `SUSt` is `"none"`.
- `C`, plain: `Close`. As for the yield, and `m = Writer`, so
  `qwst ≠ "none"` (C3), which is `uSt ≠ "none"`. The plain `C` row
  refers to `U`. An eager write reads `{U} ∪ qwrefs = {U}`, which `Rd`
  maps to `{U}`, the `Reads(Term)` of `Ret = "plain"`. Its parse sets
  `qwst` to `"init"` from `"resolved"` or `"init"`, and
  `FlightSurplusNext` sets `uSt` to `"init"` because `ReadsU` holds.
  Neither model makes an object for `U`: `WObj` needs `Ret = "ref"`,
  and `MakesObj` is false. `qbad` stays false, because
  `qwst ≠ "none"` and `qwrefs = {} ⊆ qdefs`. A lazy write reads
  nothing.
- Client steps: as in B12. A `then` on a resolved `C` cell is the
  eager case above: the `C` row is in a cell only when `m = Done` (C6),
  and then C3 gives `qwst ≠ "none"` for the plain writer.

These cases illustrate the proposed preservation of Z′ and the step
mapping.

**Step 2: transport progress.** The transport obligation of the yield
composition is weak fairness of each fair step of `BlocksFairSpec`,
lifted by `Lift`: `StartRender`, `Call`, `RootRow`, `Push`,
`Pipe ∧ ¬InJob`, `Begin ∧ ¬InJob`, `HintEntry`, `HintDone`,
`RegEntry`, `RegDone`, `End`, `Drain ∧ ¬InJob` and `Read`. The
transport obligation of the plain composition is `Service` of
`FlightReturnDemand`, lifted by `CLift`, as in B14. `OService` of each
check module states it. The controller obligation is `PClient` of B14
(`OClient`).

**Open transport progress claim.** The case analysis explains the proposed
progress to stable `GC` with `Len(dec) = Done` under transport and
controller obligations alone.

*Explanation.* The proposed transfer uses the controller cases K0 and K1 of B14. They use only the client
steps, the wait of a read for `SC!Idle`, and that `C` is the last row
of the word (L1). The candidate K2 cases use R1⁻ and R2 in place of R1 and R2:

- C0: a lifted transport step other than a read changes neither `rd`
  nor `dec`. So its added conjuncts are `UNCHANGED qvars`, and
  `UNCHANGED cvars` in the plain composition, which can always be met.
  Its enablement depends only on producer variables, and no client step
  changes one.
- C1: `rendering` implies transport `Idle`, and `InJob` implies
  transport `Idle`. In the yield model `InJob` is a strict prefix of a
  block, and in the plain model it is `InBlock` or `reg = Writer`. The
  first `Push` of each job needs `Idle`, and inside a job only `Push`
  and `Read` run (`BlocksNext`, `JobNext`). With R1⁻ and R2, the lifted
  `Read` is enabled exactly when `rd < Len(wire)` and `SC!Idle`.
- C2–C5 of LLP 0153 B14: they use the flush steps, R1⁻ and two facts
  that hold in each word. Every job ends at or before entry `NReg`, so
  `InJob` is false once `reg = NReg`. `Push` is enabled when
  `¬rendering`, `Idle`, `pc > NCalls` and `NRoot ≤ reg < NReg`.
- C6, with K1, as in K2 of B14.

In `GC`, `closed` holds. `End` set it together with `fl = "idle"`,
and `Begin` needs `¬closed`, so `fl = "idle"` and `sub = ⟨⟩` (R1⁻).
`closed` gives `N = NReg` (R1⁻), and `rd = Len(wire)` gives
`dec = RIds(wire) = ⟨1, …, NReg⟩` (R2). This explains why the proposed argument targets `m = Done` at `GC`.

The image of `GC` under a certificate mapping, and T3 and T4 of
LLP 0153 B14, are not used.

**Step 3: owed completion.** The owed program is that of B15 with the
call bound `K`: `NeedCalls ≤ K` and `NeedThens ⊆ 1 … NeedCalls`.
`OFairSpec` of `FlightSurplusYieldOwed` and `FlightSurplusReturnOwed`
is `CSpec` with the transport obligation, the controller obligation
and the call and attachment obligations of B15.

**Open every-size owed-completion claim.** The proposed extension
would carry `OwedCalls`, `OwedThens` and their stability to arbitrary
admitted yield and plain-writer profiles with the B15 premises.

*Explanation.* K3, K4 and K5 of B15 describe the candidate completion steps for these two compositions. K3 uses `GC` and
`Len(dec) = Done` (step 2), C1 and C4 of Z′, K0 and K1, and
`SharpCursor` and `WriteOnce` on the image (step 1 and B13). K4 uses
`ProgramRuns`, `NeedCalls ≤ K` and the call obligation. K5 uses
`OutcomeLaw`, `SurplusSplit` and `DistinctSites` on the image, and the
attachment obligation. The parse of the terminal cell depends on the
writer kind (step 1), but K5 reads only the state of the cell.

**The split projection is not needed.** B15 uses K0–K3 of B14, Z and
the B10 laws. K2 of B14 ends with the image of `GC` under `PS` and T3
and T4 of LLP 0153 B14, but only K6 of B14 uses them, and B15 does
not. Steps 1–3 use no certificate. LLP 0151 has only its demand model,
with no split certificate. So this section gives no analogue of
`SplitTerminates` and no fairness of an image. B17 projects
`FlightSurplusReturn` onto the split certificate of LLP 0152 B11 and
describes the proposed analogue of `SplitTerminates`, with steps 1
and 2 of this section as premises. B17 does not change this section.
With `NeedCalls ≥ NItems + 1` and
`1 … NItems + 1 ⊆ NeedThens`, the proposed K5 argument targets initialization of each cell in `1 … NItems + 1`. For the plain writer the
parse of the terminal cell then has set `qwst` to `"init"`.

**Exact model obligations.** For the yield composition, weak fairness
on `cvars` of each conjunct of `OService`, of
`SC!QLoop ∧ UNCHANGED vars`, of `SC!QEndWake ∧ UNCHANGED vars`, of
`SC!QCall ∧ Len(qsites) < NeedCalls ∧ UNCHANGED vars`, and, for each
`k` in `NeedThens`, of `k ≤ Len(qsites) ∧ SC!QThen(k) ∧ UNCHANGED vars`.
For the plain composition, the same on `zvars`, with `CLift` and
`UNCHANGED dvars`. Each obligation names a step of the composition, so
`ENABLED` is read in the composition only, as in B14. That the server,
the host and the program supply them is a premise.

**No callback claim.** As in B15. Settled is a state of the model. The
claim gives no callback call, count or order. Delivery and order are
only those of B8.

**Checks.** `pnpm check` runs, with one record item, the call bound 3,
`NeedCalls = 3` and `NeedThens = {1, 2, 3}`. So
`NeedCalls = K = NItems + 2`, one owed surplus call, and a `then` owed
on every site:

| Model | Writer | Properties | Distinct states |
| --- | --- | --- | --- |
| `FlightSurplusYieldOwed` | none | `SurplusRelation`, `OwedWitness`, `OwedCalls`, `OwedThens` under `OFairSpec` | 6,432 |
| `FlightSurplusReturnOwed` | plain | `SurplusRelation`, `OwedWitness`, `OwedCalls`, `OwedThens` under `OFairSpec` | 10,481 |

Each count is that of a tla-ts 0.0.10 run of the committed module and
configuration archived at `86b466ad19835573e2520cea45a48fd734aec1af`. Each
check took less than 10 s.

`surplus-transfer.mutants.mjs` has twelve mutants. Faults: the call
obligation only through `NItems + 1` (`OwedCalls`, both writers); no
attachment obligation on the site of call `NItems + 2` (`OwedThens`,
both writers); a definition row that does not record its chunk
(`SurplusRelation`, yield); and a writer row that does not resolve
chunk `U` (`SurplusRelation`, plain). Witnesses: the checker reaches
each route of an owed surplus site, fast, loop and late, with both
writers.

**Limits of the checks.** As in B15: one item and three calls give one
surplus call, at most one extra and at most one turn of the close loop.
Z′ is checked on the reachable states of these two profiles only. No
one-step check from arbitrary states of Z′ was run. The checks are
finite checks. The general claim remains open.

**Scope of the open claims.** The claims concern `FlightSurplusYield` and
`FlightSurplusReturn` for every admitted profile, under the four
obligations above. They are prose arguments, not TLAPS, and not a cutoff argument
bound. They give no callback, no fairness of an image and no claim
about a call or `then` that is not owed. `FlightYieldDemand`, the
demand models of LLPs 0151 and 0152 and LLP 0151 B12–B13 stay bounded
through `M + 1`. EOF, rejection, a `then` with only a reject function
and the development client are not covered. The link to the pinned
client is the prose of B2–B7.

### B17: A projection of the plain-writer composition onto the split certificate of LLP 0152

TLA tree/l4/flight-wire/FlightSurplusReturnSplit.tla#SplitRefines
TLA tree/l4/flight-wire/FlightSurplusReturnSplit.tla#SplitListener
TLA tree/l4/flight-wire/FlightSurplusReturnSplit.tla#SplitLaws
TLA tree/l4/flight-wire/FlightSurplusReturnSplit.tla#SplitTerminates

This section is the analogue of B14 for `FlightSurplusReturn` of B11
(LLP 0152, the plain writer). The target is the split certificate
`FlightReturnSplitCertificate` of LLP 0152 B11, which has no call past
`M + 1`. It explains the proposed safety transfer and liveness obligation for
`Calls ≥ NItems + 1`. The section adds no step, variable or obligation
to `FlightSurplusReturn`. The bounded clients of `FlightReturnDemand`
and `FlightReturnSplitDemand` and the claims, modules, checks and
mutants of B11–B16 and of LLP 0152 do not change.

**Admitted profiles.** Those of `FlightSurplusReturn` in B16:
`NItems ≥ 1`, `NRoot = 2`, `NReg = RetNReg`, `RPair = RetRPair`,
`Want = 0`, any `Calls ∈ Nat`, and the other `ASSUME` clauses of the
modules that it extends. They meet the profile of LLP 0152 B12.

**The projection `PR`.** `FlightSurplusReturnSplit` maps a state of the
composition to a state of the split certificate.

- The producer and transport variables map as in `RD` of LLP 0152 B6
  (`YIt`, `YNid`, `YDebt`, `{0}`, `YQ`, `YWire`, `YClosed`), and `rd`
  maps to `Len(dec)`.
- `cells`, `tc`, `ri` and `wi` map as in `PS` of B14: the cells
  `1 … Min(Len(qbuf), M)`, cell `M + 1` as `tc`, the program ordinal
  cut at `M + 1`, and the number of dispatched item rows.
- `objs` counts the objects of the initialized record item cells, and
  each `val` is the rank of its object in that set. The plain writer
  makes no object (`WObj` needs `Ret = "ref"`), so no writer object
  exists. The objects of text items, of the terminal result, of extras
  and of the fast path are not certificate objects.
- `chunk` comes from `qdefs`, `wch` is `qwst` and `bad` is `qbad`. The
  certificate has no `wrefs`, `xch` or `tval`, because the word has no
  return definition and the terminal value is a scalar.

`pv` is the producer part of the mapping, as in B14. It adds no state:
each check has the distinct-state count of `FlightSurplusReturn` at the
same constants.

**Open every-size safety claim.** The case analysis explains how the
projection `PR` could extend `SplitRefines`, `SplitLaws` and
`SplitListener` to arbitrary admitted plain-writer compositions.
Checked credit is limited to the plain-writer profiles listed below.
A stuttering certificate step keeps `cells` and `tc`, which is the
stuttering case of `ListenerStep`.

The following case analysis explains the candidate extension. The general claim remains open. It uses these facts about
reachable states of the composition, each proposed for every admitted
profile: `Z′` of B16 (R1⁻, R2 and C1–C6), the B10 laws on the mapped
state (B13, through the refinement of B16 step 1), and the layout
lemmas of B16 for the plain word.

**The job clauses.** `RD` reads `InBlock` and `JobStart`, so the
producer steps need R1 of LLP 0152 B13, which is R1⁻ and the two job
clauses `SRelJobs`. The candidate transfer of LLP 0152 B13 uses the
restriction that a step of the composition is a `Next` step of the
loop model with more conjuncts,
or a client step that keeps every producer variable. The first push of
a record job takes `reg` to `JobStart[1]` and the push of the writer row
takes `reg` to `Writer`, with `N ≤ reg` before (R1⁻). Inside a job only
`Push` and `Read` run (`JobNext`), and neither changes `N`.

**Producer and transport steps.** A `CLift(JobNext)` step with no
regular read changes no client variable and does not change `dec`. The
producer and transport cases of LLP 0152 B13 name only producer
variables, `dec`, R1 and R2. So each maps, word for word, to `RYield`,
`RReturn`, `RFlush` or a stutter.

**Read steps.** A read of the regular entry `k = Len(dec) + 1`
dispatches `r = CRow(k)`. The read waits for `Idle`, so no wake runs and
close is not inside its loop. Before `C` the latch is open (C4), so
`qwi` is the number of dispatched item rows (`CursorLaw`). The cases are
by L1.

- `k ≤ 2`, an item definition, a text item and a record owner: as in
  B14, with LLP 0152 B13 for the certificate actions (`Read`, `Read`,
  `Read` and `SReadY`).
- The writer row: `ReadW`. `m = Writer − 1`, so `qwst = "none"` (C3).
  After the step `qwst = "resolved"` and `qwrefs = {}`, and `qbad` stays
  false. `wch` goes from `"none"` to `"resolved"`.
- `C`: `SReadC`. Every item row is read (L1), so the latch write is at
  index `M`, and `m ≥ Writer` gives `qwst ∈ {"resolved", "init"}` (C3).
  With a listener on the reserved cell `M + 1`, the cell initializes.
  Its parse reads `{U}`, sets `qwst` to `"init"` and keeps `qbad`,
  because `qwrefs = {}`. It makes one object, the result, which is not a
  certificate object. So `objs` and every rank stay the same. This is
  `SReadC` with `Settle(wch) = "init"`. With no listener the cell is
  resolved with the job of `C`, as a new cell when no call reserved it.
  The latch and the terminal wake are not mapped.

**Program steps.** As in B14. A call with ordinal `n + 1 ≤ M` is
`SDemand`, the call with ordinal `M + 1` is `SDemandDone`, and a call
with ordinal at least `M + 2` is a stutter. A `then` on the cell of call
`k ≤ M` is `SAttach(k)`. A `then` on the cell of call `k ≥ M + 2` is a
stutter. A `then` on the cell of call `M + 1` is `SAttachDone`. A
resolved terminal cell exists only after `C` is read. C6 limits the
row of each cell to the empty row, the done row of the loop or a
dispatched row. The latch write of `C` is at index `M`
(`SharpCursor`), the loop writes only cells past it, and by
`OutcomeLaw` the cell at index `M` is the terminal. So only `C` fills
cell `M + 1`, and `qwst ∈ {"resolved", "init"}` (C3). Its first `then` initializes it,
sets `qwst` to `"init"`, keeps `qbad` and makes only the result object.
So `objs` stays the same, as in `SAttachDone`. A fast-path call makes an
object that is not a certificate object, so no rank changes.

**Controller steps.** As in B14: a turn of the close loop and the end of
a wake are stutters.

**The scalar terminal makes no certificate object.** `SReadC` and
`SAttachDone` keep `objs` and `bad`. This is a fact of the two actions,
which `SplitRefines` checks on each step of the projection. It is not
part of `SCellIdentity`, which reads only the item cells. The mutant
`surplus-return-split-terminal-object` counts the result object of the
terminal cell as a certificate object, and `SplitRefines` fails.

**Projection direction.** As in B14. The mapping goes from the
composition to the certificate only. The composition has behaviours
that the certificate forgets: surplus calls, extras, the fast path, the
close loop and wakes, and its reads wait for `Idle`. Each case shows
the guard of the certificate action true only for a concrete step that
happened. So the claim gives no fairness of the image.

**Liveness.** `PFairSpec` of `FlightSurplusReturnSplit` has the four
obligations of B14 on the steps of the composition: the transport
obligation, which is `OService` of B16 (the `Service` steps of
`FlightReturnDemand`, lifted by `CLift`), the controller obligation,
calls through the terminal ordinal, and a `then` on the cell of each
call through the terminal ordinal. No surplus call and no `then` on a
surplus site is owed. `SplitTerminates` is `STerminates` of LLP 0152
B11 on the image.

**Open every-size liveness claim.** The explanation describes how
`PFairSpec` could imply `SplitTerminates` when `Calls ≥ NItems + 1`.

The prose explanation uses the safety claim
above, `Z′` of B16, the B10 laws on the mapped state, and B16 steps 2
and 3. The every-size liveness claim remains open. Each fairness conjunct names a step of the composition, so `ENABLED`
is read in the composition only, as in B14.

- H0, **transport progress.** The proposed H0 argument needs the progress and stability at `GC` described in B16 step 2, including `Len(dec) = Done`. It uses K0 and K1 of B14 and
  no call or attachment obligation.
- H1, **the image of `GC`.** At `GC`, `fl = "idle"` gives `sub = ⟨⟩`,
  `closed` gives `N = Done` (R1⁻) and R2 gives `m = N`. The producer
  part of `PR` is that of `RD`. So, as in LLP 0152 B14 part b, the image
  has `YClosed`, every row read, `YReg = Done` and `YIt = NItems + 2`:
  it satisfies `GT`, and `GT` is stable on the image because `GC` is
  stable.
- H2, **owed completion of the terminal program.** Take the owed
  program of B16 step 3 with `NeedCalls = NItems + 1` and
  `NeedThens = 1 … NItems + 1`. It is admitted, because
  `Calls ≥ NItems + 1`. Its call obligation is `PCalls` and its
  attachment obligation is `PThens`, so `PFairSpec` is `OFairSpec` of
  `FlightSurplusReturnOwed` with `pv`, which constrains no step. The proposed H2 argument assumes the owed completion and stability discussed in B16 step 3. The target is `Len(qsites) ≥ NItems + 1`, which would put the image at `ri = NItems + 1`. By `OutcomeLaw` the site of call `k ≤ NItems + 1`
  has the cell `k − 1`, so it is settled exactly when the cell `k` is
  initialized. The other target is initialization of cells `1 … NItems + 1`. Combining these targets with `GC` requires the proposed stability of all three. K3 of
  B14, which B16 step 3 uses, gives `Len(qbuf) ≥ NItems + 1` there.
- H3, **the goal on the image.** In that state the image has `GT`,
  `ri = NItems + 1`, each item cell initialized (`ItemCells` is
  `1 … NItems`, by K3) and `tc.st = "init"`. `SWriterReady` on the image
  (the safety claim) gives `wch = "init"`. No return definition is
  owed. This is the body of `STerminates`, which is `RTerminates` of
  LLP 0152 B7. This identifies the goal the proposed `SplitTerminates` argument would have to reach.

With `Calls ≤ NItems` the image never has `ri = NItems + 1`, and
`SplitTerminates` fails on every behaviour, as in B14. The explanation gives
no claim about surplus calls or a `then` on a surplus site. B16 describes the proposed composition-level completion when those calls or registrations are owed.

**No fairness of the image and no callback claim.** The explanation does not
show that the image satisfies `STransport`, `SCalls` or `SHandlers` of
the certificate, and it uses none of them. A listener is a flag, as in
LLP 0152 B11. The claim gives no callback call, count or order.
Delivery and order are only those of B8 and of LLP 0160.

**Checks.** `pnpm check` runs, with one record item and three calls,
so one surplus call:

| Model | Properties | Distinct states |
| --- | --- | --- |
| `FlightSurplusReturnSplit` | `SplitLaws`, `SplitRefines`, `SplitListener` | 10,481 |
| `FlightSurplusReturnSplit.alt` | `SplitTerminates` under `PFairSpec` | 10,481 |

Each count is the distinct-state count of a tla-ts 0.0.10 run of the
committed module and configuration archived at
`b0d52cf0381fb229bb750b8e9dd042200fc57a69`, the count of
`FlightSurplusReturnOwed` at the same constants. Each check took about
10 s.

`surplus-return-split.mutants.mjs` has seven faults. Projection: the
result object of the terminal cell counted as a certificate object
(`SplitRefines`); the raw write index `qwi` in place of the dispatched
item rows (`SplitRefines`); the last cell in place of cell `M + 1` as
the terminal (`SplitRefines`); and the program ordinal not cut at
`M + 1` (`SplitLaws`). Client: a yield row that initializes a reserved
record cell with no listener (`SplitListener`). Controller: no
controller obligation (`SplitTerminates`). Program: a program bound of
`NItems` calls (`SplitTerminates`).

Two scratch runs with four calls, the call count of
`FlightSurplusReturn.cfg` in B11, each reported no error on 40,589
distinct states, the count of `FlightSurplusReturn` in B11, in about
38 s each: one for the safety properties and one for
`SplitTerminates`. Four calls reach a call inside a loop wake. The
runs read a scratch copy of the modules before the commit, with
scratch configurations that set `Calls` to 4. Only their logs are
kept. Neither the copy nor the configurations are sealed, so the runs
are not evidence for the committed archive. They are not part of
`pnpm check`.

**Limits of the checks.** As in B14: in `pnpm check`, one item and three
calls give at most one surplus call, at most one extra and at most one
turn of the close loop, and no call inside a loop wake. All runs have
one record item and no text item. The checks are regressions
at the stated bounds. The general claim remains open.

**Scope of the open claims.** The claims concern `FlightSurplusReturn` for every admitted
profile, the liveness claim with `Calls ≥ NItems + 1` under the four
obligations. They are prose arguments, not TLAPS, and not a justified bound. The
liveness argument targets `STerminates` on the image only. It gives no
fairness of the certificate on the image and no completion of a surplus
call or a `then` on a surplus site. That the server, the host and the
program supply the four obligations is a premise. `FlightSurplusYield`
and the demand model of LLP 0151 are not projected, because LLP 0151
has no split certificate. EOF, rejection, a `then` with only a reject
function and the development client are not covered. The link to the
pinned client is the prose of B2–B7 and of LLP 0152 B4 and B11.

### B18: checked bound for a completed program across the return writers

The checked profiles and source replay are in the
[owed return runbook](0152-flight-iterator-record-yields-scalar-return.explainer.md#checked-bound-ruling-for-llps-01520154).
In each profile, one record item with one long field precedes the
terminal. One reader owes four zero-argument calls and a resolve
listener at each site. This is the smallest demand length that can
serve a reserved extra and a different post-close extra in one run.
For the record return, check zero and one long return field separately.
The zero-field case still uses the record writer and allocates its
object when the terminal initializes.

The safety check requires initialized item, terminal and surplus cells
to contain their own rows and exact read sets. Writer initialization
coincides with terminal initialization, rather than submission of the
writer or close of the writable. Only the terminal reads the writer
and its return definitions. The record writer makes a fresh return
object, and the other writers do not. Surplus can use a reserved cell
or allocate a fresh, initialized fast-path result without reading the
writer. The service check requires one joint eventual state with the
writable closed, every row read, the client close loop finished and
every owed site initialized. It uses the weak service, controller and
caller fairness of B15–B16. An already initialized site satisfies the
settlement test without a state-changing attachment. The mixed-route control requires a
reachable completed state with the third call reserved and initialized
by the close loop with a listener already attached, and the fourth
served after that loop finished. With one item, call 2 is the terminal.
Before C dispatch, call 3 reserves the first extra. After C dispatch
and the loop's write and wake end, call 4 is beyond the buffer and takes
the fast path. The witness also requires every site to be settled,
writable close and the full decoded word.

The three ordinary alternate profiles use four calls and four owed
attachments. The runbook's runner derives the inline record profile
from the record alternate by removing the return definition while
retaining the record writer. The historical model runner is
`scripts/check-flight-owed-returns.mjs` at
`b6d3ed7e37d7ec1c6e52be8ac3058befa3b3c0d4`. The production replay at
`95849cd9a7d3a3f224c52dc78988eeb2b5da24fc` uses the React pin of that
archive, `f732f2ad70f3334c7631b4cf7da413b0471521ea`. The replay checks
observable results and the projected controller trace. Exact model read
sets and fairness are credited to the bounded model checks.

- TLA tree/l4/flight-wire/FlightSurplusReturnOwed.tla#ReturnOwnership
- TLA tree/l4/flight-wire/FlightSurplusReturnOwed.tla#CompletedProgram
- TLA tree/l4/flight-wire/FlightSurplusReturnOwed.tla#ExcludeMixedCompletion
- TLA tree/l4/flight-wire/FlightSurplusRecordOwed.tla#ReturnOwnership
- TLA tree/l4/flight-wire/FlightSurplusRecordOwed.tla#CompletedProgram
- TLA tree/l4/flight-wire/FlightSurplusRecordOwed.tla#ExcludeMixedCompletion
- TLA tree/l4/flight-wire/FlightSurplusTextOwed.tla#ReturnOwnership
- TLA tree/l4/flight-wire/FlightSurplusTextOwed.tla#CompletedProgram
- TLA tree/l4/flight-wire/FlightSurplusTextOwed.tla#ExcludeMixedCompletion

### B19: Bounded FIFO byte slicing for the four record-yield returns

Use the four B18 profiles without changing the producer word. Preserve the
hint, stream and root rows, the item text definition and owner, and the
optional return text definition followed by the writer and C. One normalized
pair is one producer entry, but the byte transport can end a slice between
its header and payload or within either. The FIFO receiver can also consume
parts of multiple entries in one slice. For each admitted slice, dispatch
exactly the newly completed prefix of rows, in order, without dispatching
a definition until its byte length is satisfied.

The [byte slicing evidence](0152-flight-iterator-record-yields-scalar-return.explainer.md#record-yield-slices)
states the landmark set and the normalization to B18. A witness can stop
in the length header, stop in a nonempty payload, dispatch multiple rows
from one slice, or consume the entire capture. This evidence adds no
terminal, callback, fairness or composition claim.

`Publish` makes whole entries available. `Receive` can take any
nonempty prefix of those available atoms. It can end at a landmark
inside the text length or after consuming part of its body, or span
multiple row ends after several entries have been published. A
separate return-payload control reaches a partial body of length 2732
in one of the two profiles with a return definition.
`SlicePrefix` compares row ID, tag, length and ending offset to the
expected prefix and checks the partial text framing state. The source
replay compares actual bytes and decoded bodies at the archived
React pin recorded in B18.

- TLA tree/l4/flight-wire/FlightRecordYieldSlices.tla#SlicePrefix
- TLA tree/l4/flight-wire/FlightRecordYieldSlices.tla#ExcludeSliceWitness

<a id="b20"></a>
### B20: Compare five ways to issue two extra calls

TLA tree/l4/flight-wire/TraceSurplusSource.tla#Surplus

On [LLP 0179 B7](0179-flight-surplus-item-layout.explainer.md#b7)
reserve all items, the terminal and two more next calls at root.
In the second program issue the last two calls inside the return
listener instead. In the third issue all calls after EOF. In the
fourth issue both extra calls from the first item listener before
the write index advances. In the fifth reserve only the first extra
call at root and issue the other from its listener. Record how many
answers have arrived at each call. Require one answer per ordinal
in order. Check each value and done bit.

Every extra call reserved before close lacks an own value key in
its result. Calls that take the closed fast path have an own
undefined value. Inside the terminal listener the write index
still equals the number of items. Inside the first reserved surplus
listener the post-increment has already advanced it to the number
of items plus two. Post-EOF calls see the number of items plus one.
The fast path leaves the read cursor at the end of the stored
cells. These are successful calls with returning listeners.

## Boundary contract

**Premises.** P1–P5 of B1 for the outcome law. P6 for reentrant demand
and listeners. P7 for path N. P8 for the observation equality. At the
finite profiles of B11 and B12, the row word of P1 comes from the
producer model and is checked. B12–B17 describe candidate extensions
to other writer and demand profiles, including stability, the
split-certificate mapping, image completion and owed-site service.
R-109 records the two finite step profiles. B18 records the ruled
completed programs. General safety transfer, progress and callback
delivery remain open.

**Outcome rule at the checked profiles.** Call `k` of the single reader gets item `k` for
`k ≤ M`, the terminal for `k = M + 1`, and done with `undefined` for
`k ≥ M + 2`, in every order of rows, calls and attachments. A surplus
call before the latch gets its reserved extra, and a surplus call at
or after the latch takes the fast path. Only the terminal cell reads
the return writer. Only the record writer makes an object for `U`.
Surplus sites are distinct and read no chunk.
Delivery and order only as in B8.

**Not covered.** The limits of B9.

## Sources

- OBSERVED B20, `Source packages/react-client/src/ReactFlightClient.js:4183@bd1b10d8245d`.
- OBSERVED B20, `Source packages/react-client/src/ReactFlightClient.js:4201@bd1b10d8245d`.

- `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4133@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4150@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4171@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4176@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`
  are the controller and `next`.
- `Source packages/react-client/src/ReactFlightClient.js:4077@f732f2ad70f3`
  is the async-iterator method of the iterator.
- `Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`
  make, resolve and initialize the cells.
- `Source packages/react-client/src/ReactFlightClient.js:3243@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`
  decode the done value.
- `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`
  are `then` and the wake.
- The other cited lines are those of LLPs 0126, 0141 and 0151–0154.

## Invariants

Prose-only. The proposed cursor invariant while open sets the buffer
length to the larger of the write and read indexes, and every cell past the write index is a `PENDING`
reservation. From the latch on, no cell is appended. The terminal is
the cell at index `M`, and only it reads the return writer. Each cell
past `M` was reserved by a call before the latch and is resolved once
by the close loop, to done with `undefined`. After the latch the read
index never passes the buffer length, and a read index of at least
`M + 1` equals it.

## Model

`FlightSurplusNext` (B10) is a bounded abstract model of the controller
and its reader, with surplus calls, wakes and independent `then`
calls. `FlightSurplusClient` is the same client over the dispatched
rows. `FlightSurplusYield`, `FlightSurplusReturn` and
`FlightSurplusRecordReturn` (B11) compose it with the producer models
of LLPs 0151, 0152 and 0153 and refine to `FlightSurplusNext`.
`FlightSurplusTextReturn` (B12) composes it with the producer model of
LLP 0154. `FlightSurplusRecordRelation` states the relation of the
induction of B12. `FlightSurplusNextInduction` (B13) states the
strengthened invariant of the B10 laws and checks one step from it at
two small profiles. The historical `FlightSurplusNextProof` run (B13) checked the B10 laws
on `FlightSurplusNext` for every admitted constant with TLAPS. The demand and split models of LLPs 0151 and 0153
stay bounded through `M + 1` (B9), and no refinement links their
clients to `FlightSurplusNext`. `FlightSurplusSplitProjection` (B14)
maps the record and text compositions to the split certificate of
LLP 0153 B11. `FlightSurplusRecordSplit` and `FlightSurplusTextSplit`
check that projection and the completion of its image.
`FlightSurplusRecordOwed` and `FlightSurplusTextOwed` (B15) check the
completion of an owed program on the compositions.
`FlightSurplusWordRelation` (B16) states R1 and R2 of LLP 0153 B13
without the job clauses for any word. `FlightSurplusYieldOwed` and
`FlightSurplusReturnOwed` check the relation of B16 and the owed
completion on the yield and plain-writer compositions.
`FlightSurplusReturnSplit` (B17) maps the plain-writer composition to
the split certificate of LLP 0152 B11 and checks that projection and
the completion of its image.

## Rulings

[R-109](0090-flight.explainer.md#r-109) records the finite
`SurplusInd` and `SafetyLaws` step checks. The broader composition
and liveness arguments do not carry checked credit beyond their
separately ruled profiles.

the surplus-read and late-pipe failures each remain one exact counted FAIL. The all-order coverage coverage requirement is
still unmet, with no qualified pass. No cutoff and no proof reuse claim. The wrapper
shape uses LLP 0126 B1 and LLP 0145 B4 as they stand, and no new ruling. The
[failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the applicable decisions.

## Verification and completion

At bd1b10d8245d, `pnpm flight surplus-source` compares 120 programs. Changing field presence, losing a first-item issue or missing the last reentrant answer violates `Surplus`. These are R-129 observations.

1. **Source explanation.** B2–B9 with the cited lines and LLPs 0126, 0141, 0145 and
   0150–0154. The induction of B12, with LLP 0153 B13. The induction
   of B13. The safety projection of B14, with B12, B13 and LLP 0153
   B12–B13. The liveness projection of B14, with the safety
   projection, `Z` of B12, the B10 laws and LLP 0153 B14. The owed
   completion of B15, with K0–K3 of B14 and the B10 laws. The transfer
   of B16, with Lemma W, B12, B13, K0–K2 of B14, LLP 0153 B14 C0–C6 and
   B15. The projection of B17, with B16, B13, K0, K1 and K3 of B14
   and LLP 0152 B12–B14.
2. **Checks.** Run `pnpm check llp-refs` and `pnpm check pairing`.
   Use `pnpm check` with the selectors below. Check `FlightSurplusNext` with both
   configurations and its mutants
   (`--only FlightSurplusNext --only FlightSurplusNext.alt`),
   the compositions of B11 and their mutants
   (`--only FlightSurplusYield --only FlightSurplusYield.alt --only FlightSurplusReturn --only FlightSurplusRecordReturn`),
   the compositions of B12 and their mutants
   (`--only FlightSurplusTextReturn --only FlightSurplusTextReturn.alt`),
   the step check of B13 and its mutants
   (`--only FlightSurplusNextInduction --only FlightSurplusNextInduction.alt`),
   the projection of B14 and its mutants
   (`--only FlightSurplusRecordSplit --only FlightSurplusRecordSplit.alt --only FlightSurplusTextSplit --only FlightSurplusTextSplit.alt`),
   the owed completion of B15 and its mutants
   (`--only FlightSurplusRecordOwed --only FlightSurplusTextOwed`),
   the transfer of B16 and its mutants
   (`--only FlightSurplusYieldOwed --only FlightSurplusReturnOwed`),
   the projection of B17 and its mutants
   (`--only FlightSurplusReturnSplit --only FlightSurplusReturnSplit.alt`),
   the four-call configurations and their mutants in B18
   (`--only FlightSurplusReturnOwed.alt --only FlightSurplusRecordOwed.alt --only FlightSurplusTextOwed.alt`),
   and the byte-slice model and its mutants in B19
   (`--only FlightRecordYieldSlices`). Run the archive commands for
   the derived inline record case and source replays:

   - B18 model archive: `pnpm --offline exec node scripts/check-flight-owed-returns.mjs <new-report-dir> <native-everystate>`.
   - B18 and B19 source archive: set `NODE_ENV=production` for
     `pnpm --offline exec node scripts/check-flight-owed-returns-source.mjs <pinned-.react-dir> <new-report-dir> <native-everystate>`
     and `pnpm --offline exec node scripts/check-flight-record-yield-slices-source.mjs <pinned-.react-dir> <native-everystate>`.
   - B19 normalized word in the same source archive:
     `pnpm --offline exec node scripts/check-flight-owed-returns.mjs --record-yield-word <new-report-dir> <native-everystate>`.
3. **Gate grading.** Unchanged.
