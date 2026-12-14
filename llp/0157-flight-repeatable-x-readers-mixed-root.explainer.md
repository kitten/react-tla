# Successful repeatable X fields with several readers in the mixed Flight root

**Type:** Explainer
**Status:** Active
**Systems:** webpack Node main Flight at React `f732f2ad70f3334c7631b4cf7da413b0471521ea` (Q18), with conditional development transfers

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open under Q67–Q69.

[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B10
composes single-shot iterator fields with the Promise, collection, Date
and symbol parts of the
[LLP 0134](0134-flight-producer-word-certificate.explainer.md) joint
root, and B12 bridges the pinned ledger flag for that mixed input. Both
leave a repeatable `X` open. [LLP 0130](0130-flight-repeatable-iterator.explainer.md)
describes one successful `X` with exactly two readers as the only root
field, with ledgers off.

This LLP describes, at React `f732f2ad70f3334c7631b4cf7da413b0471521ea`,
a mixed root where one or more fields are successful ordinary `X`
fields, each with any finite number of readers, beside at least one
other admitted successful field. B2–B3 reuse the server results of
LLP 0156 with the iterable in place of the generator. B4 derives the
shared slot array and the per-reader cursors from the client source for
every number of readers. B5 separates outcomes from identity. B6 gives
service, B7 the completed agreement and B8 the ledger flag bridge. B9
is a finite abstract model. B10 lists the open cases and B11 separates
source arguments, imported lemmas and execution premises. B12 explains why the argument does not
use the other field, and gives the corollary for one `X` as the only
root field, with any finite number of readers, in both ledger
profiles. B13 transfers the case of one `X` field with two readers
beside one single-shot field to development builds. B14 extends that
transfer to every finite positive number of readers of the `X` field,
with one reader as a separate claim. B15 extends it to several `X`
fields and single-shot fields in one development root. B16 adds `X`
fields with no reader to those roots. B17 adds the root Blob fields,
Dates and registry symbols of LLP 0156 B33 and B34 to the roots of B15
and B16. B18 adds valid Dates to the item and return trees of the
production subclass `MXO` of `MX` that underlies B15 and B16 (`MXT`),
and to the roots of B15 and B16 (`MXFT`, `MXZT` and their `-P`
classes). B19 adds those Dates to the roots of B17 (`MXSBT`, `MXSBQT`,
`MXSDT` and their `-P` classes). B20 adds them in production to the
ordinary part of `MX` (`MXET`) and to the root Blob fields of
LLP 0159 B1 over that part (`MXRET`), with `k ≥ 2`. B21 gives separate
claims for one `X` field beside a nonempty ordinary part of `MX`, with
no root Blob field, with `r ≥ 1` readers (`MXE1T`) and with no reader
(`MXE1T0`). B22 gives separate claims for one `X` field with the root
Blob fields of LLP 0159 B1, over `MX` beside a nonempty ordinary part
(`MXRE1T` and `MXRE1T0`) and over `MX1` of B12 (`MX1RT` and
`MX1RT0`), each with `r ≥ 1` and with `r = 0` readers.

B1–B22 explain proposed source transfers under the stated premises and
representation bounds. B9 checks three abstract call programs. B23–B29
cite fixed-program evidence with their own observation and service
bounds. Q62 remains unmet, with no qualified pass or Q60 cutoff.

## Behaviour

### B1: Fix the class

Prose-only. Let the **mixed input with `X`**, `MX`, be the mixed input
`M` of LLP 0156 B10, with its premises, but with these changes to its
iterator fields `f1, …, fk`, `k ≥ 1`:

1. **Field kinds.** Each field is a single-shot field of LLP 0156 B1,
   or an **`X` field**. An `X` field holds a fresh plain async iterable
   `Ii` of LLP 0130 B1: its only protocol member is a stable own
   `Symbol.asyncIterator` data property. That function returns a fresh
   native async generator `gi` with `gi ≠ Ii`. Only the walk calls it,
   once. `gi` satisfies LLP 0126 B1 for its field, with outcomes in
   the LLP 0107 record, dense array and native binary leaf domain. So
   it has no Blob leaf of LLPs 0127–0128.
2. **At least one `X`, beside another field.** At least one field is
   an `X` field. The root has at least one other admitted successful
   field: another iterator field, or a field of the ordinary part of
   LLP 0156 B10 item 3.
3. **Distinct and disjoint.** The premises of LLP 0156 B1 item 1 and
   B10 item 3 hold with both `Ii` and `gi` in place of the generator.
   So all iterables and generators are distinct, each `Ii` is held
   only by its field, each `gi` only by the result of its one method
   call, and no outcome tree holds `R`, an iterable, a generator, a
   Promise or an object of another part.
4. **Fixed outcomes and no cross effects.** LLP 0156 B1 items 2 and 3
   hold for each `gi` and for the method function of each `Ii`.
5. **Readers.** For an `X` field the call program fixes a finite
   number `ri ≥ 0` of calls of the factory of the decoded iterable.
   Each call makes one **reader**. Reader `ρ` makes a fixed finite
   number `c(i,ρ)` of no-argument `next()` calls on its own iterator.
   A factory call can come at any time after the root is observed,
   also after `C` or EOF. A call can come from a listener of any
   reader of any handle. The counts do not depend on outcomes,
   settlement order or the identity of a returned value. A
   single-shot field keeps its one reader of LLP 0156 B1 item 4.
6. **Ledger flag.** The pinned build has the flag on. The premise of
   no authored ledger use is the execution premise of LLP 0156 B12,
   applied also to the method function of each `Ii`.

Rejection, Ordinary Rejecting `X`, Blob leaves, hints, aliases across
outcomes and the other open cases of B10 are outside the class.

### B2: The walk of an X field and job isolation

Prose-only. The root walk of field `fi` sets the task model to `Ii`
(`Source packages/react-server/src/ReactFlightServer.js:4742@f732f2ad70f3`),
misses the dedupe map and writes the path entry of `Ii` below `R`
(`Source packages/react-server/src/ReactFlightServer.js:5059@f732f2ad70f3`).
LLP 0130 B2 shows that the walk of such a plain iterable reaches the
async branch
(`Source packages/react-server/src/ReactFlightServer.js:5185@f732f2ad70f3`)
in the unkeyed context
(`Source packages/react-server/src/ReactFlightServer.js:2735@f732f2ad70f3`).
That branch calls the method of `Ii` once
(`Source packages/react-server/src/ReactFlightServer.js:2778@f732f2ad70f3`)
and passes `Ii` and `gi` to the serializer of single-shot fields
(`Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
The serializer compares the two objects only to choose the start tag
(`Source packages/react-server/src/ReactFlightServer.js:2003@f732f2ad70f3`).
Every other step is the same as for a generator field: the stream task
copies the model `Ii`, so its creation writes the by-value entry of
`Ii` at its own ID
(`Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`),
the start row is queued
(`Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`),
and the first `next()` call of `gi` runs in the root walk
(`Source packages/react-server/src/ReactFlightServer.js:2134@f732f2ad70f3`).

The generator `gi` is never a dedupe key, because no walk visits it.
Only its outcomes are walked. The proposed LLP 0156 B2 transfer to
`MX` substitutes `Ii` for `gi` and expects these keys: `R`, the iterables, the
generators of single-shot fields, the objects of the ordinary part and
the objects of the return trees of each handle. Each walk hits only
keys of its own part, and the only hit of a handle is its return
outline root at its own ID. The `modelRoot`, row size, task set and
abort facts of LLP 0156 B2 items 3–5 do not depend on the start tag.

The method call is authored code of the root job. It returns the generator
inside the walk before the serializer starts. B1 item 4 supplies the
fixed-outcome and no-cross-effect premises for the call in the server
transfer. With the ledger flag on, B1 item 6 supplies the separate
premise of no authored ledger use by the method.

### B3: IDs, the word and the debt on the server

Prose-only. The `X` tag costs the same as `x` (LLP 0130 B2). The proposed transfer of LLP 0156 B3–B5 to the handles of `MX` uses
the following correspondence: the stream of
field `fi` has ID `si = i`, the maximum ID of the handles is
`k + Σi (Ri + Di)`, the start rows precede the root, each job pushes one
block of its own handle, the rows at `si` are the items of `gi` and
then `C`, each stream task holds its own stop unit, and the empty-row
successors hold. The start row of an `X` field is `si:X`. With the
ordinary part, LLP 0156 B10 gives the total bound `AM` and the
LLP 0134 B8 token and rank inductions, with the iterable as the
private handle key.

No reader and no call reaches the server. The client has no demand
edge to the producer (LLP 0130 boundary contract), and the producer
makes exactly `ni + 1` calls of `gi` whatever the readers do. So the
number of readers and calls changes no ID, no pending unit, no row and
no flush.

### B4: One slot array per handle, one cursor per reader

TLA tree/l4/flight-wire/FlightRepeatableReaders.tla#Storage
TLA tree/l4/flight-wire/FlightRepeatableReaders.tla#SiteLaw

The row `si:X` calls `startAsyncIterable` with `false`
(`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`).
That call makes one buffer, one closed latch and one write index for
the handle
(`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`)
and installs the iterable, not an iterator, at `si`
(`Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`).
Each call of the factory makes a new iterator with its own read index
`0`
(`Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`).
A factory call reads no cell. Rows at `si` reach only this controller
(LLP 0156 B6).

Fix one `X` handle with `n` items and `t = n + 1`. Write `w` for the
write index, `L` for the buffer length, and for each reader `ρ` write
`dρ` for its read index and `mρ` for its number of `next()` calls so
far. A reader that does not exist yet has `dρ = mρ = 0`, which is also
the state of a new reader. Indices are zero-based and call ordinals are
one-based.

**Open lemma.** At each client step boundary before the latch,
`L = max(w, maxρ dρ)` and `dρ = mρ` for each reader. Cell `j < w`
holds the assignment of ordinal `j + 1`. Every cell `j ≥ w` is a
pending cell that a call reserved. A step boundary is a point outside
every wake that a fill or `close` of this handle starts. The last
clause, the **pending clause**, is a step-boundary fact only (see the
wake transient below).

*Explanation.* Induct on the steps. Initially all counts are `0`. An item
fills cell `w` in place if `w < L`, and otherwise appends it, then
increments `w`
(`Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4135@f732f2ad70f3`).
A call by `ρ` appends one pending cell only if `dρ = L`, returns cell
`dρ` and increments only `dρ`
(`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
A factory call adds a reader with `dρ = 0 ≤ L`. Each step keeps the
equations. So a reader at an index below `L` takes the cell that is
there, the same cell that another reader reserved or that an item
filled, and adds no reservation. A call inside a wake is treated by
the wake transient, and it also keeps the equations.

**Wake transient.** An item that fills a reserved cell `w` in place
writes the cell first. A text or binary value sets the cell
`INITIALIZED`
(`Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`).
A model resolves the cell and, because the cell has a resolve listener,
initializes it eagerly
(`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
Only then does the cell wake its listeners
(`Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`),
and only after the wake returns does the fill increment `w`. So during
the wake, cell `w` is already written and `w` is not yet incremented.
The pending clause does not hold for `j = w` then, and this LLP does
not claim it during a wake. If the eager initialization leaves the
cell blocked, the wake attaches the listeners again and calls no
function of the program before the increment.

The candidate reentrant extension uses these wake conditions:

1. **Equations.** The write changed no cursor and no length. Cell `w`
   exists because a call reserved it, so `L = maxρ dρ > w`. A nested
   call keeps `L = max(w, maxρ dρ)` and `dρ = mρ`, as in the argument.
2. **Site law.** A nested call by `ρ` takes cell `dρ` if `dρ < L`, and
   otherwise appends a pending cell at `L`. If `dρ = w`, it takes the
   cell that was just written, and that is the cell of its ordinal
   `w + 1`. With one reader this cannot happen, because the call that
   reserved cell `w` already moved the only cursor past `w`
   (LLP 0155 B7). With several readers a reader that lags at `w` can
   take the written cell inside its wake.
3. **No other write.** Row dispatch is not reentrant, so a nested call
   starts no fill. No nested call changes `w`, fills a cell or removes
   one.

The fill increments `w` on return from the wake. That increment is
the candidate restoration step for the open lemma.

**Latch lemma.** By LLP 0156 B4 the `n` items of the handle precede
its `C`, so `w = n` when `C` dispatches. `close` sets the latch, fills
or appends cell `n` with the terminal, increments `w` to `t`, and then
resolves every cell from `t` to `L - 1` with done and `"$undefined"`,
incrementing `w` before each one
(`Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4176@f732f2ad70f3`).
So the length after the latch is `LC = max(t, maxρ mρ)`, with the
counts at the latch. A call after the latch never appends, so `L`
stays `LC`. The latch and the terminal write run with no program
function between them, and a wake runs after the write of its cell
(LLP 0155 B5).
The terminal has the same transient. If a call reserved cell `n`,
`close` writes it in place and wakes its listeners before it
increments `w` to `t`. During that wake the latch is set, `w = n` and
`L = LC` is fixed. A nested call with `dρ < LC` takes cell `dρ`, which
is the written terminal cell for a reader at `n`. A call with
`dρ = LC` takes the fast path. The close loop increments `w` before it
resolves each surplus cell, so during the wake of surplus cell `j`,
`w = j + 1`.

**Closed lemma.** After the latch a call by `ρ` with `dρ < LC` returns
cell `dρ` and increments `dρ`. A call with `dρ = LC` returns a new
`INITIALIZED` chunk with the result `{done: true, value: undefined}`
and does not change `dρ`
(`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
So `dρ = min(mρ, LC)` after the latch.

**Site law.** `SiteLaw` checks the three abstract B9 profiles. The
proposed source correspondence maps call ordinal `k` to cell `k - 1`
if `k ≤ LC`, and to a fresh invocation-owned fast-path chunk otherwise.
A call before the latch contributes to the maximum at the latch, so
`k ≤ LC`. Cell `k - 1` holds item `k` for `k ≤ n`, the terminal for
`k = t`, and a reserved surplus for `k > t`. Only a surplus ordinal
can change its selection route with timing. A fast-path call has
`k > LC ≥ t`. The model numbers cells from one.

**Reentrant calls.** A call from a listener that a fill or the close
loop wakes is an ordinary call of its reader at that point. Row
dispatch is not reentrant, so it cannot start another fill. During the
wake of an item or of the terminal, `w` still names the written cell
(wake transient). During the wake of a surplus cell, the loop has
already advanced `w` past that cell, and `L` is fixed. So a nested call
by another reader can select the written cell, a surplus cell that the
loop has not reached, or, after the latch, a fast-path chunk. The loop
still resolves each reserved surplus cell with done (LLP 0130 B3).
The proposed callback extension would preserve the length and cursor
equations, the latch and closed lemmas and the site law during a wake.
It requires the pending clause only at step boundaries. B9 omits wakes.

**Bounds.** Require `t ≤ 2^32 - 1` and `L + 1 ≤ 2^32 - 1` at every
append before the latch, for the combined demand of all readers of the
handle, as in LLP 0130 B3. Neither bound is a Q60 cutoff.

### B5: Outcomes and identity

TLA tree/l4/flight-wire/FlightRepeatableReaders.tla#SharedDesignated
TLA tree/l4/flight-wire/FlightRepeatableReaders.tla#SingleReaderNoRetainedRead
TLA tree/l4/flight-wire/FlightRepeatableReaders.tla#CursorAgrees
TLA tree/l4/flight-wire/FlightRepeatableReaders.tla#CompletedAgrees

**Outcome law.** `CursorAgrees` and `CompletedAgrees` check the B9 profiles.
The proposed source extension uses the site correspondence of B4 to
assign item `k` of `gi` for `k ≤ n`, the generator's return value at
`t`, and done with value `undefined` for `k > t`. A
reserved surplus cell parses its done JSON and reads no chunk
(LLP 0155 B5). The proposed law makes the ordinal `k` the only input to this outcome choice.

Three identity relations are separate:

1. **Designated cells are shared.** `SharedDesignated` checks shared cell `k - 1` for calls `k ≤ t` in the three abstract B9 profiles. The proposed source extension would identify that cell across readers and schedules beyond those profiles.
   Within one run the same initialized cell supplies the same result
   object and decoded allocations (LLP 0130 B4). Across runs compare
   the alias partition of named allocations.
2. **One reader never repeats a site.** Two calls of one reader get
   different cells, because the cursor advances, or a new fast-path
   chunk.
3. **Surplus sites can be shared or not.** For `k > t`, two readers
   that both make call `k` get the same retained cell exactly when
   `k ≤ LC`, and otherwise two different fast-path chunks. `LC` counts
   the calls made before the latch, so it depends on the schedule. A
   retained surplus cell gives `{done: true}` with no own `value`
   member, and a fast-path chunk gives `{done: true, value: undefined}`
   (LLP 0155 B5).

**Retained reads after `C`.** With two or more readers a call after
the latch can read a surplus cell that another reader reserved before
the latch. This happens for the next ordinal `k` when `t < k ≤ LC`. So the
statement of LLP 0155 B5 that a call at or after the latch never gets
a reserved extra holds for a handle with one reader, where
`LC = max(t, mρ)` and every later surplus call has `k > LC`. It does
not hold for an `X` with two or more readers. This LLP does not use it
for `X`.

**The certified observation.** For each `X` handle the observation is
the root and the handle, and for each reader its calls and their
outcomes, with the alias partition of the named allocations. Surplus
outcomes hold no named allocation. The chunks and iterator-result
wrappers are synthetic allocations outside the named allocation
partition of LLP 0126 B1. LLP 0145
B4 and LLP 0130 B4 apply the same statement to wrapper shape and
wrapper identity. This LLP applies these statements as they stand. It
adds no ruling and does not use R-087 for wrappers.

**Exact dependency.** If a ruling put the identity of a returned chunk
or wrapper, or the own `value` member of a wrapper, into the Q63
observation, then relation 3 would make the surplus calls of an `X`
with two or more readers schedule-sensitive. The class would then have
to exclude programs in which two readers of one `X` both make a call
past `t`. Relations 1 and 2 and the outcome law would not change.

### B6: Demand, service and completion

TLA tree/l4/flight-wire/FlightRepeatableReaders.tla#EventuallyCompletes

Readers are local to the client. Under the producer and transport
service of LLP 0156 B7, every row reaches the client in FIFO order.
`EventuallyCompletes` checks that all fixed model calls are issued and
their tags are nonpending under the weak fairness in B9. A handle with
no call has no obligation in that predicate. The model can reach
completion while rows for an uncalled handle are still outstanding. The
root model reads only installed handles. Each designated cell is filled
by its own row. Each reserved surplus cell is resolved by the close
loop of its own handle. A fast-path chunk is initialized when it is
made. Item and return initialization follows LLP 0126 B4 and
LLP 0110 under writer service. These cases explain the proposed settlement of program calls with the outcomes of B5 under each reader’s demand, subscription and observation service.

Complete receipt does not imply observation, and EOF grants nothing.
After complete receipt the close sweep at EOF finds the latched
controller and returns at once, and it does not discard the retained
cells (LLP 0130 B5). So a factory call, demand, subscription or
observation after EOF uses the retained array and the lemmas of B4.
Calls on one handle from a listener of another handle are the
cross-handle calls of LLP 0156 B6. The reentrant transfer must account
for wakes returning to the interrupted fill or close loop. A callback
that throws or never returns falls outside this successful service argument.

### B7: Completed agreement

Prose-only. Take an input of `MX` and two completed schedules with any
job order, flush cut, byte partition, interleaving of rows with
factory calls, `next()` calls and attachments, any reentrant demand of
B4 and EOF at any time after complete receipt. By B1 item 5 the
program has the same reader-local call ordinals in both schedules.
The proposed comparison matches B5 outcomes and the alias partition by
field, reader and ordinal. It also requires the proposed LLP 0156 B6 transfer for single-shot
handles and the LLP 0156 B10 and LLP 0134 B8 transfers for the ordinary
root, results and alias partition. The proposed comparison would align the two schedules on the certified observation of B5 if those correspondences are discharged. They can differ in relation 3 of B5 and
in wrapper shape, which are outside that observation.

### B8: The ledger flag bridge extends to MX

Prose-only. Take `MX` in the pinned build with the flag on, with the
premises of LLP 0156 B12. An `X` field adds three things to the steps
of `M`:

1. **The method call.** It is authored code in the root walk, where
   `currentUnit` is the root unit. By B1 item 6 no execution under a
   unit of this request calls a function that React `cache` wraps, a
   ledger API or a hint, so the method call reaches no cache hook and
   no request resolution.
2. **Dedupe entries of the iterable.** The walk writes the path entry
   of `Ii` and the stream task writes its by-value entry (B2). No
   later walk meets `Ii` (B1 item 3). So no alias arm of LLP 0156 B12
   item 4 runs for it, and `recordUnitReference` is not called.
3. **The start tag `X`.** The client takes case `X`
   (`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`),
   not a ledger tag
   (`Source packages/react-client/src/ReactFlightClient.js:6088@f732f2ad70f3`).

The readers and their calls touch no server state (B3). So each step of
`MX` is a step of LLP 0156 B12, or one of the three steps above, which
keep `J1`–`J6` of LLP 0156 B12. The proposed transfer of LLP 0156 B12 to `MX` targets the following correspondence: the flag adds no ID, pending unit, row, wait or service
dependency, and the client gets the word of the ledger-off build.

### B9: The abstract model

Prose-only. `FlightRepeatableReaders` has two handles in one merged
regular word. Handle 1 is an `X` with several readers. Handle 2 is a
single-shot `x` with one reader. The root walk queues both start rows
and then the root. Each later job adds the next same-ID row of one
handle, in any job order. The client dispatches the word in order.
Each handle has one buffer, one write index, one latch and the fixed
length at the latch. Each reader has its own cursor. A call at the open
boundary reserves one pending cell, a reader at a reserved index takes
that cell, and a call at the closed boundary takes a fast-path chunk
that only its invocation owns.

All three configs use `SPECIFICATION Spec` and `CHECK_DEADLOCK FALSE`.
RootWalk enqueues both starts and the root, Emit appends the next row
of one handle, and Dispatch consumes the next queued row. Call can run
after root dispatch while its reader has unissued calls. Factory
acquisition is implicit. Each handle contributes its start, its item
rows and one terminal row.

| Profile and config under `tree/l4/flight-wire` | f1 X items / calls per reader | f2 x items / calls | Projected rows | Max buffer length f1 / f2 | Generated / distinct states |
| --- | --- | --- | --- | --- | --- |
| main, `FlightRepeatableReaders.cfg` | 1 / `3, 3, 1` | 1 / 3 | 7 | 3 / 3 | 113157 / 37754 |
| alt, `FlightRepeatableReaders.alt.cfg` | 2 / `1, 4` | 0 / 2 | 7 | 4 / 2 | 8503 / 3193 |
| zero, `manual-configs/FlightRepeatableReaders.zero.cfg` | 0 / `0, 2` | 0 / 0 | 5 | 2 / 1 | 97 / 61 |

The zero profile has a reader with a zero call budget. B1, B12 and B16
also propose cases with no factory readers. The zero config lists the
six invariants of B4–B5 and the B6 property. Main and alt additionally
list both B23 invariants. The state counts are for Everystate 0.4.7.

| Checked property | Guard and observation |
| --- | --- |
| `Storage` | For each open handle, length is the maximum of its write index and its readers' cursors, and each cursor is the issued count. Once latched, the length equals the saved close length, at least `T`, the write index equals that length, and each cursor is capped there. |
| `SiteLaw` | For every issued ordinal `k`, the selection is the handle's one-based cell `k`, or its own `Fast(reader, k)` after latch with `k > lenC` and `k > T`. |
| `SharedDesignated` | Both readers of the same handle have issued `k ≤ T`. Their selected sites agree. |
| `SingleReaderNoRetainedRead` | A handle has exactly one reader, at an ordinal marked late by Call. Only an invocation-owned fast site or an ordinal at most `T` is allowed. The guard applies to f2, with late surplus reachable in main and alt and no f2 calls in zero. |
| `CursorAgrees` | Each issued ordinal reads `Pend` or its exact certificate tag. |
| `CompletedAgrees` | Once all reader budgets are issued and no issued outcome is `Pend`, every issued call reads its exact certificate tag. |
| `EventuallyCompletes` | Under Spec every execution eventually reaches that same completion predicate. |
| `TerminalAtClose` | Once a reader has issued `T`, its selection is the designated terminal cell, pending while open and the return tag after that handle latches. |
| `SurplusAtClose` | For every issued `k > T`, a fast site requires latch and `k > lenC` and reads done. The retained arm selects in-bounds cell `k`, pending before latch and done afterward. |

SafetySpec consists of Init and stuttering-closed Next. Spec adds weak
fairness of the combined Producer action, Dispatch and each reader's
Call. Each nonstuttering Producer step consumes a finite part of the
bounded program, so the combined fairness premise suffices here without
separate fairness per handle. The `mixed-iterators` runner checks
invariants under SafetySpec and liveness under Spec.

For the main f1 witnesses both long readers can reach ordinal 3, its
only surplus ordinal. Issue ordinal 3 before C on one reader to
reserve cell 3, dispatch C, then issue ordinal 3 on the other reader
to violate `NoLateRetainedRead` and `NoSharedSurplus`. Dispatch C
before either ordinal 3 to give both readers fresh sites and violate
`SurplusAlwaysShared`. Both pair predicates require distinct readers
of the same handle and issued ordinals above `T` through 4. The shell
launcher checks the three exclusions separately under main's Spec
with its ordinary invariant and property lists removed.
The `mixed-iterators` runner checks exclusions under SafetySpec and
adds two on alt. Issue f1's fourth call before C to exceed `T = 3`
and violate `NoXReservedSurplus`, or make it after C with length 3
to violate `NoXFastSurplus`. Only the long f1 reader reaches that
ordinal. These violations establish reachability in the abstract programs.

The ten fault controls in
[repeatable-readers.mutants.mjs](../tree/l4/flight-wire/repeatable-readers.mutants.mjs)
target excess reservations, fast-path cursor advance, early fast-path
selection, per-reader cell copies, a post-latch append, a shared
cursor, a terminal copied into surplus cells, an unfilled reserved
cell under liveness, removal of the terminal result, and an unfilled
alternate surplus under safety. They require the named property's
diagnostic in the selected main or alt profile.

The observation map sends a physical start to a handle, a same-handle
item or C to its ordinal tag, and a reader's no-argument call to its
retained cell or invocation-owned fast key. Model cell `k` maps to
JavaScript index `k - 1`. The finite state records tags and selection
equality. It erases physical IDs beyond the two stream IDs, scalar
writers, bytes, pending debt, ordinary siblings, method calls, actual
factory acquisitions, initialization, attachments, wakes, pressure,
EOF and the ledger flag. B23 checks the projection on fixed native
traces.

### B10: Open cases

Prose-only. Each case is outside `MX`. The second part names its first
missing premise. The list is not complete.

- **Ordinary Rejecting `X` beside other fields, and rejecting
  generators.** An order fact for E, in the error queue, against
  regular rows of other handles and of the ordinary part, and a bridge
  for the error path under the flag. Q64 stays the one counted FAIL
  for its exact input.
- **Blob leaves in `X` outcomes.** The source proposals are in
  [LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md) for
  benign public Blob leaves beside at least one other iterator field,
  by its B12 for one `X` as the only root field, and by its B14 for
  one `X` beside an ordinary part.
  Other Blob cases stay open with the first missing premises of
  LLP 0158 B10.
- **Call programs that depend on outcomes or identity.** A program
  whose counts depend on settlement order or on whether two returned
  values are the same object. B7 then fails at its first step.
- **Wrapper or chunk identity in the observation.** See B5, exact
  dependency.
- **Other iterables.** A getter or a non-stable method, a method that
  returns a non-native iterator or the iterable itself (which is a
  single-shot field), a second method call, or `next()` with an
  argument.
- **Hints, aliases across outcomes, first-seen objects in yields,
  authored ledger use, a stopped writable and the excluded lanes.** As
  in LLP 0156 B10 and B12. LLP 0156 B14 covers public hint calls that
  the generators make before they first suspend (`MXH`), with the
  relaxed execution premise EH.
  [LLP 0162](0162-flight-final-tree-lift.explainer.md) B22 carries
  `MXH` to the final tree for the container, with no claim on host
  effects. LLP 0156 B15 covers the same calls for `MX1` of B12
  (`MX1H`), and LLP 0162 B24 carries `MX1H` to the final tree for the
  container. A hint in the method function of an `X` field and the
  other limits of LLP 0156 B14 stay open.

### B11: Source explanation, family lemmas and premises

<a id="b11-argument-family-lemmas-and-premises"></a>

Prose-only.

- **Explained in prose.** The walk of an `X` field and its isolation (B2), the
  server facts with the iterable key (B3), the open, latch and closed
  lemmas and the site law for any number of readers (B4), the outcome
  law and the three identity relations with retained reads after `C`
  (B5), service (B6), completed agreement (B7), the extension of the
  ledger bridge (B8), the corollary for one `X` as the only root
  field (B12), the development roots `MXD` and `MXD-P` (B13), their
  extension to any positive reader count (B14), to several fields
  (B15), to `X` fields with no reader (B16), to root Blob fields,
  Dates and registry symbols beside them (B17), and the Dates in
  outcomes of `MXT` and its development classes (B18), their join
  with the root families of B17 (B19), and their production join with
  the ordinary part of `MX` and the root Blob fields of LLP 0159 B1
  (B20), and with one `X` field beside a nonempty ordinary part of
  `MX` (B21), and with one `X` field and root Blob fields over `MX` or
  over `MX1` (B22).
- **Taken from family LLPs.** The plain iterable walk of LLP 0130 B2,
  the per-handle certificate of LLP 0126 B2–B4, the single-shot and
  mixed results of LLP 0156 B2–B7, B10 and B12, the surplus parse and
  wake order of LLP 0155 B5, the shared-cell identity of LLP 0130 B4,
  the retention of LLP 0130 B5, LLP 0100 framing, the LLP 0135 flush
  cut and the LLP 0134 B8 inductions, and within B18 the Date steps of
  LLP 0126 B10 and B11, LLP 0156 B35 and the Date facts of LLP 0130
  B16 and B17, and within B19 also LLP 0156 B36, and within B20
  LLP 0156 B37, the Date allocations of LLP 0133 B1 and B4 and the
  Blob steps of LLP 0159 B2–B9, and within B21 LLP 0156 B38,
  LLP 0130 B16 and the Date allocations of LLP 0133 B1 and B4, and
  within B22 LLP 0156 B39, LLP 0130 B16, the Date allocations of
  LLP 0133 B1 and B4 and the Blob steps of LLP 0159 B2–B9.
- **Assumed.** The premises of LLP 0156 B11 and B12, the array bounds
  of B4, a call program that is fixed by the author (B1 item 5), and
  service of each reader's demand, subscription and observation. These
  premises restrict the source argument. Q62 retains its own legal schedules.

Each class inherits the B4 representation bounds and the B6 service
premises for its admitted calls.

| Rules | Additional premises | Proposed observation |
| --- | --- | --- |
| B1–B8 | Plain private iterable, isolated successful jobs, fixed factory and call counts, healthy FIFO transport, and the ledger flag on with no authored ledger use | B5 values and named aliases by handle, reader and ordinal, with the applicable ordinary part |
| B12 | One `X` field with the same isolation, call and transport premises. Use the ledger-off premises of LLP 0134 or the pinned flag-on premises of B1 item 6. | B5 values and named aliases for the single handle, by reader and ordinal |
| B13–B16 | Development profiles, DX, restricted ordinary trees, no array return, and the stated reader and handle counts | B5 and the ordinary root. A zero-reader field contributes its handle with no call outcomes. |
| B17 | B15 or B16 with the root family premises, including NL only in the stated Promise-bearing default-development class | B5 plus the admitted Blob, Promise, Date and registry-symbol observations. DS applies to Date-text byte claims. |
| B18–B19 | Fresh valid outcome Dates in the specified placements, with a separate native Date at each authored slot. B19 also retains B17's root family premises. | Date kind and epoch for serviced outcome slots, with proposed aliases by handle, ordinal and slot path across readers. |
| B20–B22 | The specified production bases, ordinary part and root Blob families, fresh valid outcome Dates, and the no-array-return premise | The applicable root observations plus the Date outcome map for serviced sites. A zero-reader field contributes no outcome sites. Ordinary Date aliases retain their ordinary-family map. |

### B12: Corollary for one `X` as the only root field

Prose-only. Let `MX1` be `MX` with B1 item 2 replaced by this: the root
`R` has exactly one own field, and it holds an `X` field of B1 item 1.
`R` has no other iterator field and no ordinary part. Items 1 and 3–5
of B1 are unchanged, and item 6 applies to the flag-on arm below.
The field has any finite number `r ≥ 0` of readers with fixed call
counts, and its outcomes have no Blob leaf.

**Proposed transfer.** The extension would apply B2–B8 and the B5
observation to `MX1` both with ledgers off under LLP 0134 and with the
pinned flag on and no authored ledger use.

*Check that no step uses B1 item 2.* No step of B2–B8 cites B1
item 2. Each step that mentions other fields becomes vacuous or keeps
its argument with `k = 1`:

1. **B2.** The walk of the one field is the walk of B2. The keys of
   the dedupe map are `R`, `I1` and the objects of the return tree of
   the handle. Each lookup of the handle misses or hits its own outline
   root. No argument uses a second key set.
2. **B3.** The single-shot counterpart of `MX1` is an input of `M` in
   LLP 0156 B10 with `k = 1` and an empty ordinary part. The transfer
   replaces its generator key with `I1`.
   LLP 0134 admits a root with only one iterator field, and LLP 0156
   B10 admits `k ≥ 1`. The induction of LLP 0156 B3 has one handle,
   so `s1 = 1` and the maximum ID is `1 + R1 + D1`. The stop unit, the
   empty-row successors and the flush facts of LLP 0156 B4–B5 do not
   use a second handle. They give the single-field word of LLP 0130 B2.
3. **B4–B5.** The lemmas, the wake transient, the site law, the outcome
   law and the three identity relations are facts about one controller
   and its readers. They read no other field.
4. **B6–B7.** Service is per handle. In B7 the clauses for single-shot
   handles and for the ordinary part are vacuous.
5. **B8.** The three added steps are steps of the one field. The
   LLP 0156 B12 induction is stated for `M` with `k ≥ 1`. Its alias
   arms run only in the ordinary part, which is empty here, so they do
   not run. The transfer would need `J1`–`J6` and their consequences
   for this profile.

With `r = 2` and ledgers off, `MX1` is inside the class defined by
LLP 0130 B1. The proposed corollary targets any finite `r` and the
pinned flag-on build. It does not cover
Blob leaves (LLP 0130 B1 admits them, B1 item 1 here does not),
Ordinary Rejecting `X` or the Q64 input, which stay as LLP 0130 and
LLP 0134 B7 state them. The `FlightRepeatableReaders` profiles all
have a second handle, so no model run checks `MX1`.

### B13: Development mixed roots with one `X` field, `MXD` and `MXD-P`

Prose-only. B13 transfers the development argument in LLP 0156 B27 and
LLP 0130 B12–B13 to a narrow subclass of `MX`. It is a source explanation at the pin of a proposed extension to arbitrary finite number of items, calls and ordinary
nodes. It reads committed source with `git show`. It uses no build,
probe, model or gate, and it adds no runtime evidence. No model checks
it.

**Inputs.** An input of `MXD` or `MXD-P` is an input of `MX` (B1) with
these restrictions:

1. **Two fields.** `k = 2`. One field is an `X` field of B1 item 1 with
   exactly `r = 2` readers, with the call program of B1 item 5. The
   other field is a single-shot field of LLP 0156 B1 items 1–5, with
   its one reader.
2. **Ordinary part, no alias and returns.** Items 1–3 of the inputs of
   LLP 0156 B27. So the ordinary part holds only LLP 0107 records,
   dense arrays, scalars, text and native binary leaves, with no
   Promise, Map, Set, Date, registry symbol, Blob, thenable or hint
   call. The walks visit each authored identity once, and no return is
   an array. The outcomes have no Blob leaf (B1 item 1).
3. **DX.** The iterable `I` of the `X` field has no own `_debugInfo`
   property, as in input item 4 of LLP 0130 B12. With the default
   intrinsics of LLP 0126 B5, `Object.prototype` gives none, so a read
   of that key on `I` gives `undefined` and runs no authored code.
4. **`MXD`.** The profile of LLP 0156 B27 input item 4: the conditional
   development profile of LLP 0126 B5 item 1, profiling and ledgers off,
   under DN, AH, MS and S. DN covers the root task, the method function
   of `I` and every job of both handles.
5. **`MXD-P`.** The profile of LLP 0156 B27 input item 5: the unpatched
   default `NODE_DEV` bundles under LLP 0126 B9 items 1–6. Item 3 is
   read as the execution premise of LLP 0156 B12 for `k = 2`, applied
   also to the method function of `I` (B1 item 6). Item 4 covers every
   job of both handles.

`MXD` uses the conditional development profile. `MXD-P` uses the
unpatched default bundle under its execution premises.

**Server.**

1. **Jobs.** Server item 1 of LLP 0156 B27 applies. The method call of
   `I` runs in the root job and changes no Flight state (B2). So B2
   holds for each handle, and each stream task takes the steps of
   LLP 0126 B6 items 1–4 for its own field. Each later step of either
   handle calls `next()` through line 70 of
   `Source packages/react-server/src/ReactFlightCallUserSpace.js:60@f732f2ad70f3`.
2. **Walk of `I` and captures.** The walk of `I` makes the `__proto__`
   key check (line 4744 of
   `Source packages/react-server/src/ReactFlightServer.js:4732@f732f2ad70f3`)
   and reaches the async branch at
   `Source packages/react-server/src/ReactFlightServer.js:5185@f732f2ad70f3`
   before the development plain-object checks at lines 5213–5243. So
   `I` makes no capture (LLP 0130 B12 server item 1). The generator
   returned by its method is never walked (B2). Let `P` count the authored record identities
   in `R`, in the ordinary part, in the model items of both handles and
   in every non-undefined return, as in LLP 0156 B27 server item 2. So
   there are at most `2P` captures, and `Δ = 2P × (4S + 7)`.
3. **The read of `_debugInfo`.** In development,
   `serializeAsyncIterable` reads `_debugInfo` of its iterable argument
   (lines 2019–2024 of
   `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
   For the `X` field that argument is `I`, and DX makes the read give
   `undefined`. For the single-shot field it is the generator, which
   has none by the default intrinsics (LLP 0156 B27 server item 5). So
   `forwardDebugInfo` at line 2022 is called for neither field. This
   read is the only development step that the `X` field adds to the
   steps of a single-shot field. The start tags are `X` and `x`
   (line 2029).
4. **IDs, counter and lengths.** Server item 3 of LLP 0156 B27 holds
   with `k = 2`: the root walk reserves the two stream IDs in field
   order from the one counter. The `X` tag costs as `x` (B3), so `A`
   of LLP 0130 B2 is the charge of the `X` handle. The readers and
   their calls reserve no ID (B3). `AM'` is
   `2 + Σi (Ri + Di)` plus the number of text and binary definitions of
   the ordinary part. The largest reserved ID is at most `AM' + Δ`.
   Require `AM' + Δ ≤ 2^31 - 1` and the main length bound of that
   item.
5. **Word, order and pressure.** Server item 4 of LLP 0156 B27 holds.
   The regular queue holds the word of B3, with the start row `si:X`
   for the `X` field. A capture of a job of handle `i` precedes `Ci`
   on main unless an in-loop write returns `false`. It can follow the
   `C` of the other handle. After a `false` write it can also follow
   `Ci`. The readers change no row and no flush (B3).
6. **`MXD-P`: `N`, timing and no forwarding.** The request has one `N`
   row. The import, hint and ledger queues are empty, so `N` is the
   first row on main (LLP 0156 B27 server item 5). The tasks are the
   root task, the two stream tasks and at most two return outlines.
   Each is made with `timed` false. A stream task is never retried.
   No step reaches `pingTask`, `deferTask`, a thenable path, the Blob
   path, a component render, an error or an abort. `forwardDebugInfo`
   is not called (item 3). The no-forwarding step of LLP 0156 B27
   server item 5 thus covers the authored iterable `I` by DX, besides
   the generators, records and dense arrays of the input by the default
   intrinsics. So no timing `D` row is queued, no regular unit is
   added, nothing is forwarded and no async-sequence lookup runs.
7. **`MXD-P`: ledgers.** LLP 0156 B12 applies with `k = 2` (LLP 0156
   B27 server item 6), with the three added steps of an `X` field of
   B8. No later walk meets `I`, and with no alias no walk reaches an
   alias arm. So every dirty reference stays `null`. The two
   development reads of LLP 0126 B9 hold.
8. **Debt and close.** Server item 7 of LLP 0156 B27 holds: the last
   regular row is the last `C`, no capture is queued after it, close
   waits for the debug units, and EOF follows every diagnostic row. In
   `MXD-P`, `N` adds one debug unit, and `N` reserves no ID.

**Client.**

1. **Routing.** Client item 1 of LLP 0156 B27 holds. The row `si:X`
   calls `startAsyncIterable` with `false`
   (`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`),
   and the row of the single-shot field calls it with `true`
   (`Source packages/react-client/src/ReactFlightClient.js:6079@f732f2ad70f3`).
   Each start row makes a new initialized stream chunk (lines 3915–3921
   of `Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`),
   which adds one to the pending count
   (`Source packages/react-client/src/ReactFlightClient.js:969@f732f2ad70f3`).
2. **Debug writes on values.** The chunk value at the `X` start row is
   the client iterable. The chunk value at the single-shot start row is
   an iterator of
   `Source packages/react-client/src/ReactFlightClient.js:4082@f732f2ad70f3`.
   Each has an async-iterator method, so
   `Source packages/react-client/src/ReactFlightClient.js:3670@f732f2ad70f3`
   puts the entries of the handle on its `_debugInfo`. Whether that
   property exists, and its length, depend on the schedule. The two
   readers of the `X` field get iterators from factory calls
   (`Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`).
   These are not chunk values, so no debug call writes to them. The
   other chunk values are those of LLP 0156 B27 client item 2, and the
   entries of their chunks stay on the chunks. So no decoded authored
   value differs from production.
3. **Eager root.** Client item 3 of LLP 0156 B27 holds. The parse of
   chunk 0 reads the two installed handles and the definitions
   installed before it.
4. **Retention.** Client item 4 of LLP 0156 B27 holds with `k = 2`. A
   reserved cell of the `X` handle comes only from `createPendingChunk`
   at line 4216 of
   `Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`,
   and a reader at an index below the buffer length takes the cell
   that is there (B4). So a cell adds one to the pending count
   (`Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`)
   once, whichever of the two readers reserves it. A model fill or a
   close-loop fill removes one (line 1027 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`),
   and a direct fill removes none. A fast-path extra is not counted. So
   the count is at least one from `getRoot` to the last `C` of both
   handles, and every regular row is processed with a strong reference
   to the response.
5. **Callbacks.** The development `then`
   (`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`)
   attaches the passed callbacks to a fresh native wrapper Promise
   (line 363), and only the wrapper closures (lines 351–362) go to the
   listener list of the chunk. The resolve closure sets `_debugInfo` of
   the wrapper to the array of the chunk and resolves the wrapper with
   the stored chunk value: a result object of a cell, the fresh
   `{done: true, value: undefined}` of a fast-path extra, or `R`. None
   has `then` (LLP 0107, LLP 0126 B5). So under MS each passed resolve
   callback gets exactly one call, in a later job, with that object.
   No function of the program runs inside a row step, a fill, a wake or
   the close loop. So every factory call and every `next()` call on
   either handle, also a call from a listener of the other handle,
   comes at a step boundary of both controllers. There the open lemma
   of B4 holds with its pending clause. The wake transient and the
   reentrant calls of B4 do not occur for program calls in `MXD` and
   `MXD-P`. The listeners of both readers on one designated cell get
   the one stored result object (B5 relation 1). The close loop calls
   only wrapper closures, which return, so it reaches every reserved
   cell. `trackUsedThenable` writes nothing to these chunks, because
   each has an array `_debugInfo` (LLP 0126 B8).
6. **Late service.** Service after the last `C` or EOF reads no weak
   reference, for each handle as in LLP 0130 B12 client item 6. A
   closed controller does not reach `createPendingChunk` (line 4208 of
   `Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`).
   A fast-path extra reads no response. A resolved cell initializes
   with the response that its reason holds strongly (line 1033 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`
   and line 1342 of
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   No `D` row arrives (LLP 0156 B27 client item 1), so no chunk has a
   debug chunk and
   `Source packages/react-client/src/ReactFlightClient.js:1117@f732f2ad70f3`
   does nothing. If the response was collected, the data entry drops
   the remaining diagnostic rows and `close` returns early
   (`Source packages/react-client/src/ReactFlightClient.js:472@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`).
   Otherwise the sweep of
   `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
   does not visit the cells in the buffers, and its calls to the two
   controllers return at their closed latches (B6). So root
   observation, a new reader of the `X` field, a first subscription and
   a resumed reader of either handle can be serviced after EOF.
7. **`MXD-P` bookkeeping.** The `N` row only sets the time origin. Each
   chunk, every cell and fast-path extra included, gets an own
   `_children` array (line 314 of
   `Source packages/react-client/src/ReactFlightClient.js:309@f732f2ad70f3`).
   When the pending count falls to zero, `releasePendingChunk` sets the
   100 ms initial-render timer (lines 588–591 of
   `Source packages/react-client/src/ReactFlightClient.js:578@f732f2ad70f3`),
   and a new reserved cell clears it (lines 557–560 of
   `Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`).
   These writes touch chunks and the response, not decoded values, and
   the timer only extends retention.
8. **Agreement and liveness.** The proposed client transfer would
   assign each `X` reader the B5 outcome at call `k` and the single-shot
   reader the LLP 0156 B6 outcome. It targets B7 agreement on the B5
   observation and B6 completion under LLP 0156 B27 client item 7. The `_debugInfo` of each
   handle, the debug fields of chunks, the wrappers, `_children`,
   `_timeOrigin`, `_pendingInitialRender` and the timers are outside
   that observation. B13 makes no ruling on whether a comparison
   includes them.

**Proposed transfer.** The open correspondence would apply B2–B7 to
`MXD` and B2–B8 to `MXD-P`, with the merged main word of server item 5
(`N` first in `MXD-P`), the bounds of server item 4, the debt of server
item 8, and the retention, callbacks and late service of the client
items. No ID,
debt unit or row depends on the readers. No new observation and no
ruling.

**Limits.** Each names its first missing fact where it is known.

- **Other reader counts.** B13 claims only `r = 2`. B14 covers every
  finite `r ≥ 2` and, separately, `r = 1`. B16 covers `r = 0` in
  roots of B15, and LLP 0130 B15 covers it for `MX1`.
- **Other field sets.** Several `X` fields and more than one
  single-shot field are not claimed in B13. B15 covers them for
  `ri ≥ 1` and B16 for `ri ≥ 0`. `MX1` of B12 in development is
  covered for `r ≥ 1` by LLP 0130 B14 (`SXR`, `SXR-P`, `SXR1` and
  `SXR1-P`) and for `r = 0` by LLP 0130 B15 (`SXR0` and `SXR0-P`),
  under DX and with no array return.
- **Array returns.** The `_debugInfo` property that the move defines on
  a decoded array return (LLP 0126 B8). No ruling.
- **Other families.** Promises, collections, Dates, symbols, Blobs,
  hints and aliases beside an `X` field in development. B13 does not
  check their development steps. B17 covers the root Blob fields,
  Promise-result Blob fields, Dates and registry symbols of LLP 0156
  B33 and B34 in the roots of B15 and B16.
- **Ordinary Rejecting `X`.** B13 does not check the development error
  path. Q64 stays a counted FAIL.
- **Other iterables.** An iterable outside DX: the read of item 3 can
  run authored code or forward debug data.
- **Other profiles.** Replay, a debug channel, a `startTime` option,
  the patched build, authored console calls, authored ledger use,
  failure, abort and release builds, as in LLP 0126 B9.
- **Renderer lift.** No LLP 0162 lift to development and no Q61 claim.
  `RJ` of LLP 0162 B3 is the first missing fact.

### B14: Development mixed roots for any positive reader count, `MXR`, `MXR-P`, `MXR1` and `MXR1-P`

Prose-only. B14 extends B13 from two readers of the `X` field to every
finite positive number of readers. It is a positive source explanation at the pin. It reads committed source with `git show`. It uses no
build, probe, model or gate, and it adds no runtime evidence. No model
checks it.

**Inputs.**

1. **`MXR` and `MXR-P`.** An input of `MXD` or `MXD-P` (B13), with
   input item 1 of B13 changed: the `X` field has a fixed finite number
   `r ≥ 2` of readers, with the call program of B1 item 5. The other
   items of B13 stay: `k = 2`, one single-shot field with its one
   reader, the ordinary part of LLP 0156 B27 items 1–3 with no alias,
   no array return, DX and the two profiles.
2. **`MXR1` and `MXR1-P`.** The same, with exactly `r = 1`. These
   classes are separate claims below.

The production base is `MX` of B1, whose item 5 admits any finite
`ri ≥ 0`. B14 covers positive counts and B16 supplies the zero-reader
proposal. `MXR` and `MXR1` use the conditional profile. Their `-P`
classes use the unpatched default bundle under the same premises as B13.
With `r = 2`, `MXR` is `MXD` and `MXR-P` is `MXD-P`.

**Server.** The proposed transfer uses server items 1–8 of B13
without changing the server state. No step reads a reader. The readers and their calls reach no server state (B3). So the
word, the IDs and `AM'`, the debt, `N` in `MXR-P` and the close are
those of B13. The diagnostic bounds `P`, `S`,
`Δ = 2P × (4S + 7)` and the debug units come only from the server
walk, so they do not change with `r`.

**Client.** The candidate transfer reuses client items 1, 3 and 7 of
B13. It extends the item 2 argument from two readers to `r` readers:
each reader gets its iterator from its own factory call, which is not a
chunk value. Items 4–6 and 8 of B13 are derived again for `r` readers,
as items 2–7 below. Items 1–6 of the client part of LLP 0130 B14 are
facts about one `X` controller and its readers, so they apply to the
`X` handle here:

1. **Private cursor.** Each factory call makes its own `nextReadIndex`
   (line 4200 of
   `Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`).
   The buffer, latch and write index are shared by all readers of the
   handle. The single-shot handle has its own controller (B13 client
   item 1).
2. **Shared cells, one retain each.** A reserved cell of the `X` handle
   comes only from `createPendingChunk` at line 4216 of
   `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`.
   It adds one to the pending count once
   (`Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`),
   whichever of the `r` readers reserves it. A reader below the buffer
   length takes the cell that is there and adds none. This accounting is
   the basis for proposing the B13 client item 4 retention condition:
   a positive count from `getRoot` through the last `C` of both handles.
3. **Native wrapper closures.** Each `then` call of any reader of
   either handle makes its own wrapper. The chunk keeps only the
   closure, and the passed callback runs in a later job (lines 351–363
   and 369–379 of
   `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   So every factory call and every `next()` call on either handle,
   also a call from a listener of the other handle, comes at a step
   boundary of both controllers. The open lemma of B4 holds there with
   its pending clause. The wake transient and the reentrant calls of B4
   do not occur for program calls. The close loop calls only closures,
   which return, so it reaches every reserved cell.
4. **Observed partition per reader.** Each passed resolve callback gets
   exactly one call with the stored object, which has no `then`. So
   each reader observes the outcome of B5 at each of its sites. The
   listeners of all readers on one designated cell get the one stored
   result object (B5 relation 1).
5. **Guards.** `r` and each count of calls are finite (B1 item 5). The
   bounds of B4 apply to the combined demand of all `r` readers, with
   `L` the largest cursor or the write index. Neither bound is a Q60
   cutoff.
6. **Late service.** The B13 late-service cases explain the proposed extension to arbitrary finite reader counts; late service beyond the recorded profiles remains open. A new reader after the last `C` or EOF reads only the
   shared variables of the handle. A closed controller does not reach
   `createPendingChunk` (line 4208).
7. **Agreement and liveness.** The proposed extension of B13 client item 8 has this settlement target for arbitrary finite reader counts: call `k` of each reader of
   the `X` field settles with the outcome of B5 at `k`, and the
   single-shot reader with that of LLP 0156 B6. The client metadata of
   B13 client item 8 stays outside the observation of B5.

**Result for `MXR` and `MXR-P`.** The proposed transfer concerns B2–B7 for `MXR` and B2–B8 for `MXR-P`, with the merged main word, bounds and debt
of B13 server items 4, 5 and 8. No ID, debt unit, row, capture or debug
entry depends on `r`. The proposed completed comparison uses the observation of B5 and the correspondence cases of B7. The client metadata of B13 client item 8 is outside
it. B14 makes no ruling on whether a comparison includes it.

**One reader, `MXR1` and `MXR1-P`.** B1 item 5 admits `ri = 1`, so the
production base exists. The client items above do not use `r ≥ 2`.
With one reader, that reader reserves every reserved cell of the `X`
handle. Relations 1 and 3 of B5 have no second reader, and no retained
read after `C` occurs (B5). The development transfer does not need
them. These cases explain the proposed one-reader transfer for `MXR1` and `MXR1-P`.

**Limits.** The limits of B13 stay, except other reader counts.
`r = 0` is not in B14. B16 covers it. Several `X` fields and more than
one single-shot field are not in B14. B15 covers them. The other
families of `M`, Blob leaves, other iterables, array returns, Ordinary
Rejecting `X`, other profiles and the renderer lift stay open, with the
first missing facts of B13.

### B15: Development mixed roots with several fields, `MXF` and `MXF-P`

Prose-only. B15 extends B14 from one `X` field and one single-shot
field to several of each kind in one development root. It is a positive
source explanation at the pin for every finite number of fields,
readers, items, calls and ordinary nodes. It reads committed source
with `git show`. It uses no build, probe, model or gate, and it adds no
runtime evidence. No model checks it.

**Inputs.** An input of `MXF` or `MXF-P` is an input of `MX` (B1) with
these restrictions:

1. **Fields.** The root has `k ≥ 2` iterator fields. Of these, `x ≥ 1`
   are `X` fields of B1 item 1 and `k − x ≥ 0` are single-shot fields of
   LLP 0156 B1 items 1–5, each with its one reader. So the root has at
   least two handles.
2. **Readers.** Each `X` field `fi` has a fixed finite number `ri ≥ 1`
   of readers, with the call program of B1 item 5. A factory call or a
   `next()` call on one handle can come from a listener of any reader
   of any handle.
3. **Ordinary part, no alias and returns.** Items 1–3 of the inputs of
   LLP 0156 B27, as in B13 input item 2. The walks visit each authored
   identity once, also across handles. No return is an array.
4. **DX.** Every iterable `Ii` of an `X` field has no own `_debugInfo`
   property, as in B13 input item 3.
5. **`MXF`.** The profile of B13 input item 4. DN covers the root task,
   the method function of each `Ii` and every job of every handle.
6. **`MXF-P`.** The profile of B13 input item 5. LLP 0126 B9 item 3 is
   read as the execution premise of LLP 0156 B12 for this `k`, applied
   also to the method function of each `Ii` (B1 item 6). Item 4 covers
   every job of every handle.

The production base is `MX` of B1. Its item 2 admits one or more `X`
fields beside other fields, and its item 5 admits any finite `ri ≥ 0`.
B15 requires positive reader counts. B16 covers the case with a
zero-reader field. With `k = 2` and `x = 1`, B14 supplies the
corresponding classes, according to the reader count and development
profile. `MXF` uses the conditional profile. `MXF-P` uses the unpatched
default bundle under its execution premises.

**Server.** The open `k`-field transfer would extend server items 1–8
of B13. The cases draw on the `k`-field explanation in LLP 0156 B27
and the one-field analysis of B13:

1. **Jobs and root order.** Server item 1 of LLP 0156 B27 holds for `k`
   handles. The root walk visits the fields in order. For each `X`
   field it calls the method of `Ii` once and runs it to its end before
   the serializer starts (B2). So the method calls run in field order
   in the root job, and each changes no Flight state (B1 item 4). The
   root walk queues the `k` start rows and the ordinary rows before the
   root model (B3). Each later step of a handle calls `next()` of its
   own generator through line 70 of
   `Source packages/react-server/src/ReactFlightCallUserSpace.js:60@f732f2ad70f3`.
2. **Walks and captures.** B13 server item 2 holds for each `Ii`: the
   walk reaches the async branch before the development plain-object
   checks, so no `Ii` makes a capture. No generator is walked (B2).
   `P` counts the authored record identities in `R`, in the ordinary
   part, in the model items of all handles and in every non-undefined
   return, as in LLP 0156 B27 server item 2. So there are at most `2P`
   captures, and `Δ = 2P × (4S + 7)`.
3. **The reads of `_debugInfo`.** Each stream task makes one read of
   `_debugInfo` of its iterable argument (lines 2019–2024 of
   `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
   For each `X` field that argument is `Ii`, and DX makes the read give
   `undefined`. For each single-shot field it is the generator, which
   has none by the default intrinsics. So `forwardDebugInfo` is called
   for no field. The start tag of each handle is `X` or `x` by its own
   comparison (line 2003).
4. **IDs, counter and lengths.** Server item 3 of LLP 0156 B27 holds
   for this `k`. The root walk reserves the `k` stream IDs in field
   order from the one counter, so `si` increases with `i`. Ordinary
   definitions can come between them. The tag `X` costs the same start
   unit as `x` (B3, LLP 0130 B2). So each handle `fi`, `X` or `x`, has
   its own charge `1 + Ri + Di` of LLP 0156 B3. The readers and their
   calls reserve no ID (B3). `AM'` is `k + Σi (Ri + Di)` plus the number
   of text and binary definitions of the ordinary part. Require
   `AM' + Δ ≤ 2^31 - 1` and the main length bound of that item.
5. **Word, order and pressure.** Server item 4 of LLP 0156 B27 holds
   for this `k`, with the start row `si:X` for each `X` field. A
   capture of a job of handle `i` precedes `Ci` on main unless an
   in-loop write returns `false`. It can follow the `C` of another
   handle, and after a `false` write it can follow the last `C`. The
   readers change no row and no flush (B3).
6. **`MXF-P`: `N`, timing and no forwarding.** The request has one `N`
   row, not one per handle, and it is the first row on main (LLP 0156
   B27 server item 5). The tasks are the root task, `k` stream tasks
   and at most `k` return outlines. Each is made with `timed` false. A
   stream task is never retried. No step reaches `pingTask`,
   `deferTask`, a thenable path, the Blob path, a component render, an
   error or an abort, and `forwardDebugInfo` is not called (item 3). So
   no timing `D` row is queued, no regular unit is added, nothing is
   forwarded and no async-sequence lookup runs.
7. **`MXF-P`: ledgers.** LLP 0156 B12 applies for this `k` (LLP 0156
   B27 server item 6), with the three added steps of B8 for each `X`
   field. No later walk meets an `Ii`, and with no alias no walk reaches
   an alias arm. So every dirty reference stays `null`. The two
   development reads of LLP 0126 B9 hold.
8. **Debt and close.** Server item 7 of LLP 0156 B27 holds for this
   `k`: the last regular row is the last `C`, no capture is queued after
   it, close waits for the debug units, and EOF follows every
   diagnostic row. In `MXF-P`, `N` adds one debug unit and reserves no
   ID.

No ID, debt unit, row, capture or debug entry depends on a reader
count `ri`. The diagnostic bounds `P`, `S` and `Δ` and the debug units
come only from the server walk.

**Client.**

1. **Routing and disjoint controllers.** Client item 1 of LLP 0156 B27
   holds for this `k`. Each row `si:X` calls `startAsyncIterable` with
   `false`
   (`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`),
   and each single-shot start row calls it with `true` (line 6079).
   Each call makes its own buffer, closed latch and write index
   (lines 4102–4104 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`),
   its own controller and, for an `X` field, its own iterable with its
   own factory (line 4199). `resolveStream` stores the controller in
   the reason of a new stream chunk at `si` (lines 3915–3921 of
   `Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`).
   Item and `C` rows at `si` reach only that controller (LLP 0156 B6,
   `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`).
   So no two handles share a buffer, a latch, a write index or a
   cursor, and the lemmas of B4 hold for each `X` handle by itself.
2. **Cell identities.** A cell of one buffer is made by the controller
   or by a reader of that handle only: a direct or resolved cell of an
   item or the terminal (lines 4108, 4137 and 4158), or a reserved cell
   (`createPendingChunk` at lines 4216–4217 of
   `Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`).
   Each is a new chunk, and no other buffer holds it. So the designated
   cells of B5 relation 1 are shared by the readers of one `X` handle
   only. No cell, fast-path chunk or result object is shared across
   handles. With no alias (input item 3), no decoded authored object is
   shared across handles either.
3. **Debug writes on values.** The proposed transfer applies the B13
   client item 2 argument separately to each handle:
   each start row value has an async-iterator method, so the entries of
   that handle go to its own `_debugInfo`. Each reader gets its
   iterator from its own factory call, which is not a chunk value, so
   no debug call writes to it. No decoded authored value differs from
   production.
4. **Eager root.** The proposed LLP 0156 B27 item 3 transfer requires
   chunk 0 to read the `k` handles and definitions already installed.
5. **Retains and the shared count.** The pending count is one count
   for the response, shared by all handles. Each start row adds one
   (`Source packages/react-client/src/ReactFlightClient.js:969@f732f2ad70f3`).
   Each reserved cell of an `X` handle adds one once
   (`Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`),
   whichever of its `ri` readers reserves it (B14 client item 2). A
   model fill or a close-loop fill removes one (line 1027 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`),
   and a direct fill removes none. Each `C` removes one for its own
   handle in `stopStream` (lines 4245–4252 of
   `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`),
   before its controller closes. If `getRoot` runs before the root row,
   chunk 0 is pending
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`)
   and adds one
   (`Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`)
   until the root row releases it (line 1027 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   The root row follows the `k` start rows (B3). After it the count is
   at least the number of handles whose `C` has not yet arrived in the
   proposed accounting. That is the candidate rationale for retaining
   the response through each regular row until the last `C`. A `C` of one handle before
   the others does not release it.
6. **Cross-handle deferred callbacks.** The proposed transfer of B14
   client items 3 and 4 concerns the readers of each handle. Each `then` call makes its own
   native wrapper, the chunk keeps only the wrapper closure, and the
   passed callback runs in a later job (lines 351–363 and 369–379 of
   `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`).
   So a listener of any reader of handle `j` that makes a factory call
   or a `next()` call on handle `i` runs outside every row step, fill,
   wake and close loop. It comes at a step boundary of every
   controller, where the open lemma of B4 holds with its pending
   clause. The wake transient and the reentrant calls of B4 do not
   occur for program calls. Each close loop calls only closures, which
   return, so it reaches every reserved cell of its own handle. These
   are the cross-handle calls of LLP 0156 B6.
7. **Guards.** Each `ri` and each count of calls are finite (B1
   item 5). The bounds of B4 apply to each `X` handle for the combined
   demand of its own readers. Neither bound is a Q60 cutoff.
8. **Late service.** The proposed late-service transfer uses B13 client item 6 for each handle and reader. A closed controller does not reach `createPendingChunk`
   (line 4208), a fast-path extra reads no response, and a resolved
   cell initializes with the response that its reason holds strongly.
   These cases explain the proposed service of root observation, new readers, first subscriptions and resumed readers after the last `C` or EOF.
9. **`MXF-P` bookkeeping.** B13 client item 7 holds: `N` only sets the
   time origin, each chunk gets an own `_children` array, and the
   100 ms timer only extends retention.
10. **Agreement and liveness.** The proposed extension would settle
    call `m` of an `X` reader with the B5 outcome of its own handle
    and a single-shot call with the LLP 0156 B6 outcome. It targets
    B7 agreement on the B5 observation and B6 completion with the
    service of LLP 0156 B27 client item 7. The
    client metadata of B13 client item 8 is outside that observation.
    B15 makes no ruling on whether a comparison includes it.

**Result.** The proposed transfer concerns B2–B7 for `MXF` and B2–B8 for `MXF-P`, with the merged main word of server item 5 (`N` first in
`MXF-P`), the bounds of server item 4, the debt of server item 8, and
the disjoint controllers, retention, callbacks and late service of the
client items. Each `X` handle with `ri = 1` takes the one-reader
argument of B14. No ID, debt unit or row depends on a reader count, and
no handle depends on another except by the order of the shared counter
and queues. No new observation and no ruling.

**Limits.** The limits of B13 stay, except other reader counts and
other field sets. An `X` field with no reader is not in B15. B16 covers
it. The other families of `M`, Blob leaves, other iterables, array
returns, Ordinary Rejecting `X`, other profiles and the renderer lift
stay open, with the first missing facts of B13.

### B16: Development mixed roots with zero-reader `X` fields, `MXZ` and `MXZ-P`

Prose-only. B16 extends B15 to `X` fields with no reader. It is a
positive source explanation at the pin for every finite number of
fields, readers, items, calls and ordinary nodes. It reads committed
source with `git show`. It uses no build, probe, model or gate, and it
adds no runtime evidence. No model checks it.

**Inputs.** An input of `MXZ` or `MXZ-P` is an input of `MXF` or
`MXF-P` (B15) with input item 2 of B15 changed:

1. **Readers.** Each `X` field `fi` has a fixed finite number `ri ≥ 0`
   of readers, with the call program of B1 item 5. At least one `X`
   field has `ri = 0`.
2. **Zero-reader handles.** For an `X` field with `ri = 0` the program
   makes no call of the factory of its decoded iterable, so it makes no
   `next()` call on that handle. It can observe the root and the handle
   at any time, also after the last `C` or EOF. It can read the own
   members of the handle, but it does not call the factory.

The other items of B15 stay: `k ≥ 2` iterator fields with `x ≥ 1` `X`
fields, the single-shot fields with their one reader, the ordinary part
of LLP 0156 B27 items 1–3, no alias, no array return, DX for every
`Ii`, also for an `X` field with no reader, and the two profiles. So
`MXF` and `MXZ` together are the inputs of B15 with each `ri ≥ 0`. The
production base is `MX` of B1, whose item 5 admits `ri = 0`. One `X`
as the only root field with no reader is `SXR0` and `SXR0-P` of
LLP 0130 B15. `MXZ` uses the conditional development profile. `MXZ-P` uses the
unpatched default bundle under its execution premises.

**Server.** The proposed zero-reader correspondence reuses B15 server
items 1–8 because the source steps do not read a reader count. Each `X` field with no reader still has its method call
in the root walk, its stream task and exactly `ni + 1` calls of `gi`
(B2–B3). Its stream task still reads `_debugInfo` of `Ii`, so DX is
still necessary for it. No ID, debt unit, row, capture or debug entry
depends on a reader count.

**Client.** The proposed comparison reuses B15 client items 1–4, 7
and 9. The controller construction in B15 item 1 is the basis for
analyzing the zero-reader cases one handle at a time.

1. **Zero-reader handles.** Client items 1–4 of LLP 0130 B15 hold for
   each `X` handle with `ri = 0`. The client calls a factory only for
   `x` (line 4228 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`). Its other reads of the
   `Symbol.asyncIterator` member are `typeof` tests that call nothing.
   So the handle has no iterator, no cursor and no reserved cell. Each
   item takes the append branch. The terminal is appended at `C`,
   `LC = t`, and the close loop makes no iteration. No cell of the
   handle has a listener, so its fills and its `close` call no function
   of the program and wake nothing. Its items and its return are never
   decoded on the client. The `t` cells and the unread outline of a
   non-undefined return stay retained.
2. **Shared pending count.** A handle with no reader adds one at its
   start row
   (`Source packages/react-client/src/ReactFlightClient.js:969@f732f2ad70f3`) and removes one in `stopStream` at
   its `C` (lines 4245–4252 of
   `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`). It changes the count at no other
   step. The proposed transfer of B15 client item 5 uses this accounting
   for a positive count from `getRoot` to the last `C` of all handles. A handle with no reader
   calls `releasePendingChunk` for no cell.
3. **Independence.** The rows, fills and `close` of a handle with no
   reader touch only its own controller and the shared count, and
   they call no listener. The proposed independence comparison uses B15 client item 6 to match each other reader’s outcomes with B5 or LLP 0156 B6, regardless of whether the zero-reader handles are present. The only shared client state is the pending count and the
   chunk map. On the server the only shared state is the order of the
   counter and the queues (B15 result).
4. **Debug writes.** B15 client item 3 holds for each handle. The
   entries of a handle with no reader go to `_debugInfo` of its decoded
   iterable
   (`Source packages/react-client/src/ReactFlightClient.js:3670@f732f2ad70f3`). That metadata stays on the
   iterable and depends on the schedule.
5. **Late service.** The proposed late-service transfer for handles with readers uses B15 client item 8. For a handle with no reader, root observation and handle
   observation after the last `C` or EOF read the initialized chunk 0
   and the handle. They read no weak reference and no cell.
6. **Liveness, agreement and reachability.** The proposed liveness
   extension would settle root observation and each reader call as in
   B15 client item 10, under the service of LLP 0156 B27 client item 7. A handle with no reader
   has no open call. Agreement: The proposed completed comparison uses the observation of B5 and the correspondence cases of B7. For a handle with no reader that
   observation is the root and the handle, with the alias partition of
   the named allocations, and relations 1–3 of B5 are vacuous for it.
   The client metadata of B13 client item 8 and the retained cells are
   outside it. Reachability: B16 claims no concrete run beyond the cited
   source steps. No program site reaches a cell of a handle with no
   reader, so B16 makes no claim on its outcomes. A program that calls
   that factory has `ri ≥ 1` for that field, and B15 or another input
   of B16 applies.

**Result.** The proposed transfer concerns B2–B7 for `MXZ` and B2–B8 for `MXZ-P`, with the merged main word of B15 server item 5 (`N` first in
`MXZ-P`), the bounds of B15 server item 4, the debt of B15 server
item 8, and the client items above. No ID, debt unit or row depends on
a reader count. A handle with no reader adds no program call, no
reserved cell and no listener, and no other handle depends on it
except by the order of the shared counter and queues and by the shared
pending count. No new observation and no ruling.

**Limits.** The limits of B15 stay, except an `X` field with no
reader. B17 adds the root Blob fields, Dates and registry symbols of
LLP 0156 B33 and B34. The other families of `M`, Blob leaves, other
iterables, array returns, Ordinary Rejecting `X`, other profiles and
the renderer lift stay open, with the first missing facts of B13.

### B17: Development mixed roots with Blob fields, Dates and registry symbols, `MXSB`, `MXSB-P`, `MXSBQ`, `MXSBQ-P`, `MXSD` and `MXSD-P`

Prose-only. B17 puts the root families of
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B33 and
B34 in the roots of B15 and B16. It is a positive source explanation
at the pin for every finite number of fields, readers, Blob fields,
Promise fields, Dates, symbols, keys, windows, items, calls and
ordinary nodes. It reads committed source with `git show`. It uses no
build, probe, model or gate, and it adds no runtime evidence. No model
checks it.

**Inputs.** A **base input** is an input of `MXF` (B15) or of `MXZ`
(B16). For the `-P` classes it is an input of `MXF-P` or of `MXZ-P`.
`MXF` needs every `ri ≥ 1`, and `MXZ` needs at least one `X` field with
`ri = 0`. So only the union of the two covers every finite `ri ≥ 0`
(B16), and B17 uses that union. The base keeps `k ≥ 2` iterator fields
with `x ≥ 1` `X` fields, DX for every `Ii`, each single-shot field with
its one reader, the ordinary part of LLP 0156 B27 items 1–3, no alias,
no array return and the profile of B15 input item 5 or 6. B17 makes to
a base input the changes that LLP 0156 B33 and B34 make to an input of
`MD` or `MD-P`:

1. **`MXSB` and `MXSB-P`.** `n ≥ 1` direct root Blob fields under
   LLP 0156 B28 input items 1–5, and no Promise field. Valid Dates
   under LLP 0156 B31 input items 1–2 and registry symbols under
   LLP 0156 B33 input items 1–2, each in any number `≥ 0`.
2. **`MXSBQ` and `MXSBQ-P`.** `n ≥ 0` direct fields as in item 1 and
   `nP ≥ 1` Promise-result fields under LLP 0156 B29 input items 1–8,
   with item 8 (NL) in `MXSBQ-P` only. Dates and symbols as in item 1.
3. **`MXSD` and `MXSD-P`.** No Blob field and no Promise field. Valid
   Dates and registry symbols under LLP 0156 B34 input items 1–3, each
   in any number `≥ 0`.
4. **Placement.** Each Blob field and each Promise field is an own
   field of `R`. Each Date and each symbol is the value of an own field
   of `R` or of a record of the ordinary part, or the element at an own
   index of a dense array of the ordinary part. None is an item, a
   return or a node of an item or return tree. So the outcomes stay in
   the LLP 0107 domain of B1 item 1, and no outcome of a handle reaches
   a Blob, a Promise, a Date or a symbol. Each Date is held by its one
   slot only. Each key is a string other than
   `'react.transitional.element'`, and keys can repeat. `S` is the set
   of distinct keys. With the new fields removed and each Date and
   symbol replaced by `null` at its own slot, the input is a base
   input.
5. **Premises.** The premises of the profile of B15 input item 5 or 6,
   which also cover the method function of each `Ii`; DX; HD, SB and
   FT of LLP 0156 B28 for each `β`; direct fulfillment, DI, DN for the
   Promise jobs, SB and FT for each `q` of LLP 0156 B29;
   NL in `MXSBQ-P` as a premise only; the Date premises of LLP 0156 B30
   input item 3; and the symbol host premise of LLP 0156 B32 input
   item 3. DS is needed only for a claim that compares the bytes of the
   Date text. B17 adds no premise.

The production base is `MX` of B1. For `MXSB` and `MXSBQ` it has the
root Blob fields of `MR` of
[LLP 0159](0159-flight-blob-root-fields.explainer.md) B1 over the base
`MX`. `MXSB`, `MXSBQ` and `MXSD` do not establish coverage for the default bundle
of the pin. Their `-P` classes describe the default-build correspondence under the listed premises. A build with the repository patch
is neither profile. Hints, aliases and shared identities, outcome
extras, Blobs, Promises, Dates and symbols in outcomes, nested or in
collections, other Promises, shared and invalid Dates, the element
sentinel key, failure, abort and malformed input are not in B17.

**Server.** The proposed transfer uses B15 server items 1–8 for
the handles, including an `X` field with no reader (B16), with two
changes. `N` first on main of
B15 server item 6 becomes the lemma of server item 7 below. The last
regular row of B15 server item 8 can also be the model at a `q` or a
`b` (server item 6 below). The proposed joins for the new slots use the server analysis of
LLP 0156 B33 or B34:

1. **Walk.** Only the root walk visits a Blob, Promise, Date or symbol
   slot. The retry of a task `q` walks only its Blob (LLP 0156 B29
   server item 3), a Blob retry walks only the array that
   `serializeBlob` made (LLP 0156 B28 server item 2), and no stream job
   or return outline meets a new slot (input item 4). The thenable
   test
   (`Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`)
   and the Blob branch
   (`Source packages/react-server/src/ReactFlightServer.js:5163@f732f2ad70f3`)
   come before the async-iterable branch
   (`Source packages/react-server/src/ReactFlightServer.js:5185@f732f2ad70f3`).
   `Ii` has no `then` member and is not a Blob (B1 item 1, default
   intrinsics). A Date slot gets its ISO text from `toJSON` before the
   destructive render (LLP 0156 B30 server item 1), and a symbol
   reaches the symbol branch
   (`Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`).
   So each slot takes the steps of its own family: B13 server items 2
   and 3 for `Ii`, and LLP 0156 B28, B29, B30 and B32 server item 1 for
   a direct Blob, a Promise, a Date and a symbol. The record checks of
   a parent read no field values (LLP 0156 B32 server item 1). So no
   slot changes the steps of another slot, and `P` and
   `Δ = 2P × (4S + 7)` of B15 server item 2 are unchanged.
2. **Root task.** For each `X` field `serializeAsyncIterable` reads
   `_debugInfo` of `Ii`, which DX makes `undefined`, queues the start
   row, makes the first `next()` call of `gi` in the root walk and
   returns the reference at once
   (`Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`).
   The default arm returns `$@` and `q` for each Promise field
   (LLP 0156 B29 server item 1). So the root task ends in its first
   pass in every class. The stream tasks are made with `timed` false
   and are never retried (B15 server item 6).
3. **IDs.** Each `si`, each new key (line 5371 of
   `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`),
   each `q`
   (`Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`),
   each `b` and Blob definition (LLP 0156 B28 server item 3), each
   ordinary definition and each diagnostic ID takes
   `request.nextChunkId++` of the one counter. So these IDs are
   pairwise distinct and none is 0. They come in walk order, so
   `si = i` need not hold. A repeated key reserves none (LLP 0156 B32
   server item 2), and the readers reserve none (B3).
4. **Bound.** Let `AM'` be that of B15 server item 4,
   `AMB = AM' + Σβ (1 + mβ + hβ)` over the direct fields and
   `AMBQ = AMB + Σp (2 + mβ + hβ)` over the Promise fields. The largest
   reserved ID is at most `AMBQ + |S| + Δ`. Require
   `AMBQ + |S| + Δ ≤ 2^31 - 1`. In `MXSD` both sums are empty, so the
   bound is `AM' + |S| + Δ`. A Date adds no ID. The main length bound
   is that of B15 server item 4, with `H` also over the windows and
   long types of the Blobs, and the length bounds of LLP 0128 B3 hold
   (LLP 0156 B28 server item 4).
5. **Debt.** The regular units are those of B15 server item 8, plus
   the per-Blob counts of LLP 0156 B28 server item 3, plus the
   per-field counts of LLP 0156 B29 server item 6, plus `|S|`. The
   debug units are those of LLP 0156 B27: the captures, and `N` in the
   `-P` classes. No term reads a reader count.
6. **Queues and the main word.** The import queue holds the `|S|`
   symbol rows, all queued in the root walk, in the order of the first
   visits. The regular queue holds the word of B15 server item 5 and
   the Blob and `q` blocks, with the FIFO bounds of LLP 0156 B28
   server item 5 and B29 server item 8. The debug queue holds `N` in
   the `-P` classes, then the captures. The hint queue is empty, and
   the ledger queue is empty in the `-P` classes (item 8). Main is the
   merge of LLP 0135 B2, and each flush writes the import, hint,
   ledger, debug, regular and error loops in that order
   (`Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`).
   So an import row can come after the root row, after a Blob or `q`
   block and after the last `C`. Import rows are not regular. The last
   regular row is the last `C`, the model at some `q` or the model at
   some `b`. A Date changes only the text of the model row of its
   parent.
7. **`-P`: `N` and the timing rows.** The lemma of LLP 0156 B32 server
   item 7 holds with these facts. The request constructor queues `N`
   first on the debug queue before `startWork` schedules the first
   pass, and `pipe` flushes at once. The root walk is synchronous. The
   code that runs in it is the unmodified Date `toJSON` and
   `toISOString`, the host Blob steps under HD, the native `then`
   registration on each exact `p`, the method function of each `Ii`
   and the code of each generator up to its first suspension. B1
   item 4 puts the method functions and the generators under LLP 0156
   B1 items 2 and 3. None of this code calls `pipe`, and the root task
   ends in its first pass (item 2). So the first flush `F1` with a
   destination runs (A) before the first pass, with `m = 0`, or (B)
   after the root task ends, with all `|S|` import rows queued and
   `1 ≤ m ≤ |S|` of them written, or `m = 0` when `S` is empty. Main is
   `imp_1 … imp_m`, then `N`, then the other rows. `N` is the first
   non-import row. It is the first row on main exactly when `m = 0`.
   The pinned source does not fix `m`, and B17 assumes neither case.
   There is exactly one `D` row at each `q` and at each `b`
   (LLP 0156 B28 server item 2, B29 server item 5). There is none at an
   `si`, a symbol ID or a Date slot (B15 server item 6, LLP 0156 B34
   server item 5). Each `D` row is regular, and `N` precedes every
   non-import row, so each `D` row follows `N` on main.
   B17 makes no claim on the timing values (FT).
8. **`-P`: ledgers.** LLP 0156 B12 holds for this `k`, with the three
   steps of B8 for each `X` field, items 1, 2, 4 and 5 of LLP 0159 B9
   for the direct fields and items 1–5 for the Promise fields
   (LLP 0156 B28 server item 6, B29 server item 9), LLP 0156 B32 server
   item 4 for the symbols and LLP 0156 B30 server item 1 for the Dates.
   No later walk meets an `Ii` or a `p`, and with no alias no walk
   reaches an alias arm. So every dirty reference stays `null`, and the
   ledger queue stays empty.
9. **Close.** Close needs a regular count of zero
   (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`),
   and the import loop removes one unit for each row it writes
   (LLP 0156 B32 server item 5). So every import row, every Blob and
   `q` block and every `C` is written before close and before the
   cache abort (line 8229). The done branch removes the abort listener
   of each stream task (lines 2063–2066 of
   `Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`),
   and each Blob task removes its own (LLP 0156 B28 server item 7), so
   the abort reaches no listener. The development branch keeps main
   open for the debug units
   (`Source packages/react-server/src/ReactFlightServer.js:8231@f732f2ad70f3`),
   and the drain service ends the debug debt. EOF follows every row.

No ID, debt unit, row, capture or debug entry depends on a reader
count.

**Client.** The proposed client transfer uses B15 items 1–3 and
5–10 for a handle with readers and B16 items 1–4 for a handle
without readers. Client item 2 below replaces the eager root of B15 client
item 4, and client item 7 below extends B16 client item 5. The new slots would use the following joins with the client
analysis of LLP 0156 B33 or B34:

1. **Routing.** Each row `si:X` calls `startAsyncIterable` with `false`
   (`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`),
   and each single-shot start row calls it with `true` (line 6079).
   Each call makes its own buffer, latch, write index and controller
   (`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`),
   and each `X` handle its own factory
   (`Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`).
   A symbol row and the model rows at a `q` or a `b` reach
   `resolveModel`
   (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`),
   and a `D` row reaches `resolveDebugModel`
   (`Source packages/react-client/src/ReactFlightClient.js:5200@f732f2ad70f3`).
   No ID of a new row is 0 or an `si` (server item 3). So no new row
   reaches a controller or chunk 0 by its ID.
2. **Root parse and waits.** The root row follows the `k` start rows,
   and every `C` follows the root row, because each `C` is queued in a
   later job (B3). The root row is parsed once: at row 0 in the fill
   form and at the first `then` in the subscription form. Each
   reference to an `si` reaches the default case (lines 3367–3370 of
   `Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`)
   and `getOutlinedModel`
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   It finds an initialized stream chunk and adds no dependency. So
   LLP 0156 B33 client item 2 holds as it is, and B34 client item 2 in
   `MXSD`. The dependencies of chunk 0 are one for each direct `b` and
   one for each symbol slot, not key, that the parse finds absent or
   PENDING, through `waitForReference`
   (`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
   A `$@` marker returns chunk `q` with none
   (`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`),
   and a Date slot adds none
   (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
   The root is granted in the fill form at row 0 if there is no
   dependency, and otherwise in the dispatch of the last model row at a
   missing `b` or import row at a missing symbol. In the subscription
   form it is granted in the first `then` or in such a dispatch. With
   no dependency in the fill form, the release of chunk 0 at row 0
   leaves a count of at least `k ≥ 2` from the start rows.
3. **Handles before the grant.** The program gets a handle only from
   the root value. A handle with no reader never gets a reader
   (B16 input item 2). The item rows and the `C` of a handle that
   arrive before the grant take the append branch of its controller.
   The proposed transfer of B4 and LLP 0156 B6 includes the case
   where all rows and the `C` of a handle precede its first factory or
   `next()` call (LLP 0159 B6, "Effect on the handles").
4. **Callbacks.** The development `then`
   (`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`)
   gives each registration its own wrapper Promise, and the chunk keeps
   only the wrapper closure. This holds for a cell, for chunk 0, also
   when a symbol or `b` wake grants it, and for each exposed `q`. The
   wrapper value is a result object, `R` or a client Blob, and none has
   `then` (LLP 0107, LLP 0156 B29 client item 8). So each passed
   callback runs once, in a later job. Wake and close loops call only
   wrapper closures. So each factory call and each `next()` call on
   any handle, from a listener of any reader, of chunk 0 or of any
   `q`, comes at a step boundary of every controller (B15 client
   item 6, LLP 0156 B33 client item 4). The wake transient and the
   reentrant calls of B4 do not occur for program calls.
5. **The pending count.** One count for the response. These steps add
   one: `getRoot` before row 0, each start row
   (`Source packages/react-client/src/ReactFlightClient.js:969@f732f2ad70f3`),
   each reserved cell once (lines 4216–4217 of
   `Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`),
   and each PENDING chunk that `getChunk` makes at a symbol ID, a `b`
   or a `q`
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`).
   These steps remove one: each `C` in `stopStream` (lines 4245–4252
   of `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`),
   and each model row or close-loop fill that resolves a PENDING chunk
   (line 1027 of
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   A text or binary row at an `si` fills a reserved cell directly
   (`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`,
   lines 4114–4123 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   That fill removes none, so the unit of that cell stays in the count
   (LLP 0126 B8). After the last `C` no controller reserves a cell
   (line 4208), and no start-row unit remains. Then the count is at
   least the number of PENDING chunks at symbol IDs, `b` and `q`. It
   can be larger, because of the units of cells that were filled
   directly. B17 makes no claim on the exact value of the count.
6. **Retention.** From `getRoot` to the last `C` the count is at least
   the number of handles whose `C` has not arrived (B15 client item 5,
   B16 client item 2), so at least one. Take a regular or import row
   that is dispatched after the last `C`. LLP 0156 B33 client item 3
   (or B34 client item 3) holds:
   - **Chunk 0 a recipe.** Its reason holds the response (line 1033 of
     `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
     So the row is processed if the program holds chunk 0. If it does
     not, the program holds no handle and no `q`, because these come
     only from the root value, and only the root reads a symbol ID, a
     direct `b` or a `q`. So the row changes no observation.
   - **Chunk 0 BLOCKED.** Each missing symbol or `b` that it reads is
     PENDING with a retain, so the response is held.
   - **Chunk 0 INITIALIZED.** No symbol or direct `b` row remains.
   - **A `q` or its `b`.** LLP 0156 B29 client item 9 holds. At the
     model at `q`, `resolveModelChunk` releases the retain of `q`
     (line 1027) and, if `q` has a listener, initializes it
     (line 1038). That parse makes the absent `b` PENDING with a
     retain, in the same synchronous dispatch. If the release makes the
     count zero, the strong reference drops and the 100 ms timer starts
     (`Source packages/react-client/src/ReactFlightClient.js:578@f732f2ad70f3`),
     and the retain of `b` sets the reference again and clears the
     timer (lines 552–563). Other units can only keep the count above
     zero, so they open no gap.

   After the last regular row and the last import row, main carries
   only diagnostic rows and EOF. So a row that the client drops changes
   no observation.
7. **Late service.** The proposed transfer uses B15 client item 8
   and B16 client item 5 for each handle after the grant. Every symbol, Blob and `q` row precedes
   EOF (server item 9), and it is processed while the program holds
   chunk 0 (item 6). So a root parse after EOF, from a first `then`
   on a held recipe chunk 0, finds each such chunk resolved or
   initialized and adds no dependency.
8. **`-P`: time origin.** The `N` row sets `_timeOrigin`
   (`Source packages/react-client/src/ReactFlightClient.js:6026@f732f2ad70f3`).
   The timing entry of each `D` row is read at its dispatch
   (`Source packages/react-client/src/ReactFlightClient.js:1117@f732f2ad70f3`,
   line 5193), after `N` (server item 7). Case `S` and case `D` read no
   time origin, so a symbol row before `N` changes only debug data
   (LLP 0156 B32 client item 4).
9. **Metadata.** B17 states this item for its own inputs. It does not
   use the lists of LLP 0156 B33 client item 5, which name only the
   symbol, `b` and `$@` reads of chunk 0. Everything here is outside
   the observation, with no ruling.
   - **Values.** The handle entries go to `_debugInfo` of each start
     row value
     (`Source packages/react-client/src/ReactFlightClient.js:3670@f732f2ad70f3`,
     `Source packages/react-client/src/ReactFlightClient.js:675@f732f2ad70f3`,
     B15 client item 3). A reader iterator, a Blob, a Date and a symbol
     get none. `createBlob` copies only the indices
     (`Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`).
   - **`_debugInfo` of chunk 0.** Its own entries, plus the
     non-component entries then on each chunk that its parse reads
     initialized through `getOutlinedModel` (line 2832) or that a wake
     of one of its references fills (line 2266), each entry once
     (`Source packages/react-client/src/ReactFlightClient.js:2622@f732f2ad70f3`).
     These chunks are the handle chunks, the text and binary
     definitions of the ordinary part, the symbol chunks and the direct
     `b` chunks. A `$@` marker copies nothing. B17 makes no claim on
     which entries exist. That depends on the schedule.
   - **`_receivedDebugInfo` of chunk 0.** The parse runs with chunk 0
     as the initializing chunk (line 1216 of `ReactFlightClient.js`).
     The first copy call makes the set (lines 2641–2643). The parse
     reads the `k ≥ 2` initialized handle chunks, and each read makes a
     copy call (line 2832). So every root parse makes the set, and the
     first copy call can be a handle read. The set is reset to `null`
     when chunk 0 initializes
     (line 2025 of
     `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
   - **`_children` in the `-P` classes.** Each chunk has its own array
     (line 314 of
     `Source packages/react-client/src/ReactFlightClient.js:309@f732f2ad70f3`).
     Chunk 0 gets one push for each `getOutlinedModel` call of its
     parse (lines 2690–2694): each handle read, each read of a text or
     binary definition, each symbol slot read, a repeated key included,
     and each direct `b` read. It gets one push for each `$@` marker
     (lines 3086–3093) and none for a Date slot. Chunk `q` gets its `b`
     (LLP 0156 B29 client item 5).
   - **Other.** The entries of a symbol chunk stay on it, those of `b`
     go to its internal array and those of `q` stay on chunk `q`. The
     timing entries are on the debug chunks of `q` and `b`. The
     `_debugInfo` of each wrapper (line 354), `_timeOrigin`,
     `_pendingInitialRender`, the timers and the retained cells of a
     handle with no reader are also outside the observation.
10. **Projection, agreement and liveness.** These are separate claims.
    The decoded root is that of B15 or B16 for the handles, with each
    direct Blob field a native Blob (LLP 0159 B7), each Promise field
    the exposed chunk `q` that fulfills with one native Blob, each Date
    slot a fresh client Date with the time value `t` of its Date, which
    needs no DS (LLP 0156 B30 client item 4), and each symbol slot
    `Symbol.for` of its key, so a repeated key gives the same symbol.
    The proposed B7 comparison uses the B5 observation and the
    LLP 0156 B33 or B34 client item 6 analysis for the new slots. For a handle with no reader the observation is that of
    B16 client item 6. Liveness: B15 client item 10 and B16 client
    item 6, under the service of LLP 0156 B27 client item 7, SB, the
    service of each `p` (LLP 0156 B29 input item 6) and the drain
    service. B17 claims no concrete run beyond the cited source steps.

**Proposed transfer.** The open obligations are B2–B7 for `MXSB`,
`MXSBQ` and `MXSD`, and B2–B8 for `MXSB-P`, `MXSBQ-P` and `MXSD-P`: distinct IDs
from one counter, the bound `AMBQ + |S| + Δ`, the regular units of B15
with the Blob, Promise and symbol units, the debug units of LLP 0156
B27, one `D` row at each `q` and `b` and none elsewhere in the `-P`
classes, `N` the first non-import row, the root waits of client item 2,
a pending count with the residual units of client item 5, the retention
of client item 6 with the hand-off from `q` to `b`, and one registry
symbol per key and one client Date per Date slot. No ID, debt unit,
row, capture or debug entry depends on a reader count. No new
observation and no ruling.

**Limits.** Each names its first missing fact where it is known.

- **NL.** B17 does not show that a Node run reaches the null lookup of
  LLP 0156 B29 input item 8.
- **The families elsewhere.** Blobs, Promises, Dates and symbols in
  item or return trees, nested or in collections, shared or invalid
  Dates, the element sentinel key and other Promises are open, as in
  LLP 0156 B33 and B34 and B1 item 1.
  [LLP 0126](0126-flight-iterator-producer.explainer.md) B10 and B11
  cover valid singly held Dates in item trees and record returns only
  for the root `{sequence: g}` with one single-shot field.
  [LLP 0130](0130-flight-repeatable-iterator.explainer.md) B16 and B17
  cover them for one `X` as the only root field (`MX1` of B12). B18
  covers them in the roots of B15 and B16 and in their production
  base `MXO`, with no Date, symbol or Blob field in the ordinary part.
  B19 gives them beside the new fields of B17, in development only.
- **Exact values.** The bytes of the timing values, the bytes of the
  Date text without DS, the value of `m`, the entries of the debug
  arrays and the value of the pending count after the last `C` are not
  claimed.
- **The rest.** Blob leaves in outcomes, other iterables, array
  returns, Ordinary Rejecting `X`, hints, aliases, other profiles,
  failure, abort, malformed input and the renderer lift stay open,
  with the first missing facts of B13.

### B18: Valid Dates in the outcomes of mixed roots with `X` fields, `MXT`, `MXFT`, `MXZT` and their `-P` classes

Prose-only. B18 puts the Dates of
[LLP 0126](0126-flight-iterator-producer.explainer.md) B10 in the
outcomes of the mixed roots of B15 and B16. It restates item 3 of
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B10 and
the job isolation of LLP 0156 B2 with Date slots in outcomes. It uses
LLP 0126 B10 and B11, LLP 0156 B35 and
[LLP 0130](0130-flight-repeatable-iterator.explainer.md) B16 and B17
as local lemmas. It is a positive source explanation at the pin for
every finite number of fields, readers, items, nodes, Dates and calls.
It reads committed source with `git show`. It uses no build, probe,
model or gate, and no model checks it.

**Production base `MXO`.** An input of `MX` (B1) with input items 1
and 3 of B15 and input item 1 of B16: `k ≥ 2` iterator fields, of
which `x ≥ 1` are `X` fields and `k − x ≥ 0` are single-shot fields
with one reader each. Each `X` field `fi` has a fixed finite number
`ri ≥ 0` of readers, with the call program of B1 item 5. The ordinary
part satisfies items 1–3 of the inputs of LLP 0156 B27: LLP 0107
records, dense arrays, scalars, text and native binary leaves only, no
alias and no array return. The outcomes have no Blob leaf (B1 item 1).
`MXO` is a subclass of `MX` within the proposed B2–B8
correspondence in both ledger profiles. With DX and the profile of B15 input item 5 or 6, the union
of `MXF` and `MXZ` is `MXO` (B16).

**Inputs.** An input of `MXT` is an input of `MXO` with valid native
Dates added to the outcomes of every generator `gi`, of an `X` field
or of a single-shot field, under input items 1–3 of LLP 0156 B35. In
the disjointness of LLP 0156 B35 input item 2, each Date is also
disjoint from every iterable `Ii`. With each Date replaced by `null` at
its own slot, the input is an input of `MXO` with the same fields,
reader counts and call program. DS of LLP 0159 B26 is needed only for
a claim that compares the bytes of the Date text. The ordinary part is
that of `MXO` (no root enrichment).

**Server.** The walk of an `X` field calls the method of `Ii` once, in
the root job, and passes `Ii` and `gi` to the serializer, which
compares them only to choose the start tag (B2). The method call is
authored code that changes no Flight state and reaches no outcome of
another handle (B1 item 4). The proposed isolation transfer from LLP 0156 B35 to `MXT`
uses `Ii` in place of `gi` as the handle key of an `X` field:

1. **Reach.** No walk of the ordinary part reaches an iterable, a
   generator, an outcome object or a Date of a handle. An item or done
   job of handle `i` reaches only the outcome objects and Dates of its
   own outcome. The walk does not enter a Date.
2. **Shared state.** At a Date slot each job takes the steps of
   LLP 0126 B10 server item 1. These steps touch the counters, queues,
   dedupe map, `modelRoot`, task sets and abort signal of LLP 0156 B2
   in the way of LLP 0156 B35 ("B2 with Date slots"). The keys of the
   dedupe map are still those of B2: `R`, the iterables, the
   generators of single-shot fields and the objects of the return
   trees. The added row-size charge stays in the frame of its job.
3. **Per handle.** So the rows that a job of handle `i` pushes, and
   the IDs relative to the counter at its start, are those of the same
   job in the single-field run with the Dates of that handle. For an
   `X` field that run is an input of `MX1T` or `MX1T0` of LLP 0130
   B16, whose server items 1–6 hold. For a single-shot field it is an
   input of `SUT` of LLP 0126 B10.
4. **Totals.** B3 holds. A Date adds no ID, pending unit, row or
   length field, so the bound `AM`, the debt and the word of B3 do not
   change, except the text of the model row of the holder of a Date.
   No reader and no call reaches the server (B3), so none of these
   facts depends on any `ri`, also for `ri = 0`.
5. **Ledgers.** With the flag on, B8 holds. Its three steps of an `X`
   field add no Date step, and LLP 0156 B35 ("Ledgers") gives the
   other steps. So the flag adds no ID, pending unit or row.

**Client.** The steps below are production steps. None of them is a
development branch.

1. **Disjoint controllers.** Each start row calls `startAsyncIterable`
   (`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`,
   line 6079), which makes its own buffer, latch and write index
   (lines 4102–4104 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   A cell of one buffer is made by its controller or by a reader of
   that handle only (lines 4108, 4137, 4158 and 4217 of that source).
   These lines have no `__DEV__` branch. So no cell, fast-path chunk or
   result object is shared across handles. Each outline `u` of handle
   `i` is referenced only by `C_i`, because the only dedupe hit of a
   handle is its own outline root (B2) and no row refers to a row of
   another handle (LLP 0156 B4 item 1).
2. **`X` handles with readers.** For `ri ≥ 1`, the proposed
   transfer from LLP 0130 B16 uses one parse per chunk, one client
   Date per Date slot of a parsed outcome, and items 1–4 of its Date
   identity partition. These facts are about one controller, its
   readers, its cells and its outline. They read no other field, as B12
   item 3 states for the lemmas of B4–B5. A call from a listener of
   another handle is an ordinary call of its reader (B4, LLP 0156 B6),
   and the parse count depends only on the status of the chunk. This
   is the case used to motivate transfer under reentrant demand.
3. **Single-shot handles.** Client items 1–6 of LLP 0156 B35 hold for
   each single-shot handle.
4. **`X` handles with no reader.** For an `X` handle with `ri = 0`,
   the cell facts of LLP 0130 B15 client items 1–4 hold, as LLP 0130
   B16 states for `MX1T0`, without their statements on the pending
   count. That count exists only in development (lines 553 and 579 of
   `Source packages/react-client/src/ReactFlightClient.js:552@f732f2ad70f3`,
   line 4245 of
   `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`).
   The client calls a factory only for `x` (line 4228 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`),
   so the handle has no iterator and no reserved cell, and no call
   returns one of its cells. A resolved cell is parsed only by a read
   (`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   So no cell of the handle is parsed, the terminal cell does not read
   `u`, and no parse reads `u`. No client Date is allocated for a Date
   of its outcomes. B18 makes no claim on client Dates for this handle,
   and it does not count such a Date as observed. Root and handle
   observation, also after the last `C` or EOF, read chunk 0 and the
   handle, not a cell. The cells of the handle have no listener, so its
   fills and its `close` call no function of the program.
5. **Readiness and retain.** Case `D` makes no lookup, chunk,
   dependency, listener or wait (LLP 0126 B10 client item 2), and
   production has no pending count (item 4). So a Date adds no
   readiness edge and no retain on any handle.
6. **The Date identity partition.** Take as Date sites the quadruples
   `(i, ρ, k, p)`, where reader `ρ` of handle `i` makes call `k ≤ ti`
   and `p` is the path of a Date slot in the outcome of ordinal `k`.
   For a single-shot handle `ρ` is its one reader. Authored and client
   Dates are as in LLP 0130 B16.
   - **Same designated cell across readers.** For an `X` handle, the
     sites `(i, ρ, k, p)` and `(i, ρ', k, p)` have the same authored
     Date. The proposed client identity transfer from LLP 0130 B16
     item 1 would identify their client Dates, including for a reader
     made or served after `C` or EOF and at `k = ti`.
   - **Single-shot.** A single-shot site has one call and one client
     Date (LLP 0156 B35 client item 5).
   - **Distinct ordinals or slots of one handle.** Different client
     Dates (LLP 0130 B16 item 2, LLP 0156 B35 client item 5).
   - **Distinct handles.** Different chunks (item 1), so different
     parses and different client Dates.
   - **One reader** never repeats a site (B5 relation 2).
   - **No Date past `ti`.** Surplus cells and fast-path chunks hold no
     Date (LLP 0130 B16 item 4). So relation 3 of B5 adds no Date
     site, and its schedule dependence does not touch a Date.
   - **No reader.** An `X` handle with `ri = 0` has no Date site.

   The authored Dates of sites with different `(i, k, p)` are
   different objects (input disjointness). The proposed comparison would identify the client Dates at two sites exactly when the sites have the same
   `(i, k, p)`, and that is exactly when the authored Dates are the
   same object. Preservation of that identity relation across completed schedules remains open.
   The source cases motivate this proposed correspondence independently of B5. B18 makes
   no ruling on whether the certified observation includes it. The proposed B7 comparison would use that correspondence if the identity relation is included.
7. **Epoch and observation.** Each client Date has the authored time
   value `t`, with no DS (LLP 0159 B26). The observation of B5 is
   extended at each Date site by a native Date of the client realm
   with that time value, at the same own key or index.

**Proposed transfer for `MXT`.** Under these premises the open transfer of B2–B8 concerns both ledger profiles of `MXT`, with the Date steps of LLP 0126 B10 for each
handle, the outcome law and relations 1–3 of B5, the observation
extended by Date kind and epoch, and the Date identity partition of
client item 6. For an `X` handle with no reader only the server Date
steps apply.

**Development.** An input of `MXFT` or `MXFT-P` is an input of `MXF`
or `MXF-P` (B15), and an input of `MXZT` or `MXZT-P` is an input of
`MXZ` or `MXZ-P` (B16), with the Dates of `MXT`. So each is an input
of `MXT` with DX and the profile of B15 input item 5 or 6. The
classes without `-P` are conditional and do not establish coverage for the
default bundle of the pin. The `-P` classes describe the default-build correspondence under the listed premises. B18 adds no
development premise.

1. **Server, per job.** The development steps that a Date meets are
   those of LLP 0126 B11 server items 1–4, as LLP 0156 B35
   development item 1 states for each job: no conversion warning, no
   capture, no record check, no write by the development loop of
   `renderFragment`, no W row, debug unit or diagnostic ID. The one
   development step that an `X` field adds, the read of `_debugInfo`
   of `Ii` (B15 server item 3), reads no outcome. So `P`,
   `Δ = 2P × (4S + 7)`, the captures and the debug units of each job
   are those of `MXF` or `MXZ`.
2. **Server, totals.** B15 server items 4–8 hold: the bound
   `AM' + Δ`, the word, `N` first on main in the `-P` classes, the
   ledger facts and the debt. A Date makes no task, ping, thenable or
   forwarding call and no clock read, so no timing `D` row is queued.
   No ID, debt unit, row, capture or debug entry depends on a reader
   count or on a Date.
3. **Client.** Case `D` has no development branch, and the revival of
   a Date makes no `getOutlinedModel` call. So it makes no transfer of
   debug entries, no `_receivedDebugInfo` write and in a `-P` class no
   `_children` push. The chunk values are `R`, the handles, the result
   objects of the cells, the fast-path results, the text and binary
   definitions and the return at each `u`. No Date is a chunk value.
   The development writes of `_debugInfo` go only to chunks, to
   wrappers and to the handles (B15 client item 3, LLP 0130 B17
   client). So no decoded Date gets `_debugInfo` or another own
   property. The development `then` resolves each wrapper with the
   stored result object (B15 client item 6), so every listener of
   every reader of one cell gets the same client Dates. A Date adds no
   chunk, no reserved cell and no retain. So the shared pending count
   of B15 client item 5 and B16 client item 2, the retention and the
   timer do not change. The late service of B15 client item 8 parses a
   retained cell once. For an `X` handle with no reader, B16 client
   items 1–6 hold, and no cell is parsed.
4. **Proposed transfer.** Under these premises the B15 correspondence is the target for `MXFT`
   and `MXFT-P`, and those of B16 for `MXZT` and `MXZT-P`, with the
   Date steps, the observation and the Date identity partition of
   `MXT`. No decoded authored value differs from production. The
   client metadata of B13 client item 8 is outside the observation,
   with no ruling.

**Limits.** Each names its first missing fact where it is known.

- **Root enrichment.** B19 adds the Dates of this section to the roots
  of B17, in development only. B20 reads this section in production on
  the ordinary part of `MX` in place of that of `MXO`, and on the root
  Blob fields of LLP 0159 B1 over it.
- **Other placements and families.** A Date as a whole item or the
  whole return, a Date in an array return, in a Map or a Set, shared
  and invalid Dates, aliases, Blob leaves in outcomes, Ordinary
  Rejecting `X`, other iterables, hints, failure, abort, malformed
  input and the renderer lift of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md) stay open, as
  in B10, LLP 0126 B10 and LLP 0130 B16.
  [LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md) B18 gives
  outcome Blob leaves beside these Dates for one `X` field as the only
  root field. LLP 0158 B19 gives them, in production, for `MXT` with
  the placements of LLP 0158 B15–B18 in each handle (`MBT`), not for
  the development classes of this section. LLP 0158 B23 gives `MBTP`:
  `MBT` with root fields that each hold a fresh unshared exact native
  Promise with a fresh disjoint record or dense array as its result.
  LLP 0158 B24 gives `MBSDTP`: `MBSDT` of LLP 0158 B21 with these
  Promise fields. LLP 0158 B26 gives `MBTPD` and `MBSDTPD`: `MBTP` and
  `MBSDTP` with valid singly held Dates at field and index slots of the
  results. LLP 0158 B29 gives `MBTPS` and `MBTPDS`: `MBTP` and `MBTPD`
  with registry symbols at field and index slots of the results.
  LLP 0158 B30 gives `MBSDTPS` and `MBSDTPDS`: `MBSDTP` and `MBSDTPD`
  with these result symbols.

### B19: Outcome Dates beside the root families of B17, `MXSBT`, `MXSBQT`, `MXSDT` and their `-P` classes

Prose-only. B19 joins the Date steps of B18 with the root families of
B17. It uses B17, B18 and
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B36 as
local lemmas. It is a positive source explanation at the pin for
every finite number of fields, readers, Blob fields, Promise fields,
root Dates, symbols, keys, windows, items, outcome Dates and calls. It
reads committed source with `git show`. It uses no build, probe, model
or gate, and no model checks it. It is a development result only.

**Classes.** Let `F` be one of `MXSB`, `MXSBQ` and `MXSD` of B17, or
its `-P` class. The class `FT` is `F` with the outcome Dates of B18:
`MXSBT`, `MXSBQT`, `MXSDT`, `MXSBT-P`, `MXSBQT-P` and `MXSDT-P`. Only
these six classes are in B19. The classes without `-P` are
conditional and do not establish coverage for the default bundle of the pin. The
`-P` classes describe the default-build correspondence under the listed premises. No class of B19 is a production class.

**Inputs.** An input of `FT` is an input of `F` with valid native
Dates added to the outcomes of every generator `gi`, of an `X` field
or of a single-shot field, under these terms:

1. **Placement.** Input item 1 of LLP 0156 B35 holds for each outcome
   Date. The Blob and Promise fields, the root Dates and the symbols
   are those of `F` and remain in the ordinary part (B17 input item
   4). Outcome Dates are separate, fresh allocations.
2. **One occurrence for each Date of the request.** LLP 0156 B36
   input item 2 holds, with each iterable `Ii` added to the objects
   from which an outcome Date is disjoint (B18 inputs). So each Date of
   the request, at a root slot or at an outcome slot, is held by its
   one slot only, and no two slots hold the same Date.
3. **Base.** With each outcome Date replaced by `null` at its own slot,
   the input is an input of `F`. With the root families of `F` also
   removed as in B17 input item 4, it is an input of `MXFT`, `MXZT` or
   their `-P` classes (B18).
4. **Premises.** The premises of `F` hold unchanged (B17 input
   item 5), with DX for every `Ii`. NL in `MXSBQT-P` is a host premise
   only. B19 does not show that a Node run reaches it. DS is needed
   only for a claim that compares the bytes of a Date text.

B19 adds no premise.

**Server.** The proposed transfer uses B17 server items 1–9 in the
following joins:

1. **Disjoint steps.** The root walk at an `X` field calls the method
   of `Ii` once and makes the first `next()` call of `gi`, and it
   reaches no outcome (B18 server item 1, B17 server item 2). The other
   steps of the root families reach no outcome, and an item or done job
   of a handle reaches no root family (LLP 0156 B36 server item 1, with
   `Ii` in place of `gi` as the handle key of an `X` field).
2. **No shared state.** The outcome Date steps are those of B18 server
   item 2. They touch none of the state that the steps of B17 read or
   write (LLP 0156 B36 server item 2). The dedupe keys that a step of
   `F` adds are `R`, the iterables, the generators of single-shot
   fields, the nodes of the ordinary part, the Promises, the Blobs and
   the objects of the Blob path, and an outcome walk meets none of
   them (input item 2, LLP 0156 B36 server item 3). So the rows of a
   job of handle `i`, with the IDs relative to the counter at its
   start, are those of the single-field run of B18 server item 3: an
   input of `MX1T` or `MX1T0` of
   [LLP 0130](0130-flight-repeatable-iterator.explainer.md) B16, or of
   `SUT` of [LLP 0126](0126-flight-iterator-producer.explainer.md) B10.
3. **Counts and bound.** An outcome Date adds no ID, pending unit,
   capture, debug unit, diagnostic ID, task, timing row, import row or
   length field. So the IDs, the units and the bound
   `AMBQ + |S| + Δ ≤ 2^31 - 1` of B17 server items 3–5 are unchanged.
   No term reads a reader count or a Date.
4. **Order, `N` and timing.** B17 server items 6 and 7 hold: the
   import rows in the order of the first visits, the Blob and `q`
   blocks with their FIFO bounds, `N` the first non-import row in the
   `-P` classes, and exactly one `D` row at each `q` and each `b`. An
   outcome Date queues nothing and changes only the text of the model
   row of its holder. As in LLP 0156 B36 server item 6, B19 makes no
   claim that the flush cuts, `m` or the merge on main are the same as
   for the input with each outcome Date replaced by `null`, and no
   claim on the timing values.
5. **Outcome rows before `C`.** The proposed LLP 0156 B36 server
   item 7 transfer would place each outcome Date row before its
   handle’s `C` on main. The candidate argument is independent of
   reader count because the server does not read it (B3).
6. **Ledgers, debt and close.** B17 server items 8 and 9 hold. An
   outcome Date is not a dedupe key and its marker is not `$y`.

**Client.** The proposed transfer uses B17 client items 1–10 in
the following joins:

1. **Routing.** The rows of each handle reach only its controller
   (B18 client item 1, B17 client item 1). No cell parse reads a Blob,
   `q`, `b` or symbol chunk, because an outcome has no such marker
   (LLP 0156 B36 client item 1).
2. **Root waits and grant.** Outcome Dates are not in the root row.
   So the dependencies of chunk 0 and the step of the grant are those
   of B17 client item 2: one for each direct `b` and one for each
   symbol slot that the parse finds absent or PENDING, none for a `$@`
   marker or a root Date slot.
3. **Parses.** Chunk 0 is parsed once and makes one client Date for
   each root Date slot (B17 client item 2, LLP 0156 B31 client item 5).
   For an `X` handle with `ri ≥ 1`, each cell and each `u` is parsed
   at most once (B18 client item 2). For a single-shot handle, the same
   (LLP 0156 B35 client item 2). The parse count of a cell depends only
   on its status, and no step of a root family changes the status of a
   cell. So these facts hold with any reentrant demand, from a listener
   of any reader, of chunk 0 or of any `q` (B17 client item 4).
4. **`X` handles with no reader.** B18 client item 4 holds: no cell of
   the handle is parsed, no parse reads `u`, and no client Date is made
   for its outcome Dates. B19 makes no claim on client Dates for such a
   handle and does not count them as observed. The root families give
   no reader to a handle (B17 client item 3), and the retained cells of
   such a handle are outside the observation (B17 client item 9).
5. **Readiness, pending count and retain.** Case `D` makes no lookup,
   chunk, dependency, listener or wait, and it adds no retain. So the
   pending count of B17 client item 5 is unchanged: the units of
   `getRoot`, the start rows, the reserved cells and the PENDING chunks
   at symbol IDs, `b` and `q`, and the residual units of cells that a
   direct fill leaves. B19 makes no claim on the exact value of the
   count after the last `C`, as in B17.
6. **Retention.** From `getRoot` to the last `C` the count is at least
   one (B17 client item 6). So every row that holds an outcome Date is
   processed with a strong reference to the response (server item 5).
   A regular or import row after the last `C` has the retention of
   B17 client item 6, with the hand-off from the retain of `q` to the
   retain of `b` in one synchronous step. Those steps read no cell and
   no `u`, and an outcome Date adds no chunk to them.
7. **Late readers.** B17 client item 7 holds. A reader that is made or
   served after `C` or EOF reads the retained cells of its handle, and
   each cell is still parsed once (B18 client item 6). The program gets
   a handle only from the root value, so such a reader exists only
   after the grant of item 2.
8. **The Date identity partition.** Take as Date sites the root Date
   slots of `F` and the outcome sites `(i, ρ, k, p)` of B18 client
   item 6. The client Date of a root slot is made by the one parse of
   chunk 0. For an outcome site it is the client Date of B18 client
   item 6:
   - **Designated cells.** For an `X` handle the sites `(i, ρ, k, p)`
     and `(i, ρ', k, p)` have the same client Date, also for a late
     reader and at `k = ti`.
   - **Distinct handles, ordinals or slots.** Different client Dates.
   - **Root slots.** The parse of chunk 0 is not the parse of a cell or
     of `u`, and different root slots are different `new Date` steps of
     that parse. So a root client Date is different from every other
     client Date.
   - **No Date past `ti`**, and **no reader**: as in B18 client item 6.

   The proposed comparison would identify the client Dates at two sites exactly when
   the sites are the same root slot or have the same `(i, k, p)`, and
   by input item 2 that is exactly when the authored Dates are the same
   object. Preservation of that identity relation across completed schedules remains open. B19
   makes no ruling on whether the certified observation includes it.
   The proposed B7 comparison would use that correspondence if the identity relation is included.
9. **Epoch and observation.** Each client Date has the authored time
   value `t`, with no DS. The observation of B17 client item 10 is
   extended at each outcome site with readers by a native Date of the
   client realm with that time value, at the same own key or index.
10. **Development steps and metadata.** B18 development item 3 holds
    for each handle: no transfer, no `_receivedDebugInfo` write and, in
    a `-P` class, no `_children` push for an outcome Date, and every
    listener of every reader of one cell gets the same client Dates.
    The metadata of B17 client item 9 is outside the observation. B19
    does not restate or complete those lists. It claims only that an
    outcome Date adds no entry, push or transfer to them, and that no
    decoded Date gets `_debugInfo` or another own property. No ruling
    on metadata.
11. **Agreement and liveness.** The proposed transfer uses B17
    client item 10 with the observation of item 9. An outcome Date adds no step that needs
    service.

**Proposed transfer.** Under these premises the B17 correspondence is the target for `MXSBT`,
`MXSBQT` and `MXSDT`, and for their `-P` classes, with the Date steps
of B18 for each handle, the observation extended by Date kind and epoch,
and the Date identity partition of client item 8. For an `X` handle
with no reader only the server Date steps apply. No ID, debt unit, row,
capture or debug entry depends on a reader count or on an outcome
Date. No new observation and no ruling.

**Limits.** Each names its first missing fact where it is known.

- **Production.** B19 has no production class. B20 gives the
  production join on the ordinary part of `MX` and on the root Blob
  fields of LLP 0159 B1, with no step of B13–B17 or B19.
- **Other combinations.** Only the six classes above are in B19.
- **Other placements and families.** As in B17 and B18: whole-item or
  whole-return Dates, array returns, Maps and Sets, shared and invalid
  Dates, aliases, Blobs, Promises and symbols in outcomes, the element
  sentinel key, Ordinary Rejecting `X`, other iterables, hints,
  failure, abort, malformed input and the renderer lift of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Byte claims.** The bytes of a Date text without DS, the timing
  values, `m`, the flush cuts, the debug arrays and the value of the
  pending count after the last `C` are not claimed.

### B20: Outcome Dates beside the production root families with `X` fields, `MXET` and `MXRET`

Prose-only. B20 reads B18 on the ordinary part of `MX` of B1 in place
of that of `MXO`, and on the root Blob fields of
[LLP 0159](0159-flight-blob-root-fields.explainer.md) B1 over that
`MX`. It uses
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B37,
B18 and [LLP 0130](0130-flight-repeatable-iterator.explainer.md) B16
as local lemmas. It is a positive source explanation at the pin for
every finite number of fields, readers, ordinary nodes, Promises,
collections, root Dates, symbols, Blob fields, windows, items, outcome
Dates and calls. It reads committed source with `git show`. It uses no
build, probe, model or gate, and no model checks it. It uses no step
of B13–B17 or B19: no development pending count, debug queue, wrapper,
capture, timing row, DX or NL.

**Production bases.**

- **`MXE`.** An input of `MX` (B1) in which no generator returns an
  array. It has `k ≥ 2` iterator fields, of which `x ≥ 1` are `X`
  fields, each with a fixed finite number `ri ≥ 0` of readers and the
  call program of B1 item 5, and at least one other admitted field
  (B1 item 2). Its ordinary part is any ordinary part of `M` of
  LLP 0156 B10, as for `ME` of LLP 0156 B37. The proposed B2–B8 correspondence includes `MXE` in both ledger
  profiles. `MXO` of B18 is a subclass of `MXE`.
- **`MXRE`.** An input of `MR` of LLP 0159 B1 whose base input is an
  input of `MXE`. LLP 0159 B2–B8 cover it with ledgers off, and
  LLP 0159 B9 with the flag on.

**Classes.** `MXET` is `MXE` with outcome Dates, and `MXRET` is `MXRE`
with outcome Dates. Both are production classes, in both ledger
profiles. B20 has no development class.

**Inputs.** An input of `MXET` or `MXRET` is an input of `MXE` or
`MXRE` with valid native Dates added to the outcomes of every
generator `gi`, of an `X` field or of a single-shot field, under these
terms:

1. **Placement.** Input item 1 of LLP 0156 B37 holds for each outcome
   Date.
2. **Outcome Dates.** Input item 2 of LLP 0156 B37 holds, with each
   iterable `Ii` added to the objects from which an outcome Date is
   disjoint.
3. **Ordinary Dates.** Input item 3 of LLP 0156 B37 holds. B20 does
   not require that a Date of the ordinary part is held by one slot.
4. **Base.** With each outcome Date replaced by `null` at its own
   slot, the input is an input of `MXE` or `MXRE` with the same
   fields, reader counts and call program. For an `X` field, the
   single-field run of `gi` with its Dates is an input of `MX1T`
   (`ri ≥ 1`) or `MX1T0` (`ri = 0`) of LLP 0130 B16. For a
   single-shot field it is an input of `SUT` of
   [LLP 0126](0126-flight-iterator-producer.explainer.md) B10. DS of
   LLP 0159 B26 is needed only for a claim that compares the bytes of
   a Date text.

B20 adds no other premise.

**Server.**

1. **Reach.** The walk of an `X` field calls the method of `Ii` once,
   in the root job, and passes `Ii` and `gi` to the serializer (B2).
   The method call changes no Flight state and reaches no outcome
   (B1 item 4). So item 3 of LLP 0156 B10 with outcome Dates holds as
   LLP 0156 B37 states it on the ordinary part of `M`, with `Ii` in
   place of `gi` as the handle key of an `X` field, and in `MXRE` with
   the Blob fields as part of the ordinary part (LLP 0159 B1 item 3).
2. **Shared state.** At an outcome Date each job takes the steps of
   LLP 0156 B37 ("B2 with outcome Dates"). The keys of the dedupe map
   are those of B2 (`R`, the iterables, the generators of single-shot
   fields, the nodes of the ordinary part and the objects of the
   return trees), and in `MXRE` also those of LLP 0159 B4 item 2. An
   outcome Date gets no lookup and no entry, and an outcome walk meets
   no key of the ordinary part. So the only hit of a job of a handle
   is its own outline root.
3. **Per handle.** So the rows that a job of handle `i` pushes, with
   the IDs relative to the counter at its start, are those of the same
   job in the single-field run of input item 4. Only the absolute IDs
   differ, and `si = i` need not hold.
4. **Totals.** B3 holds with the bound `AM` of LLP 0156 B10, or `AR` of
   LLP 0159 B5 in `MXRE`. An outcome Date adds no ID, pending unit,
   import row or length field. No reader and no call reaches the
   server (B3), so no fact depends on any `ri`, also for `ri = 0`.
5. **Order.** The proposed transfer of LLP 0156 B37 server items
   2–4 would place each outcome Date row before its handle’s `C` on
   main. The source explanation uses the absence of a server read of
   the reader count to include a handle with no reader (B3). B20 makes no claim that the
   flush cuts are those of the input with each outcome Date replaced
   by `null`.
6. **Ledgers.** With the flag on, B8 holds for `MXE` and LLP 0159 B9
   for `MXRE`. The three steps of an `X` field in B8 add no Date step,
   and LLP 0156 B37 server item 5 gives the other steps. So the flag
   adds no ID, pending unit or row.

**Client.** These are production steps.

1. **Routing.** B18 client item 1 holds: each start row makes its own
   buffer, latch and write index, and each outline `u` of handle `i`
   is referenced only by `C_i`. A row of the ordinary part, a symbol
   row, a row at `q` or `b` and a Blob definition reach no controller,
   and no cell parse reads such a chunk (LLP 0156 B37 client item 1).
2. **`X` handles with readers.** For an `X` handle with `ri ≥ 1`, the
   client facts of LLP 0130 B16 hold, as B18 client item 2 states
   them: one parse per chunk, one client Date per Date slot of a
   parsed outcome, and items 1–4 of its Date identity partition. The
   parse count depends only on the status of the chunk, and no step of
   the ordinary part, `q` or `b` changes the status of a cell. The proposed comparison uses this independence for reentrant demand
   from a reader, chunk 0, a Promise chunk or `q`.
3. **Single-shot handles.** Client items 1–6 of LLP 0156 B37 hold for
   each single-shot handle.
4. **`X` handles with no reader.** B18 client item 4 holds. The client
   calls no factory for the handle, so it has no iterator, no reserved
   cell and no parse of a cell or of `u`. No client Date is made for
   its outcome Dates. B20 makes no claim on client Dates for such a
   handle and does not count them as observed. The root families give
   no reader to a handle: only the program calls a factory (B1
   item 5).
5. **Root waits and grant.** LLP 0156 B37 client item 2 holds. The
   program gets a handle only from the root value, so a factory call
   comes only after the grant.
6. **Wake transients.** LLP 0156 B37 client item 4 holds. A factory
   call or a `next()` call in a listener parses nothing by itself.
   Each parse of a cell is one call of `initializeModelChunk`, which
   saves and restores both transients, and case `D` reads neither.
7. **Readiness and retain.** Case `D` makes no lookup, chunk,
   dependency, listener or wait, and production has no pending count
   (B18 client item 5).
8. **Late readers and strong reachability.** The handle of an `X`
   field is the iterable of `startAsyncIterable`. Each factory call
   makes an iterator with its own read index, whose `next` closes over
   the buffer and the response (lines 4199 and 4217 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   LLP 0156 B37 client item 6 gives the rest: no weak reference is in
   the path, a resolved cell holds the response, and EOF changes no
   cell. So a reader that is made or served after `C` or EOF reads the
   retained cells of its handle, and each cell is still parsed once
   (B18 client item 6). The cells of an `X` handle with no reader stay
   in the buffer and are never parsed.
9. **The hand-off from `q` to `b` in `MXRE`.** LLP 0156 B37 client
   item 7 holds.
10. **The Date identity partition.** Take as Date sites the Date
    allocations of the ordinary part (LLP 0133 B1) and the outcome
    sites `(i, ρ, k, p)` of B18 client item 6.
    - **Designated cells.** For an `X` handle, the sites
      `(i, ρ, k, p)` and `(i, ρ', k, p)` have the same client Date,
      also for a late reader and at `k = ti`, where all readers share
      the terminal cell and its one read of `u`.
    - **Distinct handles, ordinals or slots.** Different client Dates
      (B18 client item 6).
    - **An outcome site and an ordinary allocation.** The client
      Dates come from different parses, so they are different objects
      (LLP 0156 B37 client item 8). The authored Dates are also
      different (input item 2).
    - **Two ordinary allocations.** The relation of LLP 0133 B1 and B4
      holds unchanged.
    - **No Date past `ti`**, and **no reader**: as in B18 client
      item 6.

    The proposed comparison would identify the client Dates at two outcome sites exactly when the sites have the same `(i, k, p)`, and by input
    item 2 that is exactly when the authored Dates are the same
    object. Preservation of that identity relation across completed schedules remains open. B20
    makes no ruling on whether the certified observation includes it.
    The proposed B7 comparison would use that correspondence if the identity relation is included.
11. **Epoch and observation.** Each client Date at an outcome site
    with readers has the authored time value `t`, with no DS. The
    observation of B5 is extended at each such site by a native Date
    of the client realm with that time value, at the same own key or
    index. Ordinary Dates, symbols, Promise results, collections and
    Blob fields decode as in the base.
12. **Agreement and liveness.** The proposed agreement would use item 11 and, in
    `MXRE`, LLP 0159 B7. The open liveness obligation uses B6 and, in `MXRE`, LLP 0159
    B8. An outcome Date adds no step that
    needs service.

**Proposed transfer.** Under these premises the B2–B8 obligations concern `MXET`, and those of LLP 0159 B2–B9 concern `MXRET`, in both ledger profiles, with the Date
steps of LLP 0126 B10 for each handle, the outcome law and relations
1–3 of B5, the observation extended by Date kind and epoch, and the
partition of client item 10. For an `X` handle with no reader only the
server Date steps apply. No ID, pending unit, row or dependency
depends on a reader count or on an outcome Date. No new outcome shape
and no ruling.

**Limits.** Each names its first missing fact where it is known.

- **One iterator field.** B20 retains the `k ≥ 2` premise of B18, and
  `MXET` and `MXRET` do not include `k = 1`. B21 gives the separate
  classes `MXE1T` and `MXE1T0`: one `X` field beside a nonempty
  ordinary part of `MX`, with no root Blob field. B22 gives the
  separate classes `MXRE1T` and `MXRE1T0`: that base with root Blob
  fields.
- **The base `MX1` of LLP 0159 B1.** B20 takes only the base `MX`.
  LLP 0159 B1 lists `MX1` of B12 as a separate base, and B22 takes it
  as that base (`MX1RT` and `MX1RT0`). A statement that B12 reads the
  root Blob fields of LLP 0159 B1 as the other admitted field of B1
  item 2 is not proved, and no class here uses it.
- **The trees and leaves of LLP 0159 B12–B36, `MRQ` of LLP 0164, and
  Blob leaves in outcomes.** As in the limits of LLP 0156 B37.
- **Development.** B19 gives the development classes. B20 does not
  transfer `MXET` or `MXRET` to a development profile.
- **Other placements and families.** As in B18: whole-item or
  whole-return Dates, array returns, Maps and Sets in outcomes, shared
  and invalid outcome Dates, aliases across outcomes, symbols in
  outcomes, Ordinary Rejecting `X`, other iterables, hints, failure,
  abort, malformed input and the renderer lift of
  [LLP 0162](0162-flight-final-tree-lift.explainer.md).
- **Byte claims.** The bytes of a Date text without DS and the flush
  cuts are not claimed.

### B21: Outcome Dates beside an ordinary part with one `X` field, `MXE1T` and `MXE1T0`

Prose-only. B21 gives two separate claims. It does not widen B18 or
B20, which keep `k ≥ 2`. B21 takes the steps of B20 for `MXE` and
checks each of them again with one `X` field beside a nonempty
ordinary part of `MX`, with no root Blob field. It uses
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B38 for
the ordinary part and the steps that do not depend on the start tag,
and [LLP 0130](0130-flight-repeatable-iterator.explainer.md) B16 as
the local lemma for the one handle. It is a positive source explanation at the pin of a proposed extension to arbitrary finite number of readers, ordinary nodes,
Promises, collections, ordinary Dates, symbols, items, outcome Dates
and calls. It reads committed source with `git show`. It uses no
build, probe, model or gate, and no model checks it. It uses no step
of B13–B17 or B19: no development pending count, debug queue,
wrapper, capture, timing row, DX or NL.

**Production base `MXE1`.** An input of `MX` (B1) with `k = 1`, under
these terms:

1. **One `X` field.** `R` has one iterator field `f1`. It is an `X`
   field of B1 item 1: a fresh plain async iterable `I1` whose method
   returns a fresh native async generator `g1 ≠ I1`. Items 3–6 of B1
   hold. The call program of B1 item 5 fixes a finite number `r ≥ 0`
   of readers and a fixed finite call count for each. The return `ρ0`
   of `g1` is not an array. The outcomes have no Blob leaf (B1
   item 1).
2. **Nonempty ordinary part.** `R` has at least one own field other
   than `f1`, and the ordinary part satisfies item 2 of `ME1` of
   LLP 0156 B38, with its list of families and no other. This is the
   other admitted field of B1 item 2: a field of the ordinary part of
   LLP 0156 B10 item 3.
3. **No Blob.** Item 3 of `ME1` of LLP 0156 B38 holds. So no root Blob
   field of [LLP 0159](0159-flight-blob-root-fields.explainer.md) B1
   is the other admitted field.

`MXE1` is in `MX`, within the proposed B2–B8 correspondence in
both ledger profiles. B1
item 2 admits one `X` beside a field of the ordinary part, and
LLP 0158 B14 uses the same base. `MXE1` and `MXE` of B20 have no
common input, because `MXE` has `k ≥ 2`. With an empty ordinary part
the root is `MX1` of B12. That case is not in `MXE1`.

**Classes.** `MXE1T` is `MXE1` with `r ≥ 1` and outcome Dates.
`MXE1T0` is `MXE1` with `r = 0` and outcome Dates. They are separate
production classes, in both ledger profiles. B21 has no development
class.

**Inputs.** An input of `MXE1T` or `MXE1T0` is an input of `MXE1`
with valid native Dates added to the outcomes of `g1`, under input
items 1–3 of LLP 0156 B38, read with `g1` and `ρ0` in place of the
generator and return there, and with `I1` added to the objects from
which an outcome Date is disjoint. With each outcome Date replaced by
`null` at its own slot, the input is an input of `MXE1` with the same
`r` and call program. The single-field run of `g1` with its Dates is
an input of `MX1T` (`r ≥ 1`) or `MX1T0` (`r = 0`) of LLP 0130 B16. DS
of LLP 0159 B26 is needed only for a claim that compares the bytes of
a Date text. B21 adds no other premise.

**Server.** The proposed correspondence uses these cases for both
`MXE1T` and `MXE1T0`.

1. **Reach.** The walk of `f1` calls the method of `I1` once, in the
   root job, and passes `I1` and `g1` to the serializer, which compares
   them only to choose the start tag (B2). The method call changes no
   Flight state and reaches no outcome (B1 item 4). So server item 1
   of LLP 0156 B38 holds, with `I1` in place of `g1` as the handle key
   and `I1` and `g1` both held only by their holders (B1 item 3).
2. **Shared state.** At an outcome Date the job takes the steps of
   LLP 0156 B38 server item 2. The keys of the dedupe map are `R`,
   `I1`, the nodes of the ordinary part with the Promises and the
   collections, and the objects of the tree of `ρ0` (B2). `g1` is not a
   key, because no walk visits it. An outcome Date gets no lookup and
   no entry, and an outcome walk meets no key of the ordinary part. So
   the only hit of a job of the handle is its own outline root.
3. **Per handle.** So the rows that a job of the handle pushes, with
   the IDs relative to the counter at its start, are those of the same
   job in the single-field run of the inputs. Server items 1–6 of
   LLP 0130 B16 hold for that run. Only the absolute IDs differ.
4. **Totals.** B3 holds with the bound `AM` of LLP 0156 B10 item 2 with
   `k = 1` and the `X` cost of B3. An outcome Date adds no ID, pending
   unit, import row or length field. No reader and no call reaches the
   server (B3), so no fact depends on `r`, also for `r = 0`.
5. **Order.** The proposed transfer of LLP 0156 B38 server item 4
   would place each outcome Date row before `C` on main, including
   with no reader because the server does not read the count (B3). B21 makes
   no claim that the flush cuts are those of the input with each
   outcome Date replaced by `null`.
6. **Ledgers.** With the flag on, B8 holds for `MXE1`. The three steps
   of an `X` field in B8 add no Date step, and LLP 0156 B38 server
   item 5 gives the other steps. So the flag adds no ID, pending unit
   or row.

**Client.** These are production steps.

1. **Routing.** The row `s1:X` calls `startAsyncIterable` with `false`
   (`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`),
   which makes one buffer, one latch and one write index and installs
   the iterable (B4). The rows at `s1` reach only this controller.
   Client item 1 of LLP 0156 B38 gives the rest: a row of the ordinary
   part and a symbol row reach no controller, the only wire reference
   to `u` is in `C`, and no cell parse reads a chunk of the ordinary
   part.
2. **Root waits and grant.** Client item 2 of LLP 0156 B38 holds. The
   program gets the iterable only from the root value, so a factory
   call comes only after the grant.
3. **Readers, in `MXE1T`.** The client facts of LLP 0130 B16 hold:
   one parse per chunk, one client Date per Date slot of a parsed
   outcome, and items 1–4 of its Date identity partition. These facts
   are about one controller, its readers, its cells and `u`, as B18
   client item 2 states. The parse count depends only on the status of
   the chunk, and no step of the ordinary part changes the status of a
   cell. The proposed transfer includes demand from a reader, chunk 0 or a
   Promise chunk.
4. **No reader, in `MXE1T0`.** B18 client item 4 holds. The client
   calls a factory only for `x` (line 4228 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`),
   so the handle has no iterator and no reserved cell, and no call
   returns one of its cells. A resolved cell is parsed only by a read
   (`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   So no cell is parsed, the terminal cell does not read `u`, and no
   parse reads `u`. No client Date is made for an outcome Date. B21
   makes no claim on client Dates in `MXE1T0` and does not count them
   as observed. The observation of the root, the handle and the
   ordinary part reads chunk 0, the iterable and the chunks of the
   ordinary part, not a cell. The cells have no listener, so their
   fills and `close` call no function of the program.
5. **Wake transients.** Client item 4 of LLP 0156 B38 holds. A factory
   call or a `next()` call in a listener parses nothing by itself.
6. **Readiness and retain.** Case `D` makes no lookup, chunk,
   dependency, listener or wait, and production has no pending count
   (LLP 0156 B38 client item 5).
7. **Late readers and strong reachability.** The handle is the
   iterable of `startAsyncIterable`. Each factory call makes an
   iterator with its own read index, whose `next` closes over the
   buffer, the latch and the response (lines 4199 and 4217 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   Client item 6 of LLP 0156 B38 gives the rest: no weak reference is
   in the path, a resolved cell holds the response, the cells are not
   in the map of the response, and EOF changes no cell and not `u`.
   So a reader that is made or served after `C` or EOF reads the
   retained cells, and each cell is still parsed once. In `MXE1T0`
   the cells stay in the buffer and are never parsed.
8. **The Date identity partition, in `MXE1T`.** Take as Date sites the
   Date allocations of the ordinary part (LLP 0133 B1) and the outcome
   sites `(ρ, m, p)`, where reader `ρ` makes call `m ≤ t1` and `p` is
   the path of a Date slot in the outcome of ordinal `m`.
   - **Same designated cell across readers.** The sites `(ρ, m, p)`
     and `(ρ', m, p)` have the same authored Date and the same client
     Date under the proposed LLP 0130 B16 item 1 comparison, including
     a reader made or served after `C` or EOF and the shared terminal
     read of `u` at `m = t1`.
   - **Different cells or slots.** Sites with different `m`, or the
     same `m` and different `p`, have different client Dates
     (LLP 0130 B16 item 2).
   - **One reader** never repeats a site (B5 relation 2).
   - **No Date past `t1`.** Surplus cells and fast-path chunks hold no
     Date (LLP 0130 B16 item 4).
   - **An outcome site and an ordinary allocation.** The client Dates
     come from different parses, so they are different objects
     (LLP 0156 B38 client item 7). The authored Dates are also
     different (input disjointness).
   - **Two ordinary allocations.** The relation of LLP 0133 B1 and B4
     holds unchanged.

   The proposed comparison would identify the client Dates at two outcome sites exactly when the sites have the same `(m, p)`, and by input
   disjointness that is exactly when the authored Dates are the same
   object. Preservation of that identity relation across completed schedules remains open. B21
   makes no ruling on whether the certified observation includes it.
   The proposed B7 comparison would use that correspondence if the identity relation is included. `MXE1T0` has no outcome site.
9. **Epoch and observation.** In `MXE1T` each client Date at an
   outcome site has the authored time value `t`, with no DS. The
   observation of B5 is extended at each such site by a native Date
   of the client realm with that time value, at the same own key or
   index. In both classes ordinary Dates, symbols, Promise results and
   collections decode as in `MXE1`.
10. **Agreement and liveness.** The open agreement and liveness obligations use the
    observation of item 9 and the service conditions of B6. An outcome Date adds no
    step
    that needs service, and EOF grants nothing.

**Proposed transfer.** Under these premises the B2–B8 obligations concern `MXE1T` in both ledger profiles, with the Date steps of LLP 0126 B10 for the one
handle, the outcome law and relations 1–3 of B5, the observation
extended by Date kind and epoch, and the partition of client item 8.
The corresponding obligations concern only server Date steps for `MXE1T0` and comparison of the root, handle and ordinary part. No ID,
pending unit, row or dependency depends on `r` or on an outcome Date.
No new outcome shape and no ruling.

**Limits.** Each names its first missing fact where it is known.

- **Root Blob fields with one `X`.** Not in `MXE1T` or `MXE1T0`. B22
  gives the separate classes `MXRE1T`, `MXRE1T0`, `MX1RT` and
  `MX1RT0`.
- **Ordinary values outside the list of `ME1` item 2 of LLP 0156
  B38.** As in the limits of LLP 0156 B38.
- **The trees and leaves of LLP 0159 B12–B36, `MRQ` of LLP 0164, and
  Blob leaves in outcomes** (`MB1+` of LLP 0158 B14). As in the limits
  of LLP 0156 B37. LLP 0158 B20 gives Blob leaves in outcomes as the
  separate class `MB1+T`, also with no reader, only with an ordinary
  part of the form of LLP 0156 B27 items 1–2, and LLP 0158 B21 as
  `MB1+SDT`, with that ordinary part and singly held valid Dates and
  registry symbols at its field and index slots. LLP 0158 B22 gives
  `MB1+TP`: `MB1+T` with root fields that each hold a fresh unshared
  exact native Promise with a fresh disjoint record or dense array as
  its result, and LLP 0158 B24 gives `MB1+SDTP`: `MB1+SDT` with these
  Promise fields. LLP 0158 B25 gives `MB1+TPD` and B26 gives
  `MB1+SDTPD`: these classes with valid singly held Dates at field and
  index slots of the results. LLP 0158 B27 gives `MB1+TPS`: `MB1+TP`
  with registry symbols at field and index slots of the results, and
  B28 gives `MB1+TPDS`: `MB1+TP` with both.
- **Development.** B21 does not transfer `MXE1T` or `MXE1T0` to a
  development profile.
- **Other placements and families.** As in B20.
- **Byte claims.** The bytes of a Date text without DS and the flush
  cuts are not claimed.

### B22: Outcome Dates with one `X` field and root Blob fields, `MXRE1T`, `MXRE1T0`, `MX1RT` and `MX1RT0`

Prose-only. B22 gives four separate claims on two bases. It does not
widen B20, which keeps `k ≥ 2`, B21, which has no Blob, or B12. It uses
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B39 for
the root Blob fields of
[LLP 0159](0159-flight-blob-root-fields.explainer.md) B1 beside one
handle, B21 and B12 for the base, and
[LLP 0130](0130-flight-repeatable-iterator.explainer.md) B16 as the
local lemma for the one handle. It is a positive source explanation
at the pin for every finite number of readers, ordinary nodes,
Promises, collections, ordinary Dates, symbols, Blob fields, windows,
items, outcome Dates and calls. It reads committed source with
`git show`. It uses no build, probe, model or gate, and no model checks
it. It uses no step of B13–B17 or B19: no development pending count,
debug queue, wrapper, capture, timing row, DX or NL.

**Production bases.**

- **`MXRE1`.** An input of `MR` of LLP 0159 B1 whose base input is an
  input of `MXE1` of B21, with at least one root Blob field. The other
  admitted field of B1 item 2 is a field of the nonempty ordinary part
  of `MXE1` (B21, base item 2). It is a field of LLP 0156 B10 item 3,
  not a Blob field. So the base is in `MX`, and LLP 0159 B1 lists `MX`
  as a base.
- **`MX1R`.** An input of `MR` of LLP 0159 B1 whose base input is an
  input of `MX1` of B12, with at least one root Blob field. LLP 0159
  B1 lists `MX1` as a separate base, and its item 1 states that such a
  base has the Blob fields beside its one iterator field and no other
  ordinary part. So the own fields of `R` are `f1` and the Blob fields.
  The return `ρ0` of `g1` is not an array, and no outcome holds a Blob
  (B1 item 1).

**`MX1R` and B1 item 2.** B22 does not read a root Blob field as the
other admitted field of B1 item 2, and it does not claim that `MX1R`
is in `MX`. LLP 0159 B1 item 3 states that LLP 0156 B10 item 3 holds
with the Blob fields as part of the ordinary part. That is a
disjointness fact, and B22 does not use it for B1 item 2. The base
results for `MX1R` are those of B12, whose check shows that no step of
B2–B8 uses B1 item 2, and LLP 0159 B2–B9 for the base `MX1`. The
statement that the B20 limits name for `MX1` is not proved, and B22
does not need it.

LLP 0159 B2–B8 cover both bases with ledgers off, and LLP 0159 B9 with
the flag on. No two of `MXRE1`, `MX1R`, `MXE1` of B21 and `MXRE` of
B20 have a common input: `MXRE` has `k ≥ 2`, `MXE1` has no Blob field,
and `MX1R` has no field other than `f1` and the Blob fields, while
`MXRE1` has one.

**Classes.** `MXRE1T` and `MXRE1T0` are `MXRE1` with outcome Dates,
with `r ≥ 1` and `r = 0` readers. `MX1RT` and `MX1RT0` are `MX1R` with
outcome Dates, with `r ≥ 1` and `r = 0` readers. They are separate
production classes, in both ledger profiles. B22 has no development
class.

**Inputs.** An input of each class is an input of its base with valid
native Dates added to the outcomes of `g1`, under input items 1–3 of
LLP 0156 B38 with the changes of input items 1 and 2 of LLP 0156 B39.
They are read with `g1` and `ρ0` in place of the generator and return
there, and with `I1` added to the objects from which an outcome Date
is disjoint. With each outcome Date replaced by `null` at its own slot,
the input is an input of its base with the same `r`, Blob fields and
call program. The single-field run of `g1` with its Dates is an input
of `MX1T` (`r ≥ 1`) or `MX1T0` (`r = 0`) of LLP 0130 B16. In `MX1RT`
and `MX1RT0` no field holds an ordinary Date. DS of LLP 0159 B26 is
needed only for a claim that compares the bytes of a Date text. B22
adds no other premise.

**Server.** The proposed correspondence uses these cases for all
four classes.

1. **Reach.** The walk of `f1` calls the method of `I1` once, in the
   root job, and passes `I1` and `g1` to the serializer, which compares
   them only to choose the start tag (B2). The method call changes no
   Flight state and reaches no outcome (B1 item 4). So server item 1 of
   LLP 0156 B39 holds, with `I1` in place of `g1` as the handle key,
   and `I1` and `g1` each held only by its holder (B1 item 3).
2. **Shared state.** Server item 2 of LLP 0156 B39 holds. The keys of
   the dedupe map are `R`, `I1`, in `MXRE1` the nodes of the ordinary
   part with the Promises and the collections, the objects of the tree
   of `ρ0` (B2, B12 item 1), and the keys of LLP 0159 B4 item 2. `g1`
   is not a key, because no walk visits it. An outcome Date gets no
   lookup and no entry. So the only hit of a job of the handle is its
   own outline root. The rows that a job of the handle pushes, with the
   IDs relative to the counter at its start, are those of the same job
   in the single-field run of the inputs, and server items 1–6 of
   LLP 0130 B16 hold for that run.
3. **IDs, bound and `s1`.** The bound is `AR` of LLP 0159 B5, with
   `A0 = AM` of LLP 0156 B10 item 2 for `k = 1` and the `X` cost of B3.
   In `MX1R` the ordinary terms of `AM` are zero, so
   `A0 = 1 + R1 + D1` (B12 item 2). Require `AR ≤ 2^31 - 1`. B12
   item 2 gives `s1 = 1` for `MX1` with no Blob field. A Blob field
   before `f1` in the walk order reserves its `b` or `q` before the
   stream task, so `s1 = 1` need not hold here. B22 uses only the IDs
   relative to the start of a job and the fact that all IDs are
   distinct. An outcome Date adds no ID, pending unit, import row or
   length field. No reader and no call reaches the server (B3), so no
   fact depends on `r`, also for `r = 0`.
4. **Order and close.** The open transfer of LLP 0156 B39 server
   items 4 and 5 would place each outcome Date row before `C` on
   main, order the `q` rows and input blocks by LLP 0159 B3 O1–O4,
   and place EOF after the rows. The explanation assumes no server
   dependency on the reader count (B3). B22 makes no claim that
   the flush cuts are those of the input with each outcome Date
   replaced by `null`.
5. **Ledgers.** With the flag on, B8 holds for `MXE1`, B12 item 5 for
   `MX1`, and LLP 0159 B9 for the Blob work. The three steps of an `X`
   field in B8 add no Date step, and server item 6 of LLP 0156 B39
   gives the other steps. So the flag adds no ID, pending unit or row.

**Client.** These are production steps.

1. **Routing.** The row `s1:X` calls `startAsyncIterable` with `false`
   (`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`),
   which makes one buffer, one latch and one write index and installs
   the iterable (B4). The rows at `s1` reach only this controller.
   Client item 1 of LLP 0156 B39 gives the rest: a row of the ordinary
   part, a symbol row, a row at `q` or `b` and a definition reach no
   controller, and no cell parse reads such a chunk.
2. **Root waits and grant.** Client item 2 of LLP 0156 B39 holds. The
   base dependencies are those of LLP 0134 B8 for the ordinary part of
   `MXRE1`, and there are none in `MX1R`. Each direct `b` that the
   parse finds missing adds one. The program gets the iterable only
   from the root value, so a factory call comes only after the grant.
3. **The hand-off from `q` to `b`.** Client item 3 of LLP 0156 B39
   holds. A listener of `q` can call a factory or `next()`. A factory
   call parses nothing, and a `next()` call is a call of one reader.
4. **Readers, in `MXRE1T` and `MX1RT`.** The client facts of LLP 0130
   B16 hold: one parse per chunk, one client Date per Date slot of a
   parsed outcome, and items 1–4 of its Date identity partition. These
   facts are about one controller, its readers, its cells and `u`. The
   parse count depends only on the status of a chunk, and no step of
   the ordinary part, of `q`, of `b` or of a definition changes the
   status of a cell. The proposed transfer includes demand from a reader, chunk 0, a
   Promise chunk or `q`.
5. **No reader, in `MXRE1T0` and `MX1RT0`.** Client item 4 of B21
   holds: the handle has no iterator and no reserved cell, no cell is
   parsed, the terminal cell does not read `u`, and no client Date is
   made for an outcome Date. B22 makes no claim on client Dates in
   these classes and does not count them as observed. The root grant,
   the Blob decode and the release of `q` parse chunk 0, the chunks of
   the ordinary part, `q`, `b` and the definitions, and no cell (client
   item 1). So the Blob fields add no decode of an outcome. The cells
   have no listener, so their fills and `close` call no function of
   the program.
6. **Wake transients and readiness.** Client item 4 of LLP 0156 B39
   holds. A factory call or a `next()` call in a listener parses
   nothing by itself. Each parse of a cell is one call of
   `initializeModelChunk`, and case `D` reads neither transient, makes
   no dependency, and production has no pending count.
7. **Late readers, EOF and strong references.** The handle is the
   iterable of `startAsyncIterable`. Each factory call makes an
   iterator with its own read index, whose `next` closes over the
   buffer, the latch and the response (lines 4199 and 4217 of
   `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   Client item 5 of LLP 0156 B39 gives the rest: no weak reference is
   in the path, EOF changes no cell, not `u`, no recipe at chunk 0, at
   a Promise chunk, at `q` or at `b`, and no definition, and a root or
   `q` recipe that is first parsed after EOF makes its Blob with no
   dependency. So a reader that is made or served after `C` or EOF
   reads the retained cells, and each cell is still parsed once. In
   `MXRE1T0` and `MX1RT0` the cells stay in the buffer and are never
   parsed, also after EOF.
8. **The Date identity partition, in `MXRE1T` and `MX1RT`.** The
   proposed transfer extends B21 client item 8 using the explanation
   of LLP 0156 B39 client item 6: a Blob is not a Date site, the rows at `q` and `b` and
   the definitions hold no `$D`, and each new Blob is one allocation
   that is not equal to another value of the observation. In `MX1RT`
   there is no ordinary allocation. The proposed client Date alias partition groups
   outcome sites by `(m, p)`, which is the authored partition under input disjointness.
   Preservation of the relation across completed schedules remains open. B22 makes no
   ruling on whether the
   certified observation includes it. The proposed B7 comparison would use that correspondence if the identity relation is included. `MXRE1T0`
   and `MX1RT0` have no outcome site.
9. **Epoch and observation.** In `MXRE1T` and `MX1RT` each client Date
   at an outcome site has the authored time value `t`, with no DS. The
   observation of B5 is extended at each such site by a native Date of
   the client realm with that time value, at the same own key or
   index. In the four classes the ordinary part decodes as in the base,
   and the Blob fields as in LLP 0159 B7.
10. **Agreement and liveness.** The open agreement and liveness obligations use item 9
    and LLP 0159 B7 for the observation, and B6 and LLP 0159 B8 for service. In
    `MXRE1T0` and `MX1RT0` the proposed comparison includes the root, the handle, the
    ordinary part and the Blob fields.
    An outcome Date adds no step that needs service, and EOF grants
    nothing.

**Proposed transfer.** Under these premises the B2–B8 and LLP 0159 B2–B9 obligations concern `MXRE1T`, and those of B12 and LLP 0159 B2–B9 concern `MX1RT`,
in both ledger profiles. The Date steps are those of LLP 0126 B10 for
the one handle, with the outcome law and relations 1–3 of B5, the
observation extended by Date kind and epoch, and the partition of
client item 8. For `MXRE1T0` and `MX1RT0`, the proposed transfer concerns only server Date steps and comparison of the root, handle, ordinary part and Blob fields. No ID, pending unit, row
or dependency depends on `r` or on an outcome Date. No new outcome
shape and no ruling.

**Limits.** Each names its first missing fact where it is known.

- **A root Blob field as the other admitted field of B1 item 2.** Not
  claimed. B22 reaches `MX1R` only through the base `MX1` of
  LLP 0159 B1.
- **The trees and leaves of LLP 0159 B12–B36, `MRQ` of LLP 0164, and
  Blob leaves in outcomes.** As in the limits of LLP 0156 B37.
- **Blobs outside LLP 0159 B1.** As in the limits of LLP 0156 B39.
- **Ordinary values outside the list of `ME1` item 2 of LLP 0156
  B38.** As in the limits of LLP 0156 B38.
- **Development.** B22 does not transfer its classes to a development
  profile.
- **Other placements and families.** As in B20.
- **Byte claims.** The bytes of a Date text without DS and the flush
  cuts are not claimed.

### B23: Q69 bound for terminal and surplus calls at dispatch boundaries

In the main and alt profiles of B9, each issued designated terminal call
selects the handle's terminal cell, shared across its readers. The cell
is pending before dispatch of that handle's `C` and owns the return
afterward as an abstract return tag. A retained surplus cell is pending
before `C` and done with undefined
afterward. A fast result is done with undefined and has its own site,
past the frozen buffer length. A lagging reader in main can select a
surplus cell reserved by another reader. Alt has only one surplus
reader on the repeatable handle, so it exercises both routes but not
cross-reader sharing of that ordinal.

TLA tree/l4/flight-wire/FlightRepeatableReaders.tla#TerminalAtClose
TLA tree/l4/flight-wire/FlightRepeatableReaders.tla#SurplusAtClose

The native main fixture gives f1 item 11 and return 12, and f2 item 21
and return 22. Alt gives f1 items 11 and 12 and return 13, and f2 bare
C with an undefined return. The replay projects out scalar writers
and observes whole-row dispatch. It checks retained, late and early
programs in repeatable main, and retained and late programs in alt.
It observes the selected JavaScript chunk and initialized result,
including the surplus wrapper's own `value` membership. This replay
corroborates the dispatch-boundary projection for those timings.
The [Q69 bound and runbook](../docs/support/flight-mixed-iterators-bound.md)
records the schedules and exclusions.

[LLP 0156 B41](0156-flight-multiple-iterator-fields.explainer.md#b41-initialize-the-owed-results-in-four-fixed-mixed-root-programs)
checks the exact ten-call main program and the unchanged seven-call
alternate program, with every designated attachment served. The main
program includes two readers reaching the shared terminal and each
requesting a surplus result, plus a third reader of the first item.
The owed alternate orders the long reader before the short reader, as
in B29. It assumes a healthy nonpressured writable and independent
service of the passive attachments. Its observation includes finish,
EOF, initialization and service, which are outside the B9 predicate.
Other caller programs remain outside that check.

### B24: Two reader sites on the first repeatable yield

Prose-only transfer to the shared check in LLP 0156 B42. In the exact
main and alternate B23 roots, the first two participating readers of
f1 both select its first retained ordinal. The middle registration
uses the second reader's call site, not another call on the first
cursor. Both sites share a cell and observe the same result because
the cursors read the one buffer
(`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
If the middle registration is made while the shared cell is pending,
it joins that cell's listener list. Once the cell is initialized, a
new registration runs inline. The designated callback itself makes one
nested same-cell registration, which is served before the outer callback
resumes. Each registration is served once. The observed order is local
to that cell and follows the first callback, nested callback, return
marker, middle callback, then final callback.

A retained surplus ordinal can also be shared by the two main
readers. This direct callback program registers only at the first yield.
Post-close calls past the frozen buffer have independent chunks and
results. The alternate exercises both surplus routes without a
cross-reader surplus pair. The
[callback evidence](../docs/support/flight-mixed-callback-evidence.md)
separates logical keys from observed JS chunk and result identity.

### B25: Landmark slicing of the captured main word

Prose-only transfer to LLP 0156 B43. The main capture has the repeatable
start on field 1 and single-shot start on field 2. The capture and
landmark model retain both scalar writer rows before their respective C
rows. The archived repeatable fixture checks 68 bytes, 46 landmarks,
1,035 edges and the all-cuts trace for that word. Reader scheduling
falls outside this slicing bound.

### B26: Native adoption at repeatable reader sites

Prose-only transfer to the shared check in LLP 0156 B44 for the exact
main and alternate B23 roots. Both first-yield sites of B24 are
eligible for the single adoption, including the second reader's
actual `next()` result. The reaction observes the same object that
the direct callbacks receive, whether the peer has already attached
or does so later.

For terminal results the selected site is the first participating
reader's terminal call. For surplus it is the second reader's third
call in repeatable main and the long reader's fourth call in the
alternate. In main, an early reservation by the first reader can
survive C and be adopted through the second reader after EOF. If both
readers reach the surplus only after C without a reservation, they
get different chunks and different result objects. The alternate has
no peer surplus call. These statements distinguish cell identity,
not an order between reactions on these sites.

### B27: Two native adoptions at competing or aliased sites

Prose-only transfer of LLP 0156 B45 to the two exact B23 repeatable
programs. The competing variant selects the first result of f1 and f2.
The f2 result is an item in main and the bare terminal in alt. The alias variant
selects A1 and B1 in main, and long-1 and short-1 in the alternate.
The retained f1 chunk and its result object are shared, but the two
native promises and their reaction obligations are distinct.

### B28: Q69 attachment and callback bound for the repeatable site pairs

Prose-only transfer of [LLP 0253](0253-flight-mixed-site-pair-callback-bound.explainer.md)
to this LLP's exact ten-site main and seven-site alternate programs.
The Q69 proposal uses exactly two passive top-level registrations at any
issued pair of sites, including the same site twice. Each can be a direct
listener or a native adoption. The direct listener performs the prescribed
nested same-cell check and issues no demand. Passivity fixes the call
program. The model explores assignment and service order, and the native
replay samples the timings documented in LLP 0253.

### B29: Passive callbacks and render service under the serviced relay

Prose-only transfer to [LLP 0275](0275-flight-serviced-alternate-callbacks.explainer.md)
for the exact repeatable alternate. The call order is long f1 (four),
short f1 (one), then f2 (two). The bounded replay uses the root-prefix
and suffix writes of LLP 0270 and seven proper call cuts, from zero
through six calls before the suffix. For each cut one schedule attaches
at prefix sites before the suffix and at remaining sites after stable
commit. The other attaches at every site after commit. In both, the
post-EOF continuation issues the remaining calls and submits the
complete ordered list. The replay checks result identity, exactly one
delivery per designation, and stable primary DOM in the same run.
The model assumes weak fairness of the seven relay actions and its two
attachment actions.

## Boundary contract

The source explanation proposes correspondence for `MX` of B1 and `MX1` of B12, each in the
pinned build with the ledger flag on and no authored ledger use, and in
the ledger-off profile of LLP 0134. B13 proposes coverage for `MXD` in the
conditional development profile of LLP 0126 B5 and `MXD-P` in the
unpatched default `NODE_DEV` bundle, under the premises that B13
names. B14 proposes coverage for `MXR`, `MXR-P`, `MXR1` and `MXR1-P`, B15 proposes coverage for
`MXF` and `MXF-P`, B16 proposes coverage for `MXZ` and `MXZ-P`, and B17 proposes coverage for
`MXSB`, `MXSB-P`, `MXSBQ`, `MXSBQ-P`, `MXSD` and `MXSD-P`, in the same
two profiles. B18 proposes coverage for `MXT` in both ledger profiles, and `MXFT`,
`MXFT-P`, `MXZT` and `MXZT-P` in the two development profiles, with
the Date identity partition of B18 and no client Date for an `X`
field with no reader. B19 proposes coverage for `MXSBT`, `MXSBQT`, `MXSDT` and their
`-P` classes, the roots of B17 with the outcome Dates of B18, in the
two development profiles, with the Date identity partition of B19 and
no client Date for an `X` field with no reader. B20 proposes coverage for `MXET` and
`MXRET`, the production roots `MX` with `k ≥ 2` and no array return and those
roots with the root Blob fields of LLP 0159 B1, with the outcome Dates
of B18, in both ledger profiles, with the Date identity partition of
B20 and no client Date for an `X` field with no reader. B21 proposes coverage for
`MXE1T` and `MXE1T0`, separate production classes: the roots `MX` with
one `X` field with `r ≥ 1` or `r = 0` readers, a nonempty ordinary
part in the families of LLP 0156 B38, no Blob and no array return,
with the outcome Dates of B18, in both ledger profiles, with the Date
identity partition of B21 for `MXE1T` and no client Date for
`MXE1T0`. B22 proposes coverage for `MXRE1T`, `MXRE1T0`, `MX1RT` and `MX1RT0`,
separate production classes: one `X` field with `r ≥ 1` or `r = 0`
readers and one or more direct or Promise-result Blob fields of
LLP 0159 B1, over `MX` with a nonempty ordinary part in the families
of LLP 0156 B38, or over `MX1` of B12 with no other field, no Blob in
an outcome and no array return, with the outcome Dates of B18, in both
ledger profiles, with the Date identity partition of B22 for `r ≥ 1`
and no client Date for `r = 0`. B22 does not read a Blob field as the
other admitted field of B1 item 2. LLP 0130 B14 proposes coverage for
`MX1` in development for `r ≥ 1`, and LLP 0130 B15 for `r = 0`, under DX and with no array return. The
candidate observation is that of B5. These general correspondences
remain open beyond the B9 and B23–B29 finite profiles. B10 names the first missing premise of the known open
cases. The list is not complete.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:2778@f732f2ad70f3`
  calls the method of the iterable once, and
  `Source packages/react-server/src/ReactFlightServer.js:2003@f732f2ad70f3`
  chooses the start tag.
- `Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`
  starts an `X` handle, and
  `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`
  makes its one buffer, latch and write index.
- `Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`
  gives each factory call its own read index, and
  `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`
  reads a cell, reserves one, or takes the fast path.
- `Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4176@f732f2ad70f3`
  latch, write the terminal and resolve the reserved suffix.

## Invariants

The B9 table gives each configured invariant and property guard.
Storage safety covers the open and closed length and cursor laws at
abstract dispatch boundaries. Ordinal safety covers retained and fast
site selection, sharing and outcome tags. B23 adds terminal and surplus
checks on both sides of latch for main and alt. R-105 leaves wider
reader and writer correspondence open.


## Model

`FlightRepeatableReaders` (B9). The omissions are listed in B9.

## Rulings

[R-105](../docs/support/rulings.md#r-105) records exact successful relay
intersections under row 68. B9 supplies the separate abstract reader
regressions, and B23 cites the dispatch-boundary ruling for its exact
terminal and surplus fixtures. The general mixed-root and reader-count
claims remain open.

Q64 and Q65 keep their counted FAILs
and allowances. Q62 remains open with no qualified pass. No Q66: B5
applies the existing statement of LLP 0126 B1 on wrappers and states
the exact dependency. B13–B22 make no ruling. The
[decision index](../docs/decisions.md) names the next question and the
counted failures.

## Verification and completion

This section owns the shared mixed-iterator, owed-read, slicing and
callback source recipes, including the distinct `--pair` invocation
and the historical versions below.

### Current checkout

Install with `pnpm install --frozen-lockfile`. Use the lockfile's
Everystate 0.4.7. The focused selector checks both ordinary configs
and their ten registered mutants. The shell case adds the manual zero
config and three main witnesses. The joint case separately checks safety
and weakly fair completion, runs the two alternate witnesses and also
exercises the single-shot profiles and controls. Use fresh report paths.

Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

```sh
checker="$PWD/node_modules/everystate/native/$(node -p 'process.platform + "-" + process.arch')/everystate"
reports=$(mktemp -d)
pnpm check --only FlightRepeatableReaders --only FlightRepeatableReaders.alt
pnpm flight repeatable-readers -- "$reports/readers"
pnpm flight mixed-iterators -- "$reports/iterators" "$checker"
pnpm flight mixed-owed -- "$reports/owed" "$checker"
pnpm flight mixed-site-pairs
pnpm flight mixed-site-pairs-tla -- "$checker"
pnpm check --only FlightServicedAlternate --only FlightServicedAlternate.alt
```

The source cases require production Flight artifacts stamped to this
checkout's `react.sha`, including `built.sha` and `flight.sha`, and a
matching React source HEAD. Build with `pnpm build react` followed by
`pnpm build flight` if the artifacts are absent. The serviced replay
also requires `dom.sha`, the matching DOM bundle and the workspace
harness dependencies. It takes the workspace root as its first
argument. Runs on a refreshed pin compare behaviour on that pin.

```sh
artifacts="$PWD/.react"
pnpm flight mixed-iterators-source --mode production -- "$artifacts" "$reports/bound" "$checker"
pnpm flight mixed-owed-source --mode production -- "$artifacts"
pnpm flight mixed-iterator-slices-source --mode production -- "$artifacts" "$reports/slices" "$checker"
pnpm flight mixed-callbacks-source --mode production -- "$artifacts" "$reports/callbacks"
pnpm flight mixed-callbacks-source --mode production -- "$artifacts" "$reports/pair" --pair
pnpm flight mixed-site-pairs-source --mode production -- "$artifacts" "$checker"
NODE_ENV=production pnpm exec node docs/support/flight-demand-render/serviced-list.mjs \
  "$PWD" "$reports/serviced-alternate" alternate-callbacks
```

### Historical pins

For B2–B8 and B12–B22, inspect the committed source at
`f732f2ad70f3334c7631b4cf7da413b0471521ea` with the cited line ranges.
For example, with a matching React checkout, read the close and reader
paths as follows.

```sh
git -C .react/source show 'f732f2ad70f3:packages/react-client/src/ReactFlightClient.js' \
  | sed -n '4152,4226p'
```

Repository commit `35aa168801e67a1f78ed7c452c73f271d57cc0f7` retains the
original three abstract profiles and main witnesses. In an isolated
checkout at that commit, install its lockfile and run
`sh scripts/check-flight-repeatable-readers.sh <new-report-dir>`.
It selects that checkout's tla-ts 0.0.10 directly. Its main and
alt configs predate the two B23 invariants.

Repository commit `9637fcccd3b7f5898644af5338f4bc4d245b8778` retains
the historical React pin and direct model and source launchers for
B23–B29. In a separate checkout at that commit, install its lockfile
and use its stamped artifacts. If a build is needed, use
`pnpm build:react` and `pnpm build:flight` there. The model-only
commands require no React build. The archived shell case takes just
an unused report directory and defaults to Everystate 0.4.7.

```sh
checker="$PWD/node_modules/everystate/native/$(node -p 'process.platform + "-" + process.arch')/everystate"
reports=$(mktemp -d)
artifacts="$PWD/.react"
pnpm check:llp-refs
pnpm check:pairing
sh scripts/check-flight-repeatable-readers.sh "$reports/readers"
pnpm exec node scripts/check-flight-mixed-iterators.mjs "$reports/iterators" "$checker"
pnpm exec node scripts/check-flight-mixed-owed.mjs "$reports/owed" "$checker"
pnpm exec node scripts/check-flight-mixed-site-pairs.mjs
pnpm exec node scripts/check-flight-mixed-site-pairs-tla.mjs "$checker"
pnpm check --only FlightServicedAlternate --only FlightServicedAlternate.alt
NODE_ENV=production pnpm exec node scripts/check-flight-mixed-iterators-source.mjs \
  "$artifacts" "$reports/bound" "$checker"
NODE_ENV=production pnpm exec node scripts/check-flight-mixed-owed-source.mjs "$artifacts"
NODE_ENV=production pnpm exec node scripts/check-flight-mixed-iterator-slices-source.mjs \
  "$artifacts" "$reports/slices" "$checker"
NODE_ENV=production pnpm exec node scripts/check-flight-mixed-callbacks-source.mjs \
  "$artifacts" "$reports/callbacks"
NODE_ENV=production pnpm exec node scripts/check-flight-mixed-callbacks-source.mjs \
  "$artifacts" "$reports/pair" --pair
NODE_ENV=production pnpm exec node docs/support/flight-demand-render/serviced-list.mjs \
  "$PWD" "$reports/serviced-alternate" alternate-callbacks
```

Use the [site-pair source replay at `9637fccc`](0253-flight-mixed-site-pair-callback-bound.explainer.md#replay-at-9637fccc).

Omit the optional capture label on the iterator-bound and owed source
commands. Their parent paths perform the replay and spawn their own
`--conditions=react-server` children with the capture label supplied
internally. Omit the callbacks selector for direct and single-adoption
runs. Pass `--pair` for the two-adoption runs. The owed model command
checks all four authored programs when the profile filter is omitted.
The site-pair TLA
launcher defaults to one worker when its optional second argument is
absent. The serviced script's omitted mode selects a different list
program, so pass `alternate-callbacks` for B29.

### Evidence needed for a library theorem

The controller is library code whose caller supplies the fixed
no-argument program, successful allocation and service premises.
At the B9 bounds the checked safety conditions expose defects in
storage, selection, sharing and terminal and surplus tags. The mutants
exercise individual violations of those conditions. The main and alt
witnesses demonstrate when surplus identity can change with timing.
B23–B29 add source observations of exact values, initialization,
attachments and rendering at their declared sites and timings.

A rewrite comparison needs a simulation from each allowed concrete
step to a controller step or a stutter. It must preserve the
handle/reader/ordinal map, the buffer and cursor laws, and the B5
alias partition as well as the terminal and surplus observations
credited by each replay. At a wake, track the written cell while the
write index has yet to advance. At close, track the terminal write
separately from the suffix loop and show that nested demand preserves
the frozen length and each reader's cursor law. To lift service, prove
that pending cells initialize and that each owed listener or native job
is eventually served under its own premise. To lift production and
development variants, discharge the writer and framing projection and
each family's premises, including the host-dependent Blob/Promise and
Date observations. The finite model and mutants provide regression
evidence. Formal verification of the library and rewrite equivalence
across those inputs require the missing simulation and service proofs.

B13–B22 remain source-only proposals. The pinned native replays in
B23–B29 concern their fixed production programs. This LLP adds no gate
row or grade.
