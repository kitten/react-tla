# A checked abstract producer for the surplus row word

**Type:** Explainer
**Status:** Draft
**Systems:** pinned webpack Node main production client (Node webpack)

## Intent and status

This LLP records the historical TLAPS check of an abstract job producer
with idle dispatch in push order and its relation to the client of
LLP 0176. B5 explains a candidate mapping from live producer models.
The historical check did not load those models, and it gives no
every-size Flight credit beyond the checked profiles.

The finite `SurplusRefines` checks of LLP 0155 B11–B12 apply to their
fixed profiles. The general live-to-abstract mapping, read order and
transport assumptions remain open.

## Behaviour

### B1: One abstract job producer for every writer kind

Prose-only. No checker configuration names this rule.
The historical run checked the proof that uses it.

`FlightSurplusWordProof` extends `FlightSurplusClientProof` of LLP 0176.
Its producer pushes rows onto the word `pw`. The state is `pw`, the next
job ordinal `pit`, and two flags: `pwd` for `W` and `pdone` for `C`. The
steps are these:

- `PFree` pushes one free row: any row of `RowT` whose kind is not `V`,
  `Y`, `W` or `C`. Start, root model, definition and hint rows are free.
- `PItem` pushes the item row of job `pit` while `pit ≤ M`. Its ordinal
  is `pit`. It is `Y` exactly when `pit` is in `Recs`, and a `Y` row has
  a nonempty set of references. Then `pit` becomes `pit + 1`.
- `PWriter` pushes `W` once with the references `WR`, only for a writer
  kind other than `"none"` and only when `pit = M + 1`.
- `PClose` pushes `C` once with the references `CR`, when
  `pit = M + 1` and, for a writer kind, after `W`.

`WriterConsts` relates the two reference constants to the writer kind:
`CR` is nonempty exactly for a writer kind. For a writer kind,
`WR \ CR` is nonempty exactly for the text writer and the record writer
with `RefHasDefs = TRUE`. A record writer with `RefHasDefs = FALSE`
has no references outside `CR`.

The producer action has a separate name from the inherited client
operator `Dispatch(r)`. `DispatchPushedRow` appends the next pushed row `pw[Len(drows) + 1]` to `drows`
and runs `DispatchStep` of `FlightSurplusClient`. It is enabled only
when `Idle` holds (P4 of LLP 0155 B1). The client steps `ClientNext` do
not change `drows` or the producer. Producer steps do not change the
client. `PCSpec` is `PCInit /\ [][PCNext]_allvars`.

### B2: The producer refines the client premise

Prose-only. No checker configuration names this rule.
The historical proof run checked it.

**Claim.** `ProducerRefines` of `FlightSurplusWordProof`: assume
`ClientConsts` and `WriterConsts`. Then `PCSpec => SN!Spec`.

The invariant `PInv` is `InvOf(pw, pit, pwd, pdone, drows)`:

- the types of the word, the dispatched rows, `pit` and the flags;
- the number of item rows in `pw` is `pit - 1`;
- `pw` holds `W` exactly when `pwd`, and `C` exactly when `pdone`;
- `W` only for a writer kind and only at `pit = M + 1`; `C` only at
  `pit = M + 1` and, for a writer kind, with `W`;
- each `W` row of `pw` has the references `WR`;
- `drows` is a prefix of `pw`;
- `Cert(pw)`: each row of `pw` meets `WordNextOn` over the rows before
  it. `WordNextOn(s, r)` is `WordNext(r)` of LLP 0176 with `drows`
  replaced by `s`.

Each producer step appends one row. `AppendCert` shows that the old
rows keep their certificate, so only the new row needs `WordNextOn`
over `pw`. The four step lemmas give it from the summary. `DispatchR`
shows that a dispatch is `Input` of LLP 0176: the dispatched row is
`pw[n + 1]` with `drows = SubSeq(pw, 1, n)`, so `Cert(pw)` gives
`WordNext` for it. The historical derivation maps producer steps to stutters and client
steps to client steps. It targeted `PCSpec => CSpec` by PTL and
used LLP 0176's historical `ClientRefines` for `CSpec => SN!Spec`.
The general transfer remains open beyond the checked profiles.

