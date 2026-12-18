# Client law for Ordinary Rejecting X

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

[LLP 0136](0136-flight-rejecting-x-flush.explainer.md) states three
client rules of the abstract `FlightRejectingXFlush` model:
`Storage`, `ObservationLaw` and `OwedMatchesClient`. Its checks use
fixed small profiles. B3–B5 give a prose induction over the model
steps for finite sizes. B6 maps the
abstract client to the pinned client indexing at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`.

At the recorded bounds, the general argument is prose evidence. Model-checking
evidence covers only the recorded profiles. A broader checked claim
needs a cutoff, and finite acceptance without one needs an explicit
checked-bound ruling for that bound.

The safety explanation describes the proposed observation law across abstract flush cuts. B5 separates the value of a serviced site from the obligation to service it. It does
not show that a given cut or owed count is reachable by a concrete
producer run (B2). It is not a cutoff argument reduction (B7). It adds no gate
result and no ruling.

## Behaviour

### B1: Fix the domain

Prose-only. The abstract domain is every behaviour of `Spec` in
`FlightRejectingXFlush` with `Fault = "none"`, for every natural `N`,
`DA` and `DB` and both values of `Accepting`. Every interleaving of
producer, flush, receipt and call steps is in the domain. A flush can
stop on any regular entry when `Accepting` is false.

The pinned domain is the LLP 0136 B1 family: Ordinary Rejecting X with
`n` scalar yields and one application throw, production main response,
ledgers off. The client is the controller of `startAsyncIterable`
(`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
Readers call `next()` with no argument. Input dispatch is FIFO and
does not reenter a listener (LLP 0130 B9). The row routing of LLP 0136
B4 applies.

Notation: `W` is the accepted word (`wire`) and `V` is its dispatched
prefix of length `rx`. `Reg(s)` keeps the regular rows of `s`.
`Items(s)` counts its items. When `W` holds E, `B` is the part of `W`
before E. `Full` is X, the root and `y1..yN`.

### B2: Separate the claims

Prose-only. The parts of the result have different status:

| Part | Status | Basis |
|---|---|---|
| Producer frame, `OwedMatchesClient` (B3) | Prose induction for finite sizes | Induction over the abstract steps |
| Receipt frame, `Storage`, `ObservationLaw` (B4) | Prose induction for finite sizes | Induction over the abstract steps |
| Settled cells and the value at each site (B5) | Prose induction for finite sizes | Induction, then B4 |
| Pinned client indexing (B6) | Proposed source correspondence for B1 | Source, with the LLP 0130 B9 reentrancy premise |
| Service of each bound site | Not proved here | LLP 0130 B6 service premise. LLP 0140 describes that each issued site settles under fairness premises. LLP 0141 B10 describes that each registration on it with a matching function is then notified once, in its normal service domain and under host premises |
| Concrete reachability of a cut or owed count | Not proved here | Only LLP 0138 shows one run with an owed item |

**Abstract cut admissibility.** The model admits a stop on any regular
entry, including X and the root. LLP 0137 B4 excludes those two stops
in a concrete flush. The prose argument ranges over the admissible abstract cuts,
including each concrete cut that LLP 0135 B2 gives. It does not use
LLP 0137.

**Concrete producer reachability.** The source explanation says what the client
does for each accepted word. It does not say which words a concrete
writable and producer schedule reach. Short authors owe no item
(LLP 0136 B5). One author with `n = 2` reaches one owed item
(LLP 0138). Other owed counts stay open.

### B3: Producer frame and the owed count

TLA tree/l4/flight-wire/FlightRejectingXInduction.tla#ProducerFrame

`ProducerFrame` is the conjunction of these clauses:

1. `prod` is in `0..N+1`.
2. `Reg(W) · reg` is the first `2 + min(prod, N)` rows of `Full`.
3. Each item at position `i` of `W` is `Y(Items(W[1..i]))`.
4. `W` holds at most one E.
5. `err` is `<<E>>` exactly when `prod = N + 1` and `W` holds no E.
   Otherwise it is empty.
6. If `W` holds E, then `prod = N + 1`, `owed = N − Items(B)`, and X
   is in `B`.
7. If `W` holds no E, then `owed = −1`.

