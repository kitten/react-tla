# Successful repeatable X fields with several readers in the mixed Flight root

**Type:** Explainer
**Status:** Active
**Systems:** Plan 9 round 3, pinned webpack Node main production transport and client (Q18)

## Intent and status

[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B10
composes single-shot iterator fields with the Promise, collection, Date
and symbol parts of the
[LLP 0134](0134-flight-producer-word-certificate.explainer.md) joint
root, and B12 bridges the pinned ledger flag for that mixed input. Both
leave a repeatable `X` open. [LLP 0130](0130-flight-repeatable-iterator.explainer.md)
proves one successful `X` with exactly two readers as the only root
field, with ledgers off.

This LLP proves, at React `f732f2ad70f3334c7631b4cf7da413b0471521ea`,
a mixed root where one or more fields are successful ordinary `X`
fields, each with any finite number of readers, beside at least one
other admitted successful field. B2–B3 reuse the server results of
LLP 0156 with the iterable in place of the generator. B4 derives the
shared slot array and the per-reader cursors from the client source for
every number of readers. B5 separates outcomes from identity. B6 gives
service, B7 the completed agreement and B8 the ledger flag bridge. B9
is a finite abstract model. B10 lists the open cases and B11 separates
proof, family lemmas and premises. B12 shows that the proof does not
use the other field, and gives the corollary for one `X` as the only
root field, with any finite number of readers, in both ledger
profiles.

This is a source proof in prose for every finite number of fields,
readers, items and calls under the premises of B1. It advances Q62
coverage for this class only. The Q62 coverage requirement is still
unmet. This LLP gives no qualified pass and no Q60 cutoff.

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
Only its outcomes are walked. So LLP 0156 B2 holds for `MX` with `Ii`
in place of `gi`: the keys of the map are `R`, the iterables, the
generators of single-shot fields, the objects of the ordinary part and
the objects of the return trees of each handle. Each walk hits only
keys of its own part, and the only hit of a handle is its return
outline root at its own ID. The `modelRoot`, row size, task set and
abort facts of LLP 0156 B2 items 3–5 do not depend on the start tag.

The method call is authored code of the root job. It runs to its end
inside the walk, before the serializer starts. By B1 item 4 it changes
no Flight state.

### B3: IDs, the word and the debt on the server

Prose-only. The `X` tag costs the same as `x` (LLP 0130 B2). So
LLP 0156 B3–B5 hold for the handles of `MX` as they are: the stream of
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

*Proof.* Induct on the steps. Initially all counts are `0`. An item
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
the wake transient, and it also keeps the equations. ∎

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

These facts hold during the wake:

1. **Equations.** The write changed no cursor and no length. Cell `w`
   exists because a call reserved it, so `L = maxρ dρ > w`. A nested
   call keeps `L = max(w, maxρ dρ)` and `dρ = mρ`, as in the proof.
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

When the wake returns, the fill increments `w`, and the open lemma
holds again at the next step boundary.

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

**Site law.** Call ordinal `k` of any reader gets cell `k - 1` if
`k ≤ LC`, and otherwise its own new fast-path chunk. A call before the
latch has `k ≤ mρ ≤ LC`. Cell `k - 1` is item `k` for `k ≤ n`, the
terminal for `k = t` and a surplus done cell for `k > t`. So a call
never gets an item cell or the terminal cell by its timing. A fast-path
call has `k > LC ≥ t`.

**Reentrant calls.** A call from a listener that a fill or the close
loop wakes is an ordinary call of its reader at that point. Row
dispatch is not reentrant, so it cannot start another fill. During the
wake of an item or of the terminal, `w` still names the written cell
(wake transient). During the wake of a surplus cell, the loop has
already advanced `w` past that cell, and `L` is fixed. So a nested call
by another reader can select the written cell, a surplus cell that the
loop has not reached, or, after the latch, a fast-path chunk. The loop
still resolves each reserved surplus cell with done (LLP 0130 B3).
Inside callbacks, the length and cursor equations, the latch and
closed lemmas and the site law hold. The pending clause of the open
lemma holds only at step boundaries.

**Bounds.** Require `t ≤ 2^32 - 1` and `L + 1 ≤ 2^32 - 1` at every
append before the latch, for the combined demand of all readers of the
handle, as in LLP 0130 B3. Neither bound is a Q60 cutoff.

### B5: Outcomes and identity

TLA tree/l4/flight-wire/FlightRepeatableReaders.tla#SharedDesignated
TLA tree/l4/flight-wire/FlightRepeatableReaders.tla#SingleReaderNoRetainedRead
TLA tree/l4/flight-wire/FlightRepeatableReaders.tla#CursorAgrees
TLA tree/l4/flight-wire/FlightRepeatableReaders.tla#CompletedAgrees

**Outcome law.** By the site law of B4, call `k` of any reader of an
`X` handle settles with item `k` of `gi` for `k ≤ n`, with the return
`ri` at `t`, and with done and the value `undefined` for `k > t`. A
reserved surplus cell parses its done JSON and reads no chunk
(LLP 0155 B5). The outcome depends only on `k`, not on the reader, the
schedule or the other readers.

Three identity relations are separate:

1. **Designated cells are shared.** For `k ≤ t`, every reader that
   makes call `k` gets the same chunk, cell `k - 1`, in every schedule.
   That chunk is initialized once, and every listener gets its one
   stored result (LLP 0130 B4). So all readers see the same decoded
   objects of item `k` and of the return. The alias relation across
   readers at designated ordinals does not depend on the schedule.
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
the latch. This happens when its cursor is below `LC`. So the
statement of LLP 0155 B5 that a call at or after the latch never gets
a reserved extra holds for a handle with one reader, where
`LC = max(t, mρ)` and every later surplus call has `k > LC`. It does
not hold for an `X` with two or more readers. This LLP does not use it
for `X`.

**The certified observation.** For each `X` handle the observation is
the root and the handle, and for each reader its calls and their
outcomes, with the alias partition of the named allocations. Surplus
outcomes hold no named allocation. The returned chunks and the
iterator-result wrappers are synthetic storage and iterator-result
wrappers, which LLP 0126 B1 says are not named allocations. LLP 0145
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
service of LLP 0156 B7, every row reaches the client in FIFO order. The
root model reads only installed handles. Each designated cell is filled
by its own row. Each reserved surplus cell is resolved by the close
loop of its own handle. A fast-path chunk is initialized when it is
made. Item and return initialization follows LLP 0126 B4 and
LLP 0110 under writer service. So under service of each reader's own
demand, subscription and observation, every call of the program
settles with the outcome of B5.

Complete receipt does not imply observation, and EOF grants nothing.
After complete receipt the close sweep at EOF finds the latched
controller and returns at once, and it does not discard the retained
cells (LLP 0130 B5). So a factory call, demand, subscription or
observation after EOF uses the retained array and the lemmas of B4.
Calls on one handle from a listener of another handle are the
cross-handle calls of LLP 0156 B6.

### B7: Completed agreement

Prose-only. Take an input of `MX` and two completed schedules with any
job order, flush cut, byte partition, interleaving of rows with
factory calls, `next()` calls and attachments, any reentrant demand of
B4 and EOF at any time after complete receipt. By B1 item 5 the
program makes the same calls in both schedules. By B5 each call has
the same outcome, and the designated identities are the same. For a
single-shot handle, LLP 0156 B6 gives the same result. For the
ordinary part, LLP 0156 B10 and LLP 0134 B8 give the same root,
results and alias partition. So the two schedules agree on the
certified observation of B5. They can differ in relation 3 of B5 and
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
keep `J1`–`J6` of LLP 0156 B12. The consequences of LLP 0156 B12 hold
for `MX`: the flag adds no ID, pending unit, row, wait or service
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

The main profile has an `X` with one item and readers with `3`, `3`
and `1` calls, and an `x` with one item and `3` calls. The alt profile
has an `X` with two items and readers with `1` and `4` calls, and an
`x` with no item and `2` calls. The zero profile has an `X` with no
item and readers with `0` and `2` calls, and an `x` with no item and
no call. The checked properties are `Storage` and `SiteLaw` of B4,
`SharedDesignated`, `SingleReaderNoRetainedRead`, `CursorAgrees` and
`CompletedAgrees` of B5, and `EventuallyCompletes` of B6. Three
witnesses in the main profile show that a call after the latch reads a
surplus cell that another reader reserved, that two readers can share
one surplus cell, and that two readers can get different sites for one
surplus ordinal.

Fault controls break one fact each: a reservation for every call
instead of a shared boundary, a fast path that advances the cursor,
the single-shot fast-path law applied to a lagging reader, a copy of a
designated cell for each reader, a post-latch append for the
single-shot reader, one cursor shared by the readers of `X`, a close
loop that copies the terminal into the extras and one that leaves an
extra pending.

The model omits IDs, debt, definitions, framing, flush cuts and
pressure (covered by LLP 0156 B3–B5 and its `FlightMultiHandle`
model), the ordinary part, the method call, initialization of models,
listeners, subscriptions, wakes and reentrant calls, factory calls as
steps (a reader with no calls yet is a new reader), EOF and the ledger
flag. A pass shows only that the finite profiles satisfy the rules. It
is not a Q60 bound, and its traces are not claimed concretely
reachable.

### B10: Open cases

Prose-only. Each case is outside `MX`. The second part names its first
missing premise. The list is not complete.

- **Ordinary Rejecting `X` beside other fields, and rejecting
  generators.** An order fact for E, in the error queue, against
  regular rows of other handles and of the ordinary part, and a bridge
  for the error path under the flag. Q64 stays the one counted FAIL
  for its exact input.
- **Blob leaves in `X` outcomes.** Covered by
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

### B11: Proof, family lemmas and premises

Prose-only.

- **Proved here.** The walk of an `X` field and its isolation (B2), the
  server facts with the iterable key (B3), the open, latch and closed
  lemmas and the site law for any number of readers (B4), the outcome
  law and the three identity relations with retained reads after `C`
  (B5), service (B6), completed agreement (B7), the extension of the
  ledger bridge (B8) and the corollary for one `X` as the only root
  field (B12).
- **Taken from family LLPs.** The plain iterable walk of LLP 0130 B2,
  the per-handle certificate of LLP 0126 B2–B4, the single-shot and
  mixed results of LLP 0156 B2–B7, B10 and B12, the surplus parse and
  wake order of LLP 0155 B5, the shared-cell identity of LLP 0130 B4,
  the retention of LLP 0130 B5, LLP 0100 framing, the LLP 0135 flush
  cut and the LLP 0134 B8 inductions.
- **Assumed.** The premises of LLP 0156 B11 and B12, the array bounds
  of B4, a call program that is fixed by the author (B1 item 5), and
  service of each reader's demand, subscription and observation. They
  restrict the proof, not Q62's legal schedules.

### B12: Corollary for one `X` as the only root field

Prose-only. Let `MX1` be `MX` with B1 item 2 replaced by this: the root
`R` has exactly one own field, and it holds an `X` field of B1 item 1.
`R` has no other iterator field and no ordinary part. Items 1 and 3–6
of B1 are unchanged. So the field has any finite number `r ≥ 0` of
readers with fixed call counts, and its outcomes have no Blob leaf.

**Claim.** B2–B8 hold for `MX1`, in the ledger-off profile of
LLP 0134 and in the pinned build with the flag on and no authored
ledger use. The certified observation is that of B5.

*Check that no step uses B1 item 2.* No step of B2–B8 cites B1
item 2. Each step that mentions other fields becomes vacuous or keeps
its argument with `k = 1`:

1. **B2.** The walk of the one field is the walk of B2. The keys of
   the dedupe map are `R`, `I1` and the objects of the return tree of
   the handle. Each lookup of the handle misses or hits its own outline
   root. No argument uses a second key set.
2. **B3.** `MX1` is in the mixed input `M` of LLP 0156 B10 with `k = 1`
   and an empty ordinary part, with `I1` in place of the generator.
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
   not run. `J1`–`J6` and the consequences hold.

So `MX1` is covered in both profiles. With `r = 2` and ledgers off,
`MX1` is inside the class of LLP 0130 B1. The corollary widens it to
any finite `r` and to the pinned flag-on build. It does not cover
Blob leaves (LLP 0130 B1 admits them, B1 item 1 here does not),
Ordinary Rejecting `X` or the Q64 input, which stay as LLP 0130 and
LLP 0134 B7 state them. The `FlightRepeatableReaders` profiles all
have a second handle, so no model run checks `MX1`.

## Boundary contract

The covered classes are `MX` of B1 and `MX1` of B12, each in the
pinned build with the ledger flag on and no authored ledger use, and in
the ledger-off profile of LLP 0134. Its certified observation is that of B5. Every other input
is open, as in LLP 0134 B7. B10 names the first missing premise of the
known open cases. The list is not complete.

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

The buffer of an `X` handle has the length of the largest cursor or
write index while it is open, and a fixed length of at least `t` after
`C`. Call `k` of any reader gets cell `k - 1` or, past that fixed
length, a fast-path chunk of its own. Each call settles with the
outcome at its ordinal. Readers share the designated cells.

## Model

`FlightRepeatableReaders` (B9). The omissions are listed in B9.

## Rulings

Q1–Q65 and R-088 are unchanged. Q64 and Q65 keep their counted FAILs
and allowances. Q62 remains open with no qualified pass. No Q66: B5
applies the existing statement of LLP 0126 B1 on wrappers and states
the exact dependency. The [decision index](../docs/decisions.md) names
the next question and the counted failures.

## Verification and completion

Keep three results apart.

1. **Checked abstract rules.** Run
   `sh scripts/check-flight-repeatable-readers.sh <new report dir>`
   for the main, alt and zero profiles and the three witnesses.
   `pnpm check` runs the fault controls in
   `tree/l4/flight-wire/repeatable-readers.mutants.mjs`. A pass shows
   only that the finite profiles satisfy the rules.
2. **Source correspondence.** B2–B8 and B12 with the cited source lines and
   family LLPs. No model run checks it. Run `pnpm check:llp-refs` and
   `pnpm check:pairing` on the exact committed archive.
3. **Gate grading.** Unchanged. This LLP adds no gate row and no pass.