The proof uses no `PICK` step. It states the invariant as the
constant-level `InvOf` and proves each step on explicit arguments. When
tla-ts 0.0.10 was the pin, the port did not prove the same steps with
primed operator applications such as `ItemsOf(pw')`. A scratch probe on
2026-12-10 restated `FreeStep` on `pw'` and `PInv'`. It proves on tla-ts
0.0.20 and 0.0.10 in 33 obligations, and a control with a wrong `pit'`
fails. So that result is not a general limit of the port. The other
steps were not tried again.

### B3: Mutants

Prose-only. No checker configuration names this rule.
The historical proof run checked the mutants.

The archived producer-word registration defined 16 one-edit mutants. Each must make
its named theorem fail:

- item edits: the ordinal skips one, a record item may be `V`, a `Y`
  row may have no references, an item may come after `M` (`ItemR`),
  and a free row may be an item (`FreeStep`);
- writer edits: `W` with free references, `W` twice, `W` before the
  items, and `W` with no writer kind (`WriterR`);
- close edits: `C` before `W`, before the items, and twice (`CloseR`);
- writer constant edits: `CR` free of the writer kind, and `WR` free of
  the writer kind (`CloseStep`);
- dispatch edits: out of push order, and inside a wake (`DispatchR`).

A failed proof shows only that the proof uses the edited text. For
example, the invariant orders `W` after items, but the client
`WordNext` allows it earlier.

### B4: cutoff argument review

Prose-only.

**The abstract step.** `WordNext` reads the prefix only through the
item count, the presence of `W` and `C`, and the references of `W`. The
historical TLAPS argument in B2 summarized the prefix by those values.
No cutoff is claimed. The every-size model-checking claim remains open.