Induct over the steps.

- **Init.** `W` is empty, `reg` is X and the root, `prod = 0`, `err`
  is empty and `owed = −1`. Each clause holds.
- **Produce.** The guard is `prod ≤ N`, so `Produce` is disabled at
  `prod = N + 1` and clause 1 holds after the step. The step increments
  `prod` and does not change `W`, `owed` or the client. Since
  `prod ≤ N`, clause 6 gives no E in `W`. So clauses 3, 4 and 7 hold,
  and clause 6 holds vacuously. The step has two clauses:
  - *`prod < N`.* It appends `Y(prod + 1)` to `reg` and keeps `err`.
    This is row `3 + prod` of `Full`, so clause 2 holds. Clause 5 gave
    `err` empty, and `prod + 1 ≤ N`, so clause 5 holds with `err`
    empty.
  - *`prod = N`.* It sets `err` to `<<E>>` and keeps `reg`. Clause 5
    holds with `prod = N + 1` and no E in `W`. `min(prod, N)` stays
    `N`, so clause 2 holds.
- **Flush with cut `k`.** Write `reg = sub · kept`. The step appends
  `sub · err` to `W` and sets `reg` to `kept`. Then
  `Reg(W') · kept = Reg(W) · sub · kept = Reg(W) · reg`, so clause 2
  holds. `Reg(W')` is a prefix of `Full`, whose items are in ordinal
  order, so clause 3 holds. Clause 5 holds after the step, because
  `err` becomes empty and any E is now in `W'`.
  If `err` is empty, the E position and `B` do not change, so clauses
  4, 6 and 7 hold. If `err` is `<<E>>`, clause 5 gives `prod = N + 1`
  and no E in `W`, so `W'` has one E. Clause 2 gives
  `Reg(W) · reg = Full`. So `B' = W · sub` and
  `Items(B') = Items(Reg(W) · sub) = N − Items(kept)`. The step sets
  `owed` to `Items(kept)`, so `owed = N − Items(B')`. X is the first
  row of `Full`. If X is not in `W`, then `Reg(W)` is empty, `reg`
  starts with X and `sub` holds `reg[1]` for every cut. So X is in
  `B'`.
- **Receipt and call steps** do not change producer variables.

