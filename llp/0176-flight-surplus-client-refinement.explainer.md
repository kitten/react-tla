# A checked refinement of the surplus client under a dispatched word premise

**Type:** Explainer
**Status:** Active
**Systems:** Plan 9 round 3, pinned webpack Node main production client (Q18)

## Intent and status

[LLP 0155](0155-flight-iterator-surplus-next.explainer.md) B11 defines
`FlightSurplusClient`, the client of `FlightSurplusNext` over the
dispatched rows `drows`, and its mapping `SN`. LLP 0155 B12 and B16
prove by hand that each producer composition refines `FlightSurplusNext`
under `SN`. LLP 0155 B13 proves the ten safety laws of `FlightSurplusNext`
with TLAPS, for every constant that meets `SurplusConsts`.

This LLP checks the client half of that refinement with the prover of
the pinned tla-ts. It replaces the producer by one explicit premise on
`drows` (B1). For every constant that meets `SurplusConsts` and every
word that meets the premise, the client refines `Spec` of the live
module `FlightSurplusNext` under the live mapping `SN` (B2). B3 gives
the checked step projections and the mutants. B4 records why no Q60
cutoff applies. B5 gives the limits.

The result is a checked proof about two models. It does not show that
a producer composition makes a word that meets the premise, and it
gives no source transfer.

## Behaviour

### B1: The dispatched word premise

Prose-only. No checker configuration names this rule.
`pnpm check:proofs` checks the proof that uses it.

`WordNext(r)` of `FlightSurplusClientProof` constrains the row `r` that
one dispatch appends to `drows`. It reads only `drows`, the constants
and `r`. It constrains only the row kinds that change the image under
`SN`:

- an item row (`V` or `Y`) comes only before `C`, while fewer than `M`
  item rows are in `drows`. Its ordinal `job` is the count of item rows
  plus one. It is `Y` exactly when `job` is in `Recs`, and a `Y` row has
  a nonempty set of references;
- a writer row `W` comes only with a writer kind other than `"none"`,
  at most once, and before `C`;
- `C` comes once, after `M` item rows and, with a writer, after `W`.
  Its references are nonempty exactly when there is a writer. The
  references of `W` that `C` does not name are nonempty exactly for the
  record and text writers.

Other rows are free: the start row, the root model row, definition
rows, hint rows and any other kind, in any order and number. The
premise does not read chunk IDs, except through the two reference
conditions. Each row is a record of `RowT`, with natural IDs and
references.

The input step `Input` dispatches one such row, and only when
`Idle` holds: no wake runs, and close is not inside its loop (P4 of
LLP 0155 B1). The client steps `ClientNext` do not change `drows`.
`CSpec` is `CInit /\ [][CNext]_cvars` over `drows` and the client
variables.

### B2: The client refines FlightSurplusNext

Prose-only. No checker configuration names this rule.
`pnpm check:proofs` checks it.

**Claim.** `ClientRefines` of `FlightSurplusClientProof`: assume
`ClientConsts`, which is `SurplusConsts` of `FlightSurplusNext` as a
theorem hypothesis. Then `CSpec => SN!Spec`.

`SN` and `FlightSurplusNext` are the live modules. The proof module
adds no assumption. Its invariant `ClientInv` has five parts:

- `TypeC`: the types of `drows` and the client variables;
- `ShapeC`: the read index is at most the buffer length, and each call
  has the cell `-1` or a cell of the buffer;
- `WordC`: the latch holds exactly when `drows` holds `C`, the writer
  chunk is `"none"` exactly when `drows` holds no `W`, `"init"` only
  after `C`, a writer exists before `C`, and the references of `W` are
  `qwrefs`;
- `CellsC`: the row of each cell is the empty row, the done row of the
  loop, or a row that meets the item or `C` clauses of B1;
- `FreshC`: with no wake, no index move is owed; the effective write
  index is at most the buffer length; a pending cell reads nothing; and
  each cell past the effective write index is pending.

**Live module change.** `SRows` of `FlightSurplusClient` now names its
test `IsItemRow` instead of a `LAMBDA`. The meaning does not change.
The pinned prover port cannot prime a state-level definition that holds
a `LAMBDA`: `B' = Len(SelectSeq(d', LAMBDA r : ...))` fails for
`B == Len(SelectSeq(d, LAMBDA r : ...))`, and passes with a named test.
A focused probe on 2026-12-10 gave the same result on tla-ts 0.0.20 and
0.0.10.

### B3: Step projections and mutants

Prose-only. No checker configuration names this rule.
`pnpm check:proofs` checks the theorems and the mutants.

Each theorem proves `ClientInv'` and the image step:

| Theorem | Client step | Image under `SN` |
| --- | --- | --- |
| `InputR` | dispatch of an item row | `Row` |
| `InputR` | dispatch of `W` | `URow` |
| `InputR` | dispatch of `C` | `Close` |
| `InputR`, `OtherDispatch` | dispatch of any other row | stutter |
| `CallR` | `QCall`: fast path, reservation and read | `Call` |
| `ThenR` | `QThen`: eager and lazy attachment | `Then` |
| `EndWakeR` | `QEndWake` | `EndWake` |
| `LoopR` | `QLoop`, the loop wake included | `Loop` |
| `StutterR` | no change of `drows` or the client | stutter |

`FillR` maps one controller write to `Fill` of `FlightSurplusNext`.
`RowFacts` maps the read set, the objects and the writer chunk of one
row initialization. `StepR` joins the cases, and `ClientRefines`
follows by PTL. All 1397 obligations are proved, and the summary
reports no missing or omitted proof.