**The live layout.** No justified finite bound was found for the map
of B5. At entry `k` of item `a`, the step needs the count of item rows
before `k` to be `a - 1`. A projection that removes earlier items keeps
a violation only if each removed block has exactly one item row. That
fact needs the partition of the entries by `EStart` for every earlier
item, which is an induction over items. The definition IDs count the
earlier definitions through `Cardinality`, so a renaming of items also
changes the IDs. The local reduction of the
[all-orders support note](0090-flight.explainer.md#wire-schedule-obligations)
motivates a candidate transfer for the abstract certified prefix step
described in B2.
It is not a cutoff for the live layout.

### B5: The producer compositions as runs of the abstract producer

Prose-only. This is a hand map. No proof checks it.

In each composition of LLP 0155 B11 and B12, the client dispatches
`CRows(dec)`. The entries of `CRow` map to producer steps:

| Entry | Row | Step |
| --- | --- | --- |
| 1, 2 | `X`, `M0` | `PFree` |
| a definition of item `a` | `T` | `PFree` |
| the owner of record item `a` | `Y` with the IDs of its own block | `PItem` with `pit = a` |
| text item `a` | `V` | `PItem` with `pit = a` |
| a return definition | `T` | `PFree` |
| `Writer` | `W` | `PWriter` |
| `Done` | `C` | `PClose` |

The writer reference constants of each family:

| Composition | `Ret` | `WR` | `CR` |
| --- | --- | --- | --- |
| `FlightSurplusYield` (LLP 0151) | `"none"` | no `W` | `{}` |
| `FlightSurplusReturn` (LLP 0152) | `"plain"` | `{}` | `{U}` |
| `FlightSurplusRecordReturn` (LLP 0153, `RetP ≥ 1`) | `"ref"` | `RetIdSet` | `{U}` |
| `FlightSurplusRecordReturn` and `FlightSurplusScalarRecordReturn` (`RetP = 0`) | `"ref"` | `{}` | `{U}` |
| `FlightSurplusTextReturn` (LLP 0154) | `"text"` | `{U + 1}` | `{U}` |

For a record writer, `U` is outside `RetIdSet`, and `RetIdSet` is
nonempty exactly when `RetP > 0`. This agrees with `RefHasDefs` in
both record products and satisfies the writer reference condition
of `WriterConsts`. Each composition makes a Read wait for `Idle`
(`Lift`, `CLift` or `ScalarLift`), as `DispatchPushedRow` does.

The map needs two facts that are not checked for every size:

- **Layout.** The entries `3 .. RetStart - 1` split into the blocks of
  items `1 .. NItems` in order. The last entry of each block is its
  item row and the others are definitions. A record has `P(a) ≥ 1`
  definitions, so its `Y` row has references. These facts come from
  `EStart`, `ItemOf`, `IsOwner` and `DefId`.
- **Read order.** `dec` is `1 .. Len(dec)`: the decoder reads the
  entries in push order, each once, and hint chunks add no entry. This
  is the relation R1 and R2 of LLP 0153 B13, carried by LLP 0155 B12
  and B16. It is a hand argument with bounded checks. The every-size extension remains open. LLP 0176 B7 records the
  historical result under a transport-step premise. R-110 records
  the finite configurations that check the premise.

The bounded checks of LLP 0155 B11 and B12 check `SurplusRefines` at
their fixed profiles. They do not check the map for every size.

### B6: Why the map is not checked with the pinned prover

Prose-only.

The pinned tla-ts 0.0.20 prover port still fails to load each live
producer module. Scratch probes on 2026-12-10 loaded each module with a
trivial theorem. Each one fails at load with
`Failure("Expr.Anon: Recursive")`, because it reaches a `RECURSIVE`
operator:

- `FlightYieldJobs` declares `PBefore`. `FlightYieldCertificate`,
  `FlightPublicationBlocks`, `FlightReturnDemand` and
  `FlightRecordReturnDemand` extend it.
- `FlightPublicationBlocks`, `FlightReturnDemand` and
  `FlightRecordReturnDemand` declare `ChunkCount`. Their `EStart` is now
  the recursive function of LLP 0179.
- `FlightIteratorHintsFlush` declares `SumBytes`, `Word` and
  `ChunkBytes`. `FlightYieldCertificate` declares `Units`.

The other blockers of the 0.0.10 record below are gone on 0.0.20:

- `EXTENDS FiniteSets` and `EXTENDS FiniteSetTheorems` load.
- `NaturalsInduction`, `SequenceTheorems`, `FiniteSetTheorems`,
  `WellFoundedInduction` and `Functions` load.
- A recursive function definition is usable through `NatInductiveDef`
  of `NaturalsInduction`. For `G[i \in Nat] == IF i = 0 THEN 0 ELSE
  G[i - 1] + 1`, `G[i] = G[i - 1] + 1` for each `i \in Nat \ {0}` is
  proved in 6 obligations. A control with `+ 2` fails. `BY DEF G` alone
  still fails.

Record on tla-ts 0.0.10, the former pin, before LLP 0179. That prover
port failed to load each live producer module. The exact dependencies
were these:

- `EXTENDS FiniteSets` fails with `Unknown module "FiniteSets"`.
  `FlightYieldCertificate` and `FlightIteratorHintsFlush` extend it,
  and `DefId` uses `Cardinality`.
- A `RECURSIVE` operator fails at load with
  `Failure("Expr.Anon: Recursive")`. `FlightYieldJobs` declares
  `PBefore`. `FlightPublicationBlocks`, `FlightReturnDemand` and
  `FlightRecordReturnDemand` declare `EStart` and `ChunkCount`.
  `FlightIteratorHintsFlush` declares `SumBytes`, `Word` and
  `ChunkBytes`. `FlightYieldCertificate` declares `Units`.
- A recursive function definition loads, but the port has no rule to
  use it. `NaturalsInduction`, `SequencesTheorems`, `FiniteSetTheorems`,
  `WellFoundedInduction` and `Functions` are all unknown modules. A
  test of `G[i] = G[i - 1] + 1` for `G[i \in Nat] == ...` fails.

The B5 map does not need `PBefore`, `Units`, `ChunkCount`, `SumBytes`,
`Word` or `ChunkBytes`. It needs only the layout facts of B5, and those
need an induction over items.

**Open proof obligations.** The proposed decomposition assumes a
separate module containing the recursion-free part of `FlightYieldJobs`
(`IsRec`, `P`, `Row` and the constant assumptions) with no `RECURSIVE`
declaration. It also assumes that the producer of each composition
stores the job ordinal and position inside the block as state, as the
job steps `Yield` and `Return` of `FlightYieldCertificate` already do.
The producer module in this decomposition has no `FiniteSets` and no
`RECURSIVE` declaration.

The layout and refinement obligations remain open under these assumptions.

- The layout facts of B5 must hold as a step invariant by PTL step
  induction as in B2, without induction over items.
- Each push of the producer module must be one step of B1.
- The live `EStart` layout must equal the producer module’s layout.
  A bounded check establishes equality only within its bound. The
  alternative is a proof by induction. LLP 0179 B2 uses an induction
  rule of the port.

The read order of B5 remains a separate decomposition obligation.

### B7: What the proof carries and its limits

Prose-only.

**Historical scope.** The abstract result concerned `WordNext`, item
order, job ordinals, exact writer rows and idle dispatch. Applying
the LLP 0176 image laws also needs the proposed instantiation. No
Finite verification credit follows for the general producer or that instantiation.

**Not claimed.**

- No checked link from a live producer model to the abstract producer
  (B5, B6).
- No checked read order of the transport and decoder (B5).
- No source transfer for the producer or the client.
- No liveness, completion, delivery, EOF, error case or other
  configuration.
- No cutoff and no pass for all arrival orders.

<a id="b8"></a>
### B8: Link a captured queue to FIFO replay

TLA tree/l4/flight-wire/TraceSurplusSource.tla#SentPrefix

Use [LLP 0179 B7](0179-flight-surplus-item-layout.explainer.md#b7).
At each physical write record cumulative queue bytes published and
cumulative bytes submitted, including this write. Require only the
start and root published at the first write, the entire word at
subsequent writes and no submission beyond the published prefix.
Require the final submission to cover all bytes. Check the observed
drain indices and a false result there. A stock process must produce
the same word, write lengths, returns and drains.

Reassemble the exact bytes and deliver every entry in order with
a cut before its final byte. Require the same dispatch ID and tag
sequence. The producer finishes before client replay. FIFO delivery
is supplied by the fixture. These captures leave concurrent
submission and receipt and general service open.

## Sources

- OBSERVED B8, `Source packages/react-server/src/ReactFlightServer.js:8051@bd1b10d8245d`.
- OBSERVED B8, `Source packages/react-client/src/ReactFlightClient.js:5860@bd1b10d8245d`.

The sources are those of LLPs 0151–0155 and 0176. This LLP cites no new
upstream line.

## Invariants

Prose-only. The historical B2 derivation targeted `PInv` in each state of `PCSpec`. The general model-checked claim remains open.

## Model

`FlightSurplusWordProof` extends `FlightSurplusClientProof` of LLP 0176.
It declares the producer variables and the writer reference constants,
and holds the producer, the dispatch, the invariant and the proof. It
has no checker configuration. The archived producer-word registration staged it with
`FlightSurplusClientProof`, `FlightSurplusClient` and
`FlightSurplusNext`.

## Rulings

No ruling is added or changed. Cutoff argument governs B4. No cutoff and no
All-order coverage qualified pass.

## Verification and completion

At bd1b10d8245d, `pnpm flight surplus-source` checks 120 paired replays. An oversized first submission, missed drain and reversed dispatch violate `SentPrefix`. These are R-129 observations.

1. **Proof.** The archived tla-ts 0.0.20 run discharged all 259 obligations of `FlightSurplusWordProof`, with no missing or omitted
   proof (2026-12-10). tla-ts 0.0.10, the former pin, gave the same
   result.
2. **Mutants.** The 16 mutants of B3 each break their named theorem.
3. **Open.** The checked map of B5 from the live producer compositions
   to the abstract producer, the checked read order, and source
   transfer.