These cases explain the proposed every-size extension of
`ProducerFrame`. The configured checks are the two fixed profiles in
[R-108](0090-flight.explainer.md#r-108).

**`OwedMatchesClient`.** If `wAtE ≥ 0`, then `closed` holds by B4
clause 5. The proposed correspondence uses B4 clause 5 to locate E in `V` and hence in `W`. Clause 6 gives
`owed = N − Items(B)`. B4 gives `wAtE = Items(B)`. Since
`Items(B) ≤ N`, `owed ≥ 0` and `wAtE = N − owed`.

### B4: Receipt frame, shared buffer and read indices

TLA tree/l4/flight-wire/FlightRejectingXInduction.tla#ReceiptFrame
TLA tree/l4/flight-wire/FlightRejectingXInduction.tla#ClientFrame
TLA tree/l4/flight-wire/FlightRejectingXInduction.tla#Lifted

`ReceiptFrame` states that the client is a function of `V`:

1. `rx` is in `0..Len(W)`.
2. `itemsIn = Items(V)`.
3. `closed` holds exactly when `V` holds E.
4. `rootSeen` holds exactly when `V` holds the root.
5. If `closed`, `wAtE = Items(B)`. If not, `wAtE = F = −1`.

`ClientFrame` states the shape of the shared buffer:

1. `wi` and each cursor `cur[r]` are in `0..Len(buf)`. Each bound
   cell index is in `0..Len(buf)`. `calls[r] ≤ D(r)`.
2. Open: `Len(buf) = max(wi, cur[A], cur[B])` and `cur[r] = calls[r]`
   for each reader.
3. Closed: `wAtE < F ≤ Len(buf)` and `itemsIn ≥ wAtE`.

The proposed induction would establish `ReceiptFrame`, `ClientFrame`, `Storage` and `ObservationLaw` together, using `ProducerFrame` and the empty `Init` state.

- **Produce and flush.** They append to `W` only at its end and do
  not change client variables. So `V`, the E position and `B` are
  unchanged.
- **Receipt of X or the root.** Only `inst` or `rootSeen` changes.
- **Receipt of an item.** By B3 clause 3 the row is `Y(j)` with
  `j = itemsIn + 1`.
  - *Open.* `Storage` gives `wi = itemsIn`, items in cells `1..wi` and
    pending cells after them. If `wi = Len(buf)`, the step appends
    `Y(j)`. Otherwise it fills the pending cell `wi + 1`. Then
    `wi' = j = itemsIn'`. The new length is `max(wi + 1, cur[A], cur[B])`.
  - *Closed.* `Storage` gives `Len(buf) = wi = F + itemsIn − wAtE`, so
    the step appends at `wi + 1`. Since `itemsIn ≥ wAtE`, `wi + 1 > F`,
    and the cell law gives `Y(wAtE + wi + 1 − F) = Y(itemsIn + 1)`.
    This is the late item. The new length is `wi'`.
- **Receipt of E.** B3 clause 4 gives one E, so the client is open
  before the step. Let `w = wi = itemsIn` and `dr = calls[r] = cur[r]`.
  If `wi = Len(buf)`, the step appends one pending cell, the boundary
  cell `w + 1`. It then rejects every cell after `w` with the one
  reason and sets `wi` and `F` to the new length. Since `V'` ends with
  E, `wAtE = w = Items(B)`. By open clause 2,
  `Len(buf) = max(w, dA, dB)`. If `w = Len(buf)`, then `F = w + 1` and
  both `dr ≤ w`. Otherwise `F = Len(buf) = max(dA, dB) ≥ w + 1`. So the
  frontier is `F = max(w + 1, dA, dB)`. Cells `1..w` keep their items. Cells
  `w + 1..F` are the reason, including pending cells that surplus
  calls reserved before E. This is closed `Storage` with no late item.
- **Call, `cur[r] < Len(buf)`.** The call binds cell `cur[r] + 1` and
  advances its cursor. The buffer does not change.
- **Call, `cur[r] = Len(buf)`, closed.** The call records a done site
  with binding 0. Its cursor and the buffer do not change.
- **Call, `cur[r] = Len(buf)`, open.** The call appends a pending cell
  after `wi`, binds it and advances its cursor to the new length.

In each call case only reader `r` changes its own cursor and
bindings. The other cursor reads nothing from it. The shared buffer
links the readers only through `Len(buf)`. So the bound sites of each
reader are `1, 2, ..., cur[r]` in order, with done sites between them.
A done site can come before a late item cell. A later call of the
same reader then binds that cell.

This source explanation is for the two readers A and B of the model. Open
`ClientFrame` clause 2 names both cursors. No case uses the number of
readers, but this LLP states no theorem and runs no check for another
number.

The cases explain the candidate preservation of `Storage` and `ObservationLaw` beyond the R-108 profiles. The proposed post-E cell law would assign `yi` for `i ≤ w`, the reason for `w < i ≤ F`, and `y(w + i − F)` for `F < i ≤ F + itemsIn − w`.

### B5: Settled cells and the value at each site

TLA tree/l4/flight-wire/FlightRejectingXInduction.tla#Settled

A step never shortens the buffer and never changes a settled cell. An
item receipt writes only a pending cell or a new cell. E writes the
reason only into cells after `wi`, which are pending by open `Storage`,
and can append one pending cell. A call can append one pending cell.
Each cell value is pending, the reason or an item. Bindings are only
appended. This is `Settled`.

`Settled` is an action property. For every step it checks that:

1. The buffer does not get shorter.
2. Each cell that existed before the step and is not pending keeps its
   value.
3. Each cell that existed before the step is pending, the reason or an
   item after the step.
4. The binding list of each reader does not get shorter, and its
   existing entries do not change.

It does not check the value of a cell that the step appends. `Storage`
gives that value. It does not check that a pending cell ever settles.
[LLP 0140](0140-flight-rejecting-x-receipt.explainer.md) describes that
under fairness premises.

The site cases explain why the proposed law treats `Obs(r, i)` as fixed after settlement. With B4 it is:

- Done for a done site.
- `yk` for a bound cell `k ≤ w`.
- The reason for `w < k ≤ F`.
- The late item `y(w + k − F)` for `k > F`.

**Complete receipt.** Suppose `prod = N + 1`, `reg` and `err` are
empty and `rx = Len(W)`. B3 clause 5 gives E in `W`, so the client is
closed, `itemsIn = N` and `Len(buf) = F + owed`. No cell is pending.
The proposed complete-receipt correspondence would assign a settled result from the list above to each bound or done site, including calls after the first rejection
of a reader, calls past the frontier and a late read after a done
site. Nothing is dropped from the post-rejection service observation.

The proposed observation law also concerns incomplete dispatched prefixes. A final empty item with `owed ≥ 1` can have no concrete
dispatch (LLP 0136 B5). In that case the candidate comparison uses the prefix that is dispatched.

**Service.** The source explanation fixes what a serviced site observes. It does
not prove that each site is serviced. For the pinned client, a model
row cell must still be initialized and a listener must still run.
That is the LLP 0130 B6 service premise, which this LLP keeps.
LLP 0140 describes that complete receipt happens under producer, flush
and dispatch fairness, and that every issued site then settles. It
keeps the same premise for the listener.
[LLP 0141](0141-flight-observation-service.explainer.md) B10 replaces
that premise by its normal service domain (returning callbacks, a
finite program and admitted states), successful initialization of
model items and, for native promise assimilation, host job service.

The cases explain the proposed correspondence to LLP 0130 B9 for
`owed = 0` and to LLP 0136 B5 for `owed ≥ 1`. The every-size
correspondence and comparison of two runs remain open.

### B6: The pinned client indexing

Prose-only. Map the pinned controller to the abstract client. Indices
in the source start at 0 and abstract cells start at 1.

| Abstract | Pinned |
|---|---|
| `Len(buf)` | `buffer.length` |
| `wi` | `nextWriteIndex` |
| `closed` | `closed` |
| `cur[r]` | `nextReadIndex` of the iterator of reader `r` |
| Cell `i` | `buffer[i − 1]` |
| Pending, `Y(j)`, reason | Pending chunk, chunk with `{done: false, value: yj}`, errored chunk with the one reason |
| Binding 0 | A new done/undefined promise that is not in `buffer` |

Each source method is one abstract step:

- `enqueueValue` and `enqueueModel`
  (`Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`).
  If `nextWriteIndex` equals `buffer.length`, they create the cell at
  that index. Otherwise they resolve the cell at `nextWriteIndex`.
  Then they increment `nextWriteIndex`. They do not test `closed`.
  This is `Enqueue`.
- `error`
  (`Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`).
  It returns if `closed`. Otherwise it sets `closed`, pushes a pending
  chunk if `nextWriteIndex` equals `buffer.length`, and rejects
  `buffer[nextWriteIndex++]` until the index equals the length. This
  is `ErrorLatch`.
- The `next` closure
  (`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
  If `nextReadIndex` equals `buffer.length`, it returns a new done
  promise when closed. Otherwise it pushes a pending chunk. Then it
  returns `buffer[nextReadIndex++]`. This is `Call`. The test
  `cur[r] < Len(buf)` is the negation of the source equality, because
  `cur[r] ≤ Len(buf)` (B4).

A model item is a resolved chunk that initializes to its scalar on
read. A text item is initialized at once (LLP 0136 B4, LLP 0130 B9).

**Reentrancy.** A listener can run inside `enqueueValue` or
`enqueueModel` before the write index increments, and inside the
`error` loop after each increment. By the LLP 0130 B9 premise, a
listener can only call `next()`. That call reads only `nextReadIndex`,
`buffer.length` and `closed`, and never the write index. Inside an
enqueue, the cell is already settled and the length already includes
it. So the call is an abstract `Call` after the abstract `Enqueue`.
Inside `error`, `closed` is already set and the length is already
`F`. So the call is an abstract `Call` after `ErrorLatch`. It can
select a cell that the loop has not reached. That cell is pending in
the source and the reason in the model until the loop rejects it with
the same reason. The candidate mapping compares states outside controller methods.

These cases describe how B3–B5 could transfer to the pinned controller on accepted B1 words. The general source correspondence remains open. The word itself comes from LLP 0136 B3 and depends on
the concrete run (B2).

### B7: Limits

Prose-only. B3–B5 argue by induction for finite `N`, `DA` and `DB` in prose. It is not a cutoff argument reduction: it maps no violating legal
completing pair to a checked bound, and it claims no convergence
verdict. The TLC profiles are regressions only.

It does not extend surplus-read failure or late-pipe failure. It does not cover development debug
rows, ledgers, non-scalar yields, the single-shot handle, abort, halt,
close, tee or writables that fail the LLP 0135 host premises
(LLP 0136 B7). It does not prove service, concrete reachability of a
cut, or any all-order coverage obligation.

<a id="b8"></a>
### B8: Track how the reserved suffix moves the next stored item

TLA tree/l4/flight-wire/TraceRejectionCuts.tla#ReservedSuffix

Use the [LLP 0130 B18](0130-flight-repeatable-iterator.explainer.md#b18)
program. For late pressured null, E follows the euro item. With
four A calls outstanding or already answered at E, positions two
through four reject. The following null appears at position five.
If A starts after EOF, position two rejects and three gives null.
Compare each ordinal and the subsequent call. The analogous late
empty item needs an actual successor byte as in LLP 0140 B8.
Other reservation counts and arbitrary pipe times remain open.

## Sources

- OBSERVED B8, `Source packages/react-client/src/ReactFlightClient.js:4183@bd1b10d8245d`.

- `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`
  creates the buffer, latch and write index.
- `Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`
  gives the enqueue methods.
- `Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`
  gives the error method.
- `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`
  gives the read.
- LLP 0130 B9 gives the reentrancy premise and the item initialization.
- LLP 0135 B2 and LLP 0136 B2–B4 give the accepted word and the row
  routing.

## Invariants

Prose-only. The candidate invariants explained in B3–B5 are: the regular rows
of the word and the queue form a prefix of the authored rows, E is
accepted at most once and after X, and `owed` counts the items after
E. The client state is a function of the dispatched prefix. The write
index, cell law and cursors follow B4. Settled cells and bindings
never change.

## Model

`FlightRejectingXInduction` extends `FlightRejectingXFlush` with
`Fault = "none"`. It states the strengthened invariant of B3–B5 as
`ProducerFrame`, `ReceiptFrame`, `ClientFrame` and the action property
`Settled`. `Lifted` is the conjunction of `OwedMatchesClient`,
`Storage` and `ObservationLaw`. Its main profile has four items, five
calls on A, four on B and a free host result. Its alt profile has three
items, one and five calls and an accepting writable. Either profile
can call after root dispatch and before item dispatch, reserving
pending cells. Both reach the E latch with issued and unissued sites.
Only main can dispatch items after E. Alt exercises the closed
frontier and surplus reads with zero owed.

The profiles check the strengthening only on reachable states of two
sizes. B3–B5 give the general induction in prose. Each new
property has a mutant of the base model: a
dropped residue, an uncounted item, a read past the buffer end, a
closed test on enqueue and a rejection that overwrites an item.

## Rulings

[R-108](0090-flight.explainer.md#r-108) records the exact checked profiles.
The every-size extension remains open.

the surplus-read and late-pipe failures each remain one exact counted FAIL. All-order coverage remains open with no
qualified pass. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the
applicable decisions.

## Verification and completion

At bd1b10d8245d, `pnpm flight rejection-cuts` checks 30 schedules against the stock client and the probed client. Converting an early rejection to done or losing either late empty position violates `ReservedSuffix`. These are R-129 observations.

1. **Open extension.** B3–B5 explain the proposed preservation cases. B6 describes the proposed source
   correspondence with the cited lines.
2. **Regressions.**

   ```sh
   pnpm flight rejecting-x-induction -- <new report dir>
   ```

   In the archive at `7af62e67`, invoke the shell launcher directly with
   `pnpm exec sh scripts/check-flight-rejecting-x-induction.sh <new report dir>`.

   The script runs both profiles. `pnpm check` runs them with the
   mutants. Run `pnpm check llp-refs` and `pnpm check pairing` in
   this checkout.
3. **Gate grading.** Unchanged.
