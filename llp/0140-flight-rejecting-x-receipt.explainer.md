# Complete receipt for Ordinary Rejecting X

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

[LLP 0139](0139-flight-rejecting-x-induction.explainer.md) gives a
prose induction for the client law of the abstract
`FlightRejectingXFlush` model at finite sizes. It is safety only. It does not show that the producer,
the flush and the client ever finish, or that a pending cell ever
settles.

B3–B5 argue for complete receipt at finite sizes in the same abstract
model. The premises are weak fairness of the producer,
flush and dispatch steps. Reader calls are demand and have no
fairness. The prose argument uses a decreasing work measure. The proposed composition with LLP 0139 targets a settled, stable outcome at each issued call site.

At the recorded bounds, the general argument is prose evidence. Model-checking
evidence covers only the recorded profiles. A broader checked claim
needs a cutoff, and finite acceptance without one needs an explicit
checked-bound ruling for that bound.

The result is abstract. It maps each fairness premise to a concrete
service premise (B6). It names one concrete framing exception, a final empty item after E, and describes the proposed service correspondence without that dispatch (B4, B5). It does not show that a given cut or owed count is
reachable by a concrete run. Listener observation needs the separate correspondence proposed in [LLP 0141](0141-flight-observation-service.explainer.md). It is not a cutoff argument reduction. It adds no gate
result and no ruling.

## Behaviour

### B1: Fix the domain

Prose-only. The abstract domain is every behaviour of `FairSpec` in
`FlightRejectingXReceipt` with `Fault = "none"`, for every natural
`N`, `DA` and `DB` and both values of `Accepting`. `FairSpec` is the
`Spec` of `FlightRejectingXFlush` with these premises:

- `WF_vars(Produce)`
- `WF_vars(Flush)`
- `WF_vars(Dispatch)`

`Call(r)` has no fairness. A reader can make any number of calls up to
its bound, at any time after root dispatch, or none.

`ExceptionSpec` replaces the dispatch premise by
`WF_vars(DispatchServed)`. `DispatchServed` is a dispatch step that is
not the dispatch of a final owed item. A **final owed item** is the
last row of a complete word when an item is owed at E. `FinalOwed`
holds when the producer and both queues are done, `owed ≥ 1` and that
row is the only one not dispatched.

The model and its notation are those of LLP 0136 and LLP 0139. The
model module is unchanged.

### B2: Separate the claims

Prose-only. The parts of the result have different status:

| Part | Status | Basis |
|---|---|---|
| Work measure (B3) | Prose argument for finite sizes | Case analysis over the steps |
| Complete receipt under `FairSpec` (B4) | Prose argument for finite sizes | B3 and weak fairness |
| Receipt up to a final owed item under `ExceptionSpec` (B4) | Prose argument for finite sizes | B3 and weak fairness |
| Settled call sites (B5) | Prose argument for finite sizes | B4 and LLP 0139 B3–B5 |
| Each fairness premise for the pinned run (B6) | A premise, with the concrete basis named | Source, host premises and LLP 0135, LLP 0100 |
| Dispatch of a final empty owed item | Open | LLP 0136 B5 |
| A listener observes a settled cell | Not proved here | [LLP 0141](0141-flight-observation-service.explainer.md) B10 describes it under its callback and host premises |
| Concrete reachability of a cut or owed count | Not proved here | Only LLP 0138 shows one run with an owed item |

### B3: The work measure

TLA tree/l4/flight-wire/FlightRejectingXReceipt.tla#Measure

Let

- `Work = 3·(N + 1 − prod) + 2·(Len(reg) + Len(err)) + (Len(wire) − rx)`
- `Demand = (DA − calls[A]) + (DB − calls[B])`

Both are natural numbers in every reachable state. LLP 0139 B3 clause 1
gives `prod ≤ N + 1`. LLP 0139 B4 gives `rx ≤ Len(wire)` and
`calls[r] ≤ D(r)`.

Each step of `Next` is one of four kinds:

- **Produce.** `prod` grows by 1. If `prod < N`, `reg` grows by one
  item. If `prod = N`, `err` was empty (LLP 0139 B3 clause 5) and
  becomes `<<E>>`. `Work` changes by `−3 + 2 = −1`. `Demand` does not
  change.