**Mutants.** `surplus-client.proofs.mjs` makes 13 one-edit mutants.
Each one must make its named theorem fail, and each one does:

- client edits: the fast path moves the cursor (`CallR`); `then` drops
  the listener (`ThenR`); a wake end keeps the write index
  (`EndWakeR`); the loop runs before the latch (`LoopR`); a text row is
  written lazily (`FillR`); `C` does not set the latch (`InputR`); the
  start row moves the cursor (`OtherDispatch`);
- mapping edits: `SRows` counts definition rows (`InputR`); the text
  writer reads as the record writer (`RowFacts`);
- premise edits: items out of order (`InputR`); free writer references
  (`InputR`); `W` after `C` (`InputR`); input inside a wake (`StepR`).
The dropped-listener edit can stutter under the full refinement,
and the other writer guards already exclude a reachable `W` after
`C`. These two controls test proof dependence, not actual violations.

A failed proof shows only that the proof uses the edited text.

### B4: No Q60 cutoff for this obligation

Prose-only.

The Q60 reduction test of the
[all-orders support note](../docs/support/flight-wire-all-orders.md)
needs each violating step to map to a checked violating step. No such
map was found for this obligation, for these reasons:

- `Row` and `Close` compare the item count with `M`. `Loop`, `Call`
  and `ProgramRuns` compare the write and read indexes with the buffer
  length. A quotient that removes cells or items changes these
  comparisons, the latch boundary at `M` and whether a wake owes its
  index move. The bound review of LLP 0155 B13 found the same obstacle
  for `FlightSurplusNext`.
- Each initialization makes the fresh object `qobjs + 1`, or
  `qobjs + 2` for the record writer. A quotient must keep object
  freshness and the ordinal of each call together.
- The read sets compare unbounded sets of chunk IDs: `C` reads its
  references and `qwrefs`, and `Rd` tests their intersection and
  difference. A quotient of IDs alone does not remove the first two
  reasons.

The finite compositions of LLP 0155 B11 and B12 start from producer
`Init` at fixed small profiles. They do not cover these dimensions.
So this LLP uses the TLAPS proof of B2, not a finite check.

### B5: What the proof carries and its limits

Prose-only.

**The B13 laws on the image.** LLP 0155 B13 proves
`Spec => []ProvedLaws` of `FlightSurplusNextProof` for every constant
that meets `SurplusConsts`. B2 proves `CSpec => SN!Spec` under the same
condition. By TLA+ instantiation with the substitution of `SN`,
`CSpec => []ProvedLaws` holds on the image. This one step is by hand:
`pnpm check:proofs` does not check it. Both theorems that the step joins
are checked.

The earlier record said that the prover port does not import a theorem
through an `INSTANCE` with substitution, because a direct use of
`SafetyAlways` through such an instance failed. Scratch probes on
2026-12-10 do not support that cause. On tla-ts 0.0.20 and 0.0.10, a
direct use fails without `SurplusConsts`, the `ASSUME` of
`FlightSurplusNext`, as a hypothesis. With it, `SafetyAlways` imports
through an instance of `FlightSurplusNextProof` with the substitution of
`SN`. A scratch module that also proves `SN!Spec = SNP!Spec` by
expanding both definitions proves the step,
`ClientConsts => (CSpec => []SNP!ProvedLaws)`, in 11 obligations. Two
controls fail: one has no `SurplusConsts` hypothesis and one has a
stronger goal. This module is not in the repository.

**Not claimed.**

- No producer word. No composition of LLP 0155 B11 or B12 is shown to
  make a word that meets `WordNext`. The hand proofs of LLP 0155 B12
  and B16 remain the link from the producer models to `SN`.
- No source transfer. The link from `FlightSurplusClient` to the pinned
  client is the prose of LLP 0155 B2–B7.
- No liveness, completion, delivery, callback order, EOF, `then` with
  only a reject function, or error case.
- No Q60 cutoff and no Q62 qualified pass.

## Sources

The sources are those of LLP 0155. This LLP cites no new upstream line.

## Invariants

Prose-only. `ClientInv` of B2 holds in every state of `CSpec`. Its
image under `SN` is a state of `Spec` of `FlightSurplusNext`.

## Model

`FlightSurplusClientProof` extends the live module `FlightSurplusClient`
and states the premise of B1, the invariant and the proof of B2. It has
no checker configuration. `FlightSurplusClient` instances the live
module `FlightSurplusNext` as `SN`.

## Rulings

No ruling is added or changed. No Q60 cutoff and no Q62 qualified pass.

## Verification and completion

1. **Proof.** `pnpm check:proofs` runs the prover of the pinned tla-ts
   on a copy of `FlightSurplusClientProof`, `FlightSurplusClient`
   and `FlightSurplusNext`. On the pinned tla-ts 0.0.20, all 1397
   obligations are proved, with no missing or omitted proof
   (2026-12-10). tla-ts 0.0.10, the former pin, gave the same result.
   The script allows the one `INSTANCE` of `FlightSurplusClient`,
   because the entry names `FlightSurplusNext` and that module is staged
   beside it. The proof uses no `PICK` step:
   the summary of the port counts one extra obligation for each `PICK`,
   and the script needs the two counts to agree. A probe on 0.0.20
   still shows this.
2. **Mutants.** The 13 mutants of B3 each break their named theorem.
3. **Regression.** The B13 proof and its ten mutants still pass. The 16
   surplus composition models of LLP 0155 B11–B17 and their 80 mutants
   pass with the named `IsItemRow` test.
4. **Open.** A checked link from a producer composition to `WordNext`,
   and the B13 laws on the image without the hand instantiation step in
   `pnpm check:proofs` (B5 gives the scratch probe).
