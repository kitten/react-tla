# Delivered callbacks on successful Flight iterator sites

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

The demand and split models of
[LLP 0151](0151-flight-iterator-record-yields.explainer.md) B12–B13
and [LLP 0153](0153-flight-iterator-record-yields-record-return.explainer.md)
B11–B14 keep a listener as a flag. They state which cells initialize,
not which callbacks run. [LLP 0155](0155-flight-iterator-surplus-next.explainer.md)
B8 gives delivery only for surplus sites.
[LLP 0141](0141-flight-observation-service.explainer.md) B8 gives a
delivery lemma for one cell under premises S1–S3.

This LLP explains a proposed correspondence between the flag and delivered callbacks for the
successful designated and surplus sites of the families of
LLPs 0150–0154, for each handle of
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md), for the
readers of [LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
and for the Blob leaves of
[LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md). It is a
source explanation from the pinned client at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, production profile, for
every finite program in the normal service domain of LLP 0141 B6.

B1 fixes the domain. B2 gives one lemma for the registration,
detachment and dispatch of a callback list. B3 gives the exact count
and argument of each registration. B4 separates eager, late and
deferred grants, and allocation from delivery. B5 separates direct
`then` from promise jobs. B6 covers reentry by returning callbacks. B7 lists the proposed ordering obligations. B8 maps the flag of the models
to delivery. B9 separates schedule-dependent order from observation
equality. B10 gives the limits. B11 carries B2–B7 and B9 to `MX1` of
LLP 0157 B12, one `X` field as the only root field.

B1–B11 add no model, probe or ruling. B12 checks one mixed pair. It gives no cutoff and no
All-order coverage qualified pass.

## Behaviour

### B1: Fix the domain and the premises

Prose-only. A **site** is one `next()` call of one reader and the chunk
that it returns (LLP 0141 B1). The domain is the sites of these
successful handles:

1. a handle of one of the families of LLP 0150 B1, LLP 0151 B1,
   LLP 0152 B1, LLP 0153 B1 or LLP 0154 B1, with its designated sites
   (ordinals `1, …, M + 1`) and its surplus sites (LLP 0155 B5);
2. each single-shot handle of the mixed root of LLP 0156 B1 and B10,
   by its own controller (LLP 0156 B6, B9);
3. each `X` handle of LLP 0157 B1, with any finite number of readers
   (LLP 0157 B4–B5), and the one `X` handle of `MX1` of LLP 0157 B12
   (B11);
4. each handle of items 2 and 3 with the Blob leaves of LLP 0158 B1,
   B12, B13 and B14.

The premises are these:

- **P1–P5** of LLP 0155 B1 for the handle, with P2 replaced by the
  reader structure of LLP 0157 B4 for an `X` handle.
- **NS.** The normal service domain of LLP 0141 B6: every function
  that the client calls returns normally (NT), the program is finite,
  and every cell is in an admitted state.
- **SV.** The writer, read, ping, batch and delivery service of the
  family (LLP 0151 B7–B8, LLP 0152–0154 B7, LLP 0156 B7, LLP 0157 B6,
  LLP 0158 B8), so that the row of each designated cell, `s:C` and
  each row at a Blob ID `b` is dispatched.
- **IN.** Unmodified intrinsics, as in LLP 0145 B1. The program does
  not write a chunk, the prototype of a chunk, `Promise.prototype`,
  `Blob` or `Object.prototype`. So `then` of every chunk is the client
  function, and no parse of an iterator cell calls a function of the
  program.
- **H1–H3** of LLP 0141 B7, for a path-N registration only.

The domain has no throwing callback, no rejection of an iterator cell,
no halt, no abort, no error path of a controller and no development
wrapper.

### B2: Registration, detachment and dispatch of a callback list

Prose-only. Fix an iterator cell `c` of the domain. While `c` is
`PENDING` or `BLOCKED`, its **resolve list** is the array in `c.value`
and its **reject list** is the array in `c.reason`, or none when the
field is `null`. The production `then`
(`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:365@f732f2ad70f3`)
and the steps of the controller give these facts.

**L1, registration.** A call `then(f, g)` on `c` first initializes `c`
if it is a recipe (`RESOLVED_MODEL`). It then reads the state again.
On `INITIALIZED` it calls `f(c.value)` once if `f` is a function, and
ignores `g`. On `PENDING` or `BLOCKED` it appends `f` to the resolve
list if `f` is a function, and `g` to the reject list if `g` is a
function. It makes a new array when the field is `null`. It returns
`undefined`. By IN, the program reaches the lists of `c` only through
this function.

**L2, only program functions.** No step puts an initialization
reference on a list of `c`. A reference is put on a chunk that a parse
looks up by ID
(`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
An iterator cell is in the buffer of its controller, not in
`response._chunks`
(`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
LLP 0151 B13 fact 5). So every entry of a list of `c` is a function
from L1.

**L3, detachment.** Each step that moves `c` out of `PENDING` reads
both fields into locals and then writes new values into them before it
calls a function:

- the text fill `enqueueValue` writes `INITIALIZED`, the new result
  object and `null`
  (`Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`);
- a model fill, `close` at the terminal cell and the close loop call
  `resolveModelChunk`, which writes `RESOLVED_MODEL`, the JSON and a
  response holder
  (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4135@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`).

Each parse starts with `BLOCKED`, `value = null` and `reason = null`
(`Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`).
A completion from `BLOCKED` reads `c.value` and then writes
`INITIALIZED`, the value and a new reason before it calls a function
(`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
So after a detachment, no `then` reaches the detached arrays. They are
only in locals of the running step.

**L4, reattachment on a block.** A write by `resolveModelChunk` with a
resolve list initializes `c` at once. If the parse ends `BLOCKED`, the fill passes
the detached lists to `wakeChunkIfInitialized`
(`Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`).
By L2 its cycle scan finds no reference. At the end of the parse
`c.value` is `null`, because no parse puts a listener on `c` (L2) and
no function of the program runs in the parse (IN)
(`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`).
So the step writes the detached resolve array itself back into
`c.value`, and the reject array into `c.reason`. A later `then` with
`f` appends to that same array (L1). A parse that `then` starts on a
recipe and that ends `BLOCKED` leaves `c.value` `null`, and that
`then` makes a new array. So a blocked cell has at most one resolve
array, with its entries in registration order.

**L5, dispatch.** Every call of a function of a resolve list of `c` is
made by `wakeChunk`
(`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
It is called in three places, each after `c` is `INITIALIZED` and
`c.value` holds the result object `o`:

- the text fill, through `wakeChunkIfInitialized`, when the detached
  resolve list is not `null`;
- `resolveModelChunk` after a parse that ends `INITIALIZED`, through
  `wakeChunkIfInitialized`;
- `initializeBlockedChunk`, when the stored resolve array is not
  `null`.

`wakeChunk` calls each entry in array order as `listener(o)`: one
argument, `o`, and no receiver. It ignores the return value. The array
is detached (L3), so its length does not change during the loop. A
reentrant `then` on `c` sees `INITIALIZED` and acts at once (L1).

**L6, drop.** A reject array is never passed to `rejectChunk`
(`Source packages/react-client/src/ReactFlightClient.js:743@f732f2ad70f3`)
in the domain: no iterator cell becomes `ERRORED` (B1). Each step of L3
overwrites `c.reason`, so the reject array is dropped with no call. A
model fill with no resolve list drops the reject array and leaves a
recipe (LLP 0141 B4).

### B3: Exact count and argument per registration

Prose-only. Let `ρ = then(f, g)` be a path-D registration on the chunk
`c` of a site in the domain, made at any time.

**Proposed delivery obligations.** Under B1 the source transfer would require the following:

1. if `f` is a function, `f` is called exactly once by `ρ`, as
   `f(o)` with no receiver, where `o` is the result object of `c`;
2. `g` is never called by `ρ`;
3. if `f` is not a function, `ρ` gets no call. If `c` is a recipe at
   `ρ`, then `ρ` still initializes `c` (B4).

The count is per registration, not per function. A function that is
registered twice on `c` is called twice, once for each registration.

*Explanation.* `c` reaches `INITIALIZED`. For a designated cell, LLP 0155 B5
and SV give its row and the dispatch of `s:C`. A model parse succeeds,
by LLP 0151 B4 for an item, LLP 0152–0154 B4 for the terminal and
LLP 0155 B5 for a reserved extra. On a handle of items 2–4 an outcome
can also hold nested records, dense arrays and text or binary leaves
(LLP 0157 B1 item 1), which LLP 0151 B4 does not cover. A text or
binary definition precedes its first referring model (LLP 0107 B2),
and the regular queue keeps that order under every cut (LLP 0134 B8).
So such a parse reads it initialized and does
not wait on it. A parse that ends `BLOCKED` on a
Blob completes when the last missing row at a `b` is dispatched
(LLP 0158 B6, B13 and B8). A fast-path chunk is `INITIALIZED` at the
call (LLP 0155 B4). So S1 and S3 of LLP 0141 B8 hold, and S2 holds
because the domain has no halt.

Take the state of `c` at `ρ`. If `c` is `INITIALIZED`, L1 calls `f`
once and returns. If `c` is a recipe, L1 initializes it first, and
then `c` is `INITIALIZED` or `BLOCKED`. If `c` is `PENDING` or
`BLOCKED`, L1 appends `f`. The array that holds `f` is detached once
(L3). The array holds `f`, so it is not `null` at the detachment. So
the step dispatches it once (L5), or reattaches it (L4), and then
`initializeBlockedChunk` dispatches it once. By NT and a finite program, each
earlier entry returns, so the loop reaches `f` (LLP 0141 B5). After
the dispatch the array is in no field, so `f` is not called again
through `ρ`. No other step calls `f` through `ρ`: L2 and L5. By L6 `g`
is never called.

The proposed delivery would give registrations on `c` the stored `o`, using the single write to `c.value` of LLP 0141 B4. Its cross-reader correspondence uses the shared designated and retained surplus cells described in LLP 0157 B4–B5. Two different sites
of a single-shot handle never share a chunk (LLP 0155 B6).

### B4: Eager, late and deferred grants

Prose-only. The **grant** of a registration is the step in which its
function is called. The **allocation** of `o` is the step that makes
the result object. They are different steps in general. Fix a
designated or surplus cell `c` and its write: the item fill, `close`
at the terminal or the close loop at an extra.

**Eager.** The resolve list of `c` is not `null` at the write. A text
fill makes `o` in the write and dispatches the list in the write. A
model write parses at once (L3, L4). If the parse ends `INITIALIZED`, it
makes `o` and dispatches the list in the write. The grant is inside
the write: in an item fill while cell `w` is written and `w` is not yet
incremented, in `close` after the latch with `w = M`, or in the close
loop with `w = j + 1` for extra `j` (LLP 0155 B7, LLP 0157 B4).

**Late.** The resolve list of `c` is `null` at the write. This holds
when no call reserved `c`, or when no `then` with `f` reached `c`
before the write, also when only reject functions did. A text write
makes `o` and `INITIALIZED` in the write and calls nothing. A model
write leaves a recipe, with no result object. The first `then` on the
recipe, with or without `f`, by path D or in a job J1 of path N, parses
it inside that call of the program. If the parse ends `INITIALIZED`,
the recipe was ready: the parse makes `o`, and if that first `then` has
`f`, L1 grants `f` in the same call, after the parse and before the
`then` returns. If the parse ends `BLOCKED`, `f` goes on a new array,
and its grant is deferred (below). Each later `then` with `f` on the
`INITIALIZED` cell is granted inside its own call, before that `then`
returns. A fast-path chunk is made `INITIALIZED` with `o` by its call
(LLP 0155 B4), so each grant on it is late.

**Deferred.** A parse of `c`, eager or late, ends `BLOCKED`, because the
model at some Blob ID `b` of LLP 0158 is missing at the parse. Then `o`
is made in that parse, with the positions of the missing Blobs still to
fill. The resolve array waits on `c` (L4). Each row at a missing `b`
makes its Blob and fills its position, and then decrements the
dependency count
(`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
The row that removes the last dependency calls
`initializeBlockedChunk`, which dispatches the array (L5). For a
return, this goes through the outline chunk and the terminal reference
(LLP 0158 B13). So the grant is in the dispatch of that row, at a step
boundary of every controller. For a return it is after the latch
(LLP 0158 B6). Every Blob position of `o` is filled before the grant.
A cell of LLPs 0150–0154 without Blob leaves is never deferred: its
parse reads only initialized definitions or chunk `U` (LLP 0151 B4,
LLP 0152–0154 B4). A cell of a handle of items 2 and 3 without Blob
leaves is never deferred either: its text and binary definitions are
installed before its parse (LLP 0107 B2 and LLP 0134 B8, as in B3). A surplus cell reads no chunk (LLP 0155 B6) and is
never deferred.

**Summary.** The grant kind of `c` depends on whether a function was
attached before the write, and on whether the rows at the Blob IDs come
before the parse. Both depend on the schedule. In each kind, `o` is
made once, before every grant on `c`, and each registration with `f`
is granted once (B3). A `then` with no `f` on a recipe makes `o` and
grants nothing. So allocation can happen with no delivery.

### B5: Direct then and promise jobs

Prose-only. A path-D registration is a call of `then` on the chunk by
the program, or by `catch` or `finally` of `Promise.prototype`
(LLP 0141 B1). Its grant is a call by the client, in a client step or
inside the `then` call (B4).

A path-N registration is native promise resolution with the chunk
(LLP 0141 B7). Under H1, job J1 calls `then` with two resolve
functions, both present. So J1 is a path-D registration, and B3 gives
one call of the resolve function with `o` and no call of the reject
function. The grant kind of J1 is fixed by the state of `c` when J1
runs, not when the program evaluated `await`. The resolve call settles
the native promise. Under H2 it fulfills with `o`. Under H3 one job J2
runs the code after the `await`, or the reaction, with `o`. A job
runs only when no other code is running (H1). So J2 is never inside a
client step or inside the `then` of J1.

So the program code of a path-N registration never runs inside a fill,
`close` or row dispatch. Only the resolve function of J1 does. The
count is the same as for path D: one resolve call and one J2 for each
path-N registration.

### B6: Reentry by callbacks that return

Prose-only. A function granted by B4 can call `next()` and `then` on
any reader of any handle, and can register on any cell. By NS each
such call returns.

- A `then` on `c` during the dispatch of `c` acts at once (L1). It is
  a nested call, not an entry of the running array.
- A `then` on another `INITIALIZED` cell acts at once. A `then` on a
  recipe parses it inside the callback. That parse reads only its own
  definitions, chunk `U` or a Blob chunk (LLP 0155 B6, LLP 0158 B6). It
  can end `BLOCKED`, and that cell is then deferred. A `then` on a
  waiting cell appends to its list.
- A `next()` inside a wake gets the site of its ordinal: LLP 0155 B7
  for a single-shot handle, LLP 0157 B4 for an `X` handle, and
  LLP 0156 B6 for a call on another handle, which is at a step
  boundary of that handle.

These cases explain the proposed B3 extension to registrations made inside a callback, using the same argument correspondence. Each dispatch loop ends, because each entry returns and the
array is fixed (L5). This covers only callbacks that return. It does
not cover a callback that throws or reentrant input (P4).

### B7: Proposed ordering obligations

Prose-only. Under B1 the source argument concerns the following order obligations:

1. **One array.** The functions of one resolve array of `c` are called
   in registration order, in one loop. The array holds the functions
   attached while `c` was `PENDING` and, after L4, while it was
   `BLOCKED`.
2. **Immediate grant.** A path-D registration on an `INITIALIZED` cell
   is granted before its `then` returns. So a registration made by
   entry `i` of a running array of `c`, on `c`, is granted before entry
   `i + 1`. Call order on one cell is not registration order in
   general.
3. **Allocation first.** `o` is made before every grant on `c` (B4).
4. **Close.** In `close`, an eager grant of the terminal comes before
   the close loop resolves any extra. The loop handles the extras in
   increasing index order, and all eager grants of one extra, with
   their nested calls, return before the next extra is resolved
   (LLP 0141 B9 item 2, LLP 0155 B8). A deferred grant of the terminal
   comes after the whole loop, in a later row dispatch (LLP 0158 B6).
5. **Rows.** Eager grants that are inside row dispatches follow the
   order of those rows (P1, P4). This orders eager item grants of one
   handle by ordinal when none is deferred.
6. **Jobs.** For path N, J2 runs after J1 and after the step that calls
   the resolve function (LLP 0141 B9 item 4).
7. **Own write.** A late grant on `c` follows the write of `c`: the
   item fill in the dispatch of its row, or `close` or the close loop
   in the dispatch of `s:C`. A late grant on a fast-path chunk follows
   the latch, which the dispatch of `s:C` sets. A late grant can be
   inside a later part of that same dispatch, when a callback that the
   dispatch wakes makes the `then` (B6, LLP 0157 B4), but never before
   the write.
8. **EOF.** Eager and deferred grants are inside row dispatches. Each
   row is dispatched in a data callback of the Node stream
   (`Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`).
   The end callback closes the response
   (`Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:144@f732f2ad70f3`),
   and it comes after the last data event
   ([LLP 0093](0093-flight-wire.explainer.md), concrete delivery). So
   every eager and deferred grant comes before EOF.

Nothing else is ordered. In particular there is no order between a late
grant and any row other than the write of its own cell, between cells
of one handle when a grant is late or deferred, between handles,
between path D and path N, or between a late grant and EOF. A deferred
item can be granted after a later item or `C` (LLP 0158 B6). The order
of grants is not part of any compared observation (LLP 0141 B9).

### B8: The flag of the models is the eager grant

Prose-only. LLP 0151 B12–B13 and LLP 0153 B11–B14 keep a listener flag
on a cell, and initialize a written cell at once only when it is set.
The flag stands for a non-null resolve list at the write. The families
of those models have no Blob leaves, so no cell is deferred (B4). Two
consumers must be kept apart.

- **Fused consumer.** `DSpec` of `FlightYieldDemand` (LLP 0151 B12–B13)
  and of `FlightRecordReturnDemand` (LLP 0153) fuses each call with its
  `then`. A call before the write reserves the cell with the flag set.
  A call after the write initializes a resolved cell in the same step.
  So `DSpec` covers only two cases: a `then` with `f` attached to a
  reserved cell before its write, and a first `then` made with the call
  after the write. It has no reserved cell without a flag, no
  attachment after the write to a cell reserved before it, and no
  reject-only `then`.
- **Split consumer.** `SplitSpec` of LLP 0153 B11 separates the call
  `SCall` from the attachment `SThen`. A call reserves a cell with no
  flag. `SThen` on a pending cell with no flag sets the flag, and
  `SThen` on a resolved cell initializes it, with or without `f`. A
  reject-only `then` on a pending cell, a second `then` on a marked
  cell and a `then` on an initialized cell change no modelled variable,
  so they are stutters. So `SplitSpec` also covers a reservation with
  no attachment before the write, and a first attachment after it.

Neither model has a reject-only action. B2–B4 then give this reading of
each model state and step:

- **Flag set at the write.** Each registration with `f` in the list is
  granted exactly once, with `o`, inside the step that writes the cell.
  So at the end of each step that the model shows as the
  initialization of a flagged cell, every such registration has had
  its one call.
- **Flag clear at the write.** No function is called in the write. A
  model cell stays resolved (a recipe). The first `then` of any kind
  initializes the cell: the call step of `DSpec`, or `SThen` of
  `SplitSpec`. If that `then` has `f`, its late grant is inside that
  step (B4). Each later `then` with `f` is a stutter of the models, and
  its grant is inside its own call.
- **A reject-only `then`.** On a pending cell it is a stutter of
  `SplitSpec`. In the source it adds only to the reject list, which is
  dropped with no call (L6). On a resolved cell it is the first `then`,
  so it is the step `SThen` that initializes the cell, with no grant.
  `DSpec` has no such `then`.

So the models need no change for delivery. The proposed reading associates initialization with eager grants and the `then` steps after the write with late grants. Their checks and prose arguments are unchanged. They still
have no call past `M + 1`. Surplus sites are B3 with LLP 0155 B5.

### B9: Schedule-dependent order and observation equality

Prose-only. Take an input of the domain and two completing schedules,
as in LLP 0155 B9, LLP 0157 B7 or LLP 0158 B7. Assume P8 of LLP 0155
B1, and that the calls and registrations of the program do not depend
on the order of its callbacks.

**Pairing.** A registration is named by the program, not by the trace:
by its handle, its reader, the invocation ordinal of the call that
returned its chunk, and its index in the sequence of registrations of
the program. The site of the registration is fixed by that ordinal
(LLP 0155 B5, LLP 0157 B4). Its position in the trace is not part of
the name, because the interleaving of rows, calls and grants differs
between schedules. An induction on the program is the candidate argument for matching named registrations. The proposed correspondence then uses B3 and B5 to compare call counts and the result of each paired ordinal. Agreement on delivered outcomes would require both parts.

**Identity.** Within one schedule, the registrations on one chunk get
one object `o` (B3). Across schedules, the same object is not claimed.
The proposed cross-schedule comparison uses the designated-cell correspondence of LLP 0157 B5 relation 1 to match aliases across readers of an `X`. At surplus ordinals two readers share a
retained cell exactly when it was reserved before `C`, which depends
on the schedule (LLP 0157 B5, relation 3). A surplus wrapper also
differs in shape between a reserved extra and the fast path
(LLP 0155 B5). Wrapper identity and shape are outside the observation
(LLP 0126 B1, LLP 0145 B4, LLP 0157 B5). The proposed comparison excludes the shape and identity of surplus wrappers.

The schedules need not agree on the grant kind (B4), the step of a
grant, the step that makes `o`, the trace order of registrations, or
the order of grants across cells (B7). These are schedule facts. This
LLP claims no order equality between schedules. It
adds a delivery statement to the compared observation of the family,
and it changes no post-rejection service, surplus-read failure or late-pipe failure result.

### B10: Limits

Prose-only. This LLP does not cover:

- a callback that throws, an unadmitted state, reentrant input or a
  write to client state;
- rejection of an iterator cell, Rejecting X, the error path of a
  controller, EOF or abort before `s:C`, halt and cancellation;
- the development wrapper of `then`, profiling, debug rows and
  authored ledger use;
- the root chunk, Promise-result chunks and collection chunks of
  [LLP 0159](0159-flight-blob-root-fields.explainer.md), which are not
  iterator sites.
  [LLP 0161](0161-flight-chunk-callback-delivery.explainer.md) covers
  them;
- the internals of `finally` beyond the one registration of
  LLP 0141 B1;
- a time bound, concrete reachability of a schedule, a cutoff or a
  a pass for all arrival orders.

### B11: Corollary for one `X` as the only root field

Prose-only. Let `MX1` be the input of LLP 0157 B12: the root `R` has
exactly one own field, it holds an `X` field of LLP 0157 B1 item 1,
and items 1 and 3–6 of LLP 0157 B1 hold. So the field has any finite
number `r ≥ 0` of readers with fixed call counts, and its outcomes have
no Blob leaf. The `MB1` of LLP 0158 B12 with an `X` field and no Blob
leaf is `MX1` (LLP 0158 B12 item 4).

**Proposed transfer.** The B2–B7 and B9 obligations concern sites of the one handle of
`MX1`, under the premises of B1. The proposed production delivery requires one call to the resolve function of each such path-D registration, with its site’s result object and no receiver.
Its reject function is never called. A path-N registration gets one
resolve call and one J2. Each grant is eager or late.

*Check that no step uses a second field.* B1 item 3 names the handles
of LLP 0157 B1, and item 2 of LLP 0157 B1 asks for a second field. No
step of B2–B9 uses that item. Each step uses facts about one cell, one
controller and its readers, or the client source:

1. **Premises.** `MX1` is the input `M` of LLP 0156 B10 with `k = 1`
   (LLP 0157 B12 item 2). So P1–P5 of LLP 0155 B1 hold for the handle,
   with P2 replaced by the reader structure of LLP 0157 B4, which
   LLP 0157 B12 item 3 gives for `MX1`. SV for an `X` handle is
   LLP 0157 B6, which LLP 0157 B12 item 4 gives for `MX1`. NS, IN and
   H1–H3 are premises on the program, the callbacks and the
   intrinsics. They do not mention the other fields of the root.
2. **B2.** L1–L6 are facts about one cell `c` and the client source.
   L2 uses that an iterator cell is in the buffer of its controller,
   not in `response._chunks`. This holds for every controller.
3. **B3.** The explanation uses the row of each designated cell and the
   dispatch of `s:C` (LLP 0155 B5 and SV), the successful parse of each
   cell of the handle, and, for the readers of an `X` handle, the
   shared cells of LLP 0157 B4–B5. Each of these is per handle, and
   LLP 0157 B12 item 3 gives LLP 0157 B4–B5 for `MX1`. The clause for
   a parse that ends `BLOCKED` on a Blob is vacuous, because no outcome
   has a Blob leaf.
4. **B4.** The eager and late kinds use the write of the cell and the
   write index of LLP 0155 B7 and LLP 0157 B4. The deferred kind needs
   a missing model at a Blob ID of LLP 0158. The handle has no such ID,
   so no grant on a site of `MX1` is deferred.
5. **B5 and B6.** B5 is about path N, H1–H3 and jobs. In B6 a nested
   `next()` gets the site of its ordinal by LLP 0157 B4. The clause for
   a call on another handle (LLP 0156 B6) is vacuous: there is one
   handle.
6. **B7.** Items 1–3, 6 and 7 are facts about one cell. Item 4 is the
   `close` of one controller. Item 5 uses P1 and P4 of the handle.
   Item 8 uses the Node stream and LLP 0093, not the root. The clauses
   about deferred grants are vacuous.
7. **B9.** A registration is named by its handle, reader, ordinal and
   index. With one handle the handle part is constant. The outcome of
   each ordinal and the alias relations are those of LLP 0157 B5 and
   B7, which LLP 0157 B12 items 3–4 give for `MX1`.

B8 reads the models of LLPs 0151 and 0153, which have no `X` handle.
This corollary does not use it. No model run checks `MX1`
(LLP 0157 B12).

<a id="b12"></a>
### B12: Compare every iterator callback on a mixed pair

TLA tree/l4/flight-wire/TraceMixedCallbacks.tla#CellWake

On [LLP 0157 B30](0157-flight-repeatable-x-readers-mixed-root.explainer.md#b30)
register twice on the first cell. Within the first callback register
again on that cell and, except for the delayed reader, ask for the
return. Ask for a surplus result inside each terminal callback.
Check the entire sequence of reader, registration, row and ordinal.
Each item waits through its Blob part to row 9 or 12. Terminals
arrive at row 19 or 21, or at the post-EOF demand at 22.
The repeat registration runs before the second registration on a
pending cell in production and after it in development. On the late
reader the production terminal and surplus calls even precede the
second registration. The expected sequence includes the delayed
reader's callbacks. Other returning programs remain open.

## Boundary contract

**Premises.** B1: P1–P5 of LLP 0155 per handle, normal service (NS),
the service of the family (SV), unmodified intrinsics (IN), and H1–H3
for path N.

**Proposed delivery and order.** The source correspondence would give each path-D registration with a resolve function one call with its site’s result object and no receiver. It would give no reject call and no call to a registration without a resolve function. Its path-N counterpart requires one resolve call and one J2, with the ordering obligations of B7. R-108 and R-105 delimit the checked profiles.

## Sources

- OBSERVED B12, `Source packages/react-client/src/ReactFlightClient.js:723@bd1b10d8245d`.
- OBSERVED B12, `Source packages/react-client/src/ReactFlightClient.js:4096@bd1b10d8245d`.

- `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:365@f732f2ad70f3`
  are `then` and its state branches.
- `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:743@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`
  call or reattach the lists.
- `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`
  resolve, parse and complete a chunk.
- `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`
  record and fill a dependency.
- `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
  and `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:144@f732f2ad70f3`
  read the Node stream and close the response at its end (B7).
- `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4135@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`
  are the controller.
- LLPs 0141, 0151–0158 give the cell outcomes, the parses and the
  service that this LLP composes.

## Invariants

Prose-only. The proposed B1 correspondence requires one detachment and at most one ordered dispatch per resolve array, with its cell result object. Its path-D obligation requires one resolve call per matching registration and no reject call.

## Model

B12 uses TraceMixedCallbacks. The abstract model of LLP 0141 checks the list rules for one
cell with no `BLOCKED` state. The models of LLP 0151 B12–B13 and
LLP 0153 B11–B14 are read through B8 and are not changed.

## Rulings

[R-108](0090-flight.explainer.md#r-108) records the one-cell notification profiles and [R-105](0090-flight.explainer.md#r-105) records exact successful iterator service profiles. The every-size callback claims described here remain open.

the surplus-read and late-pipe failures each remain one exact
counted FAIL. All-order coverage remains open with no qualified pass. No cutoff
and no proof reuse.

## Verification and completion

At bd1b10d8245d, `pnpm flight mixed-callbacks` checks six sequences per build. Dropped, duplicate and retargeted callbacks violate `CellWake`. These are R-129 observations.

1. **Source explanation.** B2–B9 and B11 with the cited lines and LLPs.
2. **Checks.** Run `pnpm check llp-refs` and `pnpm check pairing` on
   the exact committed archive. The mixed replay above covers B12 only.
3. **Gate grading.** Unchanged.