- **Flush.** Let `c` be the length of the cut `sub · err`. If `reg` is
  not empty, `sub` holds at least `reg[1]`, because every stop `k ≥ 1`
  keeps entries `1..k` and stop 0 keeps all of `reg`. If `reg` is
  empty, the guard gives a nonempty `err`. So `c ≥ 1`. The queues lose
  `c` entries and `wire` gains `c` rows. `Work` changes by
  `−2c + c = −c`. `Demand` does not change.
- **Dispatch.** `rx` grows by 1. `Work` changes by `−1`. `Demand`
  does not change.
- **Call.** `calls[r]` grows by 1. `Demand` changes by `−1`. No
  variable in `Work` changes.

So every step lowers `Work + Demand` by at least 1. At Init the sum is
`3N + 7 + DA + DB`. The proposed progress bound counts at most that many nonstuttering steps if the decrease is preserved throughout the run. This is the permanent-progress
argument: no step can undo service.

### B4: Complete receipt

TLA tree/l4/flight-wire/FlightRejectingXReceipt.tla#CompleteReceipt
TLA tree/l4/flight-wire/FlightRejectingXReceipt.tla#ReceiptToFinal

Let `Complete` be `prod = N + 1`, `reg` and `err` empty and
`rx = Len(wire)`.

**Under `FairSpec`.** By B3 a behaviour takes a last step that is not
stuttering and then stays in one state `s`. Each fair action changes
the state when it is enabled:

- `Produce` is enabled exactly when `prod ≤ N`, and changes `prod`.
- `Flush` is enabled exactly when `reg` or `err` is not empty, and
  changes `wire`, because `c ≥ 1`.
- `Dispatch` is enabled exactly when `rx < Len(wire)`, and changes
  `rx`.

If one of them were enabled in `s`, it would stay enabled forever and
never be taken. Weak fairness excludes that. This explains why the proposed progress argument targets `Complete` in a state with no service action enabled. Once `Complete` holds, only `Call`
steps are enabled, and they do not change `prod`, `reg`, `err`, `wire`
or `rx`. Preserving that condition gives the stability part of the proposed `CompleteReceipt` extension.

**Under `ExceptionSpec`.** The same argument gives a final state `s`
in which `Produce` and `Flush` are not enabled and `DispatchServed` is
not enabled. So `prod = N + 1`, the queues are empty, and either
`rx = Len(wire)` or `FinalOwed` holds. A later step is a call or the
final dispatch, and either keeps this condition. That condition is the target of the proposed `ReceiptToFinal` extension. The `FairSpec` argument would use the implication from `Complete`.

`CompleteReceipt` does not hold under `ExceptionSpec` when an item can
be owed. The script checks that it fails there and holds with an
accepting writable, which owes no item.

### B5: Settled call sites

TLA tree/l4/flight-wire/FlightRejectingXReceipt.tla#CompleteSettles
TLA tree/l4/flight-wire/FlightRejectingXReceipt.tla#IssuedSettle

A cell is **settled** when it is not pending: it holds an item or the
reason. A call site is settled when it is a done site or its bound
cell is settled.

**At complete receipt.** LLP 0139 B5 gives: the client is closed,
`itemsIn = N`, `Len(buf) = F + owed` and no cell is pending. LLP 0139
B3 gives `wAtE = N − owed`. This is `CompleteSettles`.

**Without the final owed item.** Suppose `FinalOwed`. By LLP 0139 B3
clause 7, `owed ≥ 1` means `W` holds E. If E were the last row of `W`,
every item would be in `B` and clause 6 would give `owed = 0`. So the
last row of `W` is an item after E, and E is in the dispatched prefix.
By LLP 0139 B4 the client is closed. Closed `Storage` gives every cell
its `Predict` value, which is never pending. So no cell is pending.

**Every issued site.** Take a state in which site `i` of reader `r`
exists. The proposed extension uses the B4 progress argument to compare with a later state `u` satisfying `Complete` or `FinalOwed`, with the client closed and no cell pending. Sites are only appended and their bindings never change
(LLP 0139 `Settled`). A bound index is at most `Len(buf)` (LLP 0139
B4). So site `i` is settled in `u`. After `u`, `closed` stays true. A
closed call appends no cell, and an item receipt appends an item.
`Settled` keeps each settled cell. This is the stability case for the proposed `IssuedSettle` extension, including calls after a reader’s first rejection, calls past the frontier and a late read after a done site.

So the composition is: LLP 0139 fixes the value of a site once it is
settled. This LLP explains the proposed completion argument. Beyond
the checked profiles, settlement at every issued site remains open.
With the final owed item undispatched, one late item cell is not
appended. A later call of a reader that has read every other cell
then gets done/undefined, not that item.

### B6: Demand, service and observation

Prose-only. The model has three kinds of step that the source explanation treats
differently.

| Kind | Model | Role in the source explanation | Pinned counterpart |
|---|---|---|---|
| Demand | `Call(r)` | No fairness. The proposed domain includes arbitrary finite call programs, including none | The reader's `next()` calls, which post-rejection service counts |
| Producer service | `Produce` | Weak fairness | Each yield reaction and the rejection run as promise jobs (LLP 0136 B6). This needs the authored generator to settle each `next` promise, a premise of LLP 0130 B6 |
| Flush service | `Flush` | Weak fairness | A flush has three routes. (1) With a destination attached, `enqueueFlush` defers the flush to an immediate (`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`, `Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`), or pinged work flushes when it ends (`Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`). (2) With no destination yet, `enqueueFlush` schedules nothing. `pipe()` attaches the destination and flushes at once (`Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:210@f732f2ad70f3`, `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`). (3) A stop detaches the destination and keeps the rows. `drain` attaches it again and flushes (`Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:79@f732f2ad70f3`). So the premise needs a `pipe()` call, late or prompt (late-pipe failure), the host to run each scheduled immediate, and the `drain` of host premise 2 of LLP 0135. Server end, receipt and EOF give none of these. LLP 0135 B6 shows that every queued row is then accepted |
| Dispatch service | `Dispatch` | Weak fairness, or `DispatchServed` | Host premise 4 of LLP 0135 delivers the accepted bytes in order. LLP 0100 B1 dispatches each complete row. The exception is below |
| Observation service | Not modelled | Not used | A registration on a settled cell with a matching function is notified once. LLP 0141 B10 describes this for every issued site, in its normal service domain, with successful initialization of model items and, for native promise assimilation, host job service |

**Concrete framing exception.** LLP 0100 B1 dispatches a zero-length
row whose comma ends a slice on the next nonempty input. Every row of
the word starts with a nonempty header, also when its payload is
empty. So every row except the final row of the word has a later
nonempty input: the next row. This holds for each of several trailing
empty owed items. Only the final row can have no successor, and it
lacks dispatch only when it is a zero-length row. With an owed item
the final row is the row of `yn`, so this happens exactly when `yn`
is the empty string. LLP 0100 B1 gives no EOF dispatch theorem for
that row (LLP 0136 B5). So the pinned run supports `DispatchServed`
but not `Dispatch` for that one row. The proposed transfer from B4 and B5 targets receipt of the rest of the word and settlement of issued sites. `Complete` and the late item cell of `yn` stay open for that
case. With no owed item, E is the last row and every empty item has E
as a later nonempty successor (LLP 0136 B5), so the exception does not
arise.

**Host reachability.** The prose argument applies to concrete runs whose steps refine the
model and whose host meets the premises above. It does not say which runs exist.
The model admits a stop on X or on the root, which LLP 0137 B4
excludes, so its behaviours over-approximate the concrete ones. A host
that stops writing and never emits `drain` fails host premise 2. That
run is outside the domain, not a counterexample. Concrete reachability
of an owed count is shown only for the LLP 0138 author.

### B7: Limits

Prose-only. B3–B5 give a prose argument for receipt and settlement for finite
`N`, `DA` and `DB` with the two readers of the model. It is not a cutoff argument
reduction: it maps no violating legal completing pair to a checked
bound and claims no convergence verdict. The TLC profiles are
regressions only.

It does not extend surplus-read failure or late-pipe failure. It does not prove observation service;
LLP 0141 B10 explains the proposed observation-service transfer under its own premises. It does not prove
dispatch of a final empty owed item, concrete reachability of a cut or
an owed count, or any all-order coverage obligation. It keeps the scope limits of
LLP 0136 B7: no development debug rows, ledgers, non-scalar yields,
single-shot handle, abort, halt, close, tee or writables that fail the
LLP 0135 host premises.

<a id="b8"></a>
### B8: Separate an undispatched final empty item from a dispatched one

TLA tree/l4/flight-wire/TraceRejectionCuts.tla#EmptyResidue

For [LLP 0136 B8](0136-flight-rejecting-x-flush.explainer.md#b8)
record the actual row IDs, tags, payload lengths and saved final
parser state with the LLP 0175 probe. Check all answers on a stock
client too. In the late pressured empty case the final `1:T0,` has
no successor. EOF leaves state 4 with ID 1, tag 84 and length 0.
No empty item event fires. Calling past the rejected suffix yields
done.

Add one pending tail Promise to a fresh root and wait for the same
empty header to be written before fulfilling the tail with 42.
The real successor `2:42` triggers the empty row before its own
model. The final parser is idle. Empty text now appears at position
five for early reservations or three for late demand. This is a
second author with different root bytes. It supplies a reachable
successor, without establishing a general receipt theorem.

## Sources

- OBSERVED B8, `Source packages/react-client/src/ReactFlightClient.js:3763@bd1b10d8245d`.
- OBSERVED B8, `Source packages/react-client/src/ReactFlightClient.js:4096@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`
  defer the flush.
- `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`
  flushes after pinged work.
- `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:210@f732f2ad70f3`
  and `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:79@f732f2ad70f3`
  call `startFlowing` on `pipe()` and on `drain`.
- `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`
  attaches the destination and flushes.
- LLP 0135 gives the host premises and the resumption lemma B6.
- LLP 0100 B1 gives row dispatch. LLP 0136 B5 gives the final empty
  item exception.
- LLP 0139 gives the client law and `Settled`.

## Invariants

Prose-only. The proposed progress and receipt obligations are a decrease in work plus demand, complete item receipt and closure with no pending cell, and settlement with stable outcomes for issued sites under the stated fairness premises.

## Model

`FlightRejectingXReceipt` extends `FlightRejectingXFlush` with
`Fault = "none"`. It adds `FairSpec`, `ExceptionSpec`, the measure,
the two receipt properties, the invariant `CompleteSettles` and the
liveness property `IssuedSettle`.

The profiles use the constants of the established `FlightRejectingXFlush`
profiles (explicit configuration), so they reach the same states:

- **Main.** Three items, four calls on A and three on B, free host
  result. Owed counts 0 to 3 are reachable.
- **Alt.** Three items, two and four calls, accepting writable. No item
  is owed, so `FinalOwed` never holds.
- **Zero.** No item, two and one calls, free host result. The word is
  X, the root and E, and only the latch settles cells.

The ordinary profiles check `ReceiptToFinal` under `FairSpec`,
where full receipt suffices. The standalone exception run on main
checks `ReceiptToFinal` under `ExceptionSpec`. The separate
`CompleteReceipt` counterexample reaches `FinalOwed` and leaves the
last row undispatched. The accepting exception run checks
`CompleteReceipt` with the original dispatch fairness effectively
restored by zero owed. In the no-service control a reader reserves a
cell that never settles.

The checks cover the recorded profiles. B3–B5 give the general
measure argument in prose. Each property has a mutant: a produce weight
that does not lower the measure, dispatch that stops at the latch,
flush with no fairness, a boundary cell left pending at the latch and
dispatch with no fairness.

## Rulings

the surplus-read and late-pipe failures each remain one exact counted FAIL. All-order coverage remains open with no
qualified pass. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the
applicable decisions.

## Verification and completion

At bd1b10d8245d, `pnpm flight rejection-cuts` checks 30 delivery histories. Inserting an EOF dispatch, clearing the saved state or losing the real empty dispatch violates `EmptyResidue`. These are R-129 observations.

1. **Prose argument.** B3–B5 give the measure argument. B6 gives the
   correspondence with the cited lines.
2. **Regressions.**

   ```sh
   pnpm flight rejecting-x-receipt -- <new report dir>
   ```

   In the archive at `7af62e67`, invoke the shell launcher directly with
   `pnpm exec sh scripts/check-flight-rejecting-x-receipt.sh <new report dir>`.

   The script runs main, alt and zero, three exception runs and the
   no-service control. `pnpm check` runs main and alt with the mutants.
   Run `pnpm check llp-refs` and `pnpm check pairing` in this checkout.
3. **Gate grading.** Unchanged.
