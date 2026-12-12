# A checked abstract producer for the surplus row word

**Type:** Explainer
**Status:** Draft
**Systems:** Plan 9 round 3, pinned webpack Node main production client (Q18)

## Intent and status

[LLP 0176](0176-flight-surplus-client-refinement.explainer.md) B2
proves that `FlightSurplusClient` refines `FlightSurplusNext` under `SN`
for every dispatched word that meets `WordNext`. LLP 0176 B5 leaves
open a link from a producer to that premise.

This LLP gives one part of that link. It states one abstract job
producer for all four writer kinds (B1). For every constant that meets
`SurplusConsts` and every writer reference pair that meets
`WriterConsts`, the producer, with idle dispatch in push order, refines
`CSpec` of LLP 0176 and so `Spec` of `FlightSurplusNext` under `SN`
(B2). B3 gives the mutants. B4 records the Q60 review. B5 maps the
producer compositions of
[LLP 0155](0155-flight-iterator-surplus-next.explainer.md) B11 and B12
onto the abstract producer, by hand. B6 isolates why that map is not
checked with the pinned prover. B7 gives the limits.

The result is a checked proof about abstract models. No live producer
model is loaded by the proof. The link from the live producer models
to the abstract producer stays open.

## Behaviour

### B1: One abstract job producer for every writer kind

Prose-only. No checker configuration names this rule.
`pnpm check:proofs` checks the proof that uses it.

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
`CR` is nonempty exactly for a writer kind, and for a writer kind
`WR \ CR` is nonempty exactly for the record and text writers.

`Dispatch` appends the next pushed row `pw[Len(drows) + 1]` to `drows`
and runs `DispatchStep` of `FlightSurplusClient`. It is enabled only
when `Idle` holds (P4 of LLP 0155 B1). The client steps `ClientNext` do
not change `drows` or the producer. Producer steps do not change the
client. `PCSpec` is `PCInit /\ [][PCNext]_allvars`.

### B2: The producer refines the client premise

Prose-only. No checker configuration names this rule.
`pnpm check:proofs` checks it.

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
`WordNext` for it. Producer steps map to stutters of `CSpec`, and
client steps to client steps. `PCSpec => CSpec` follows by PTL, and
`ClientRefines` of LLP 0176 gives `CSpec => SN!Spec`.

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
`pnpm check:proofs` checks the mutants.

`surplus-word.proofs.mjs` makes 16 one-edit mutants. Each must make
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

### B4: Q60 review

Prose-only.

**The abstract step.** `WordNext` reads the prefix only through the
item count, the presence of `W` and `C`, and the references of `W`. The
proof of B2 summarizes the prefix by exactly these values and is
checked for every size. So no cutoff is needed for B2, and none is
claimed.

**The live layout.** No justified finite bound was found for the map
of B5. At entry `k` of item `a`, the step needs the count of item rows
before `k` to be `a - 1`. A projection that removes earlier items keeps
a violation only if each removed block has exactly one item row. That
fact needs the partition of the entries by `EStart` for every earlier
item, which is an induction over items. The definition IDs count the
earlier definitions through `Cardinality`, so a renaming of items also
changes the IDs. The local reduction of the
[all-orders support note](../docs/support/flight-wire-all-orders.md)
applies to the abstract certified prefix step, which B2 already covers.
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
| `FlightSurplusTextReturn` (LLP 0154) | `"text"` | `{U + 1}` | `{U}` |

Each pair meets `WriterConsts`: `U` is not in `RetIdSet`, and
`RetIdSet` is nonempty because `RetP ≥ 1`. Each composition makes a
Read wait for `Idle` (`Lift` or `CLift`), as `Dispatch` does.

The map needs two facts that are not checked for every size:

- **Layout.** The entries `3 .. RetStart - 1` split into the blocks of
  items `1 .. NItems` in order. The last entry of each block is its
  item row and the others are definitions. A record has `P(a) ≥ 1`
  definitions, so its `Y` row has references. These facts come from
  `EStart`, `ItemOf`, `IsOwner` and `DefId`.
- **Read order.** `dec` is `1 .. Len(dec)`: the decoder reads the
  entries in push order, each once, and hint chunks add no entry. This
  is the relation R1 and R2 of LLP 0153 B13, carried by LLP 0155 B12
  and B16. It is a hand argument with bounded checks. The every-size extension remains open. LLP 0176 B7 proves
  it for every size over the shared transport, if each live step is a
  transport step. That premise is checked only at finite profiles.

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

**Proposed checked decomposition.** This LLP does not make it.

1. Move the recursion-free part of `FlightYieldJobs` (`IsRec`, `P`,
   `Row` and the constant assumptions) into its own module with no
   `RECURSIVE` declaration.
2. Give the producer of each composition the job ordinal and the
   position inside the block as state, as the job steps `Yield` and
   `Return` of `FlightYieldCertificate` already do, in a module with
   no `FiniteSets` and no `RECURSIVE` declaration. Then the layout
   facts of B5 become a step invariant, proved by PTL step induction
   as in B2, with no induction over items.
3. Prove that each push of that module is one step of B1, and keep the
   live `EStart` layout equal to it by a bounded check, or prove the
   equality by induction. LLP 0179 B2 uses an induction rule of the port.

The read order of B5 needs its own decomposition. It is not addressed
here.

### B7: What the proof carries and its limits

Prose-only.

**Carried.** For every `M`, `Recs`, writer kind, call bound and writer
reference pair that meet the hypotheses, the abstract producer gives a
word that meets `WordNext` at each dispatch. The proof keeps item order
and the job ordinal, the exact `V` and `Y` placement, `W` before `C`,
the writer references and idle dispatch. With LLP 0176 B5, the B13
laws of LLP 0155 hold on the image under the same hand instantiation
step.

**Not claimed.**

- No checked link from a live producer model to the abstract producer
  (B5, B6).
- No checked read order of the transport and decoder (B5).
- No source transfer for the producer or the client.
- No liveness, completion, delivery, EOF, error case or other
  configuration.
- No Q60 cutoff and no Q62 qualified pass.

## Sources

The sources are those of LLPs 0151–0155 and 0176. This LLP cites no new
upstream line.

## Invariants

Prose-only. `PInv` of B2 holds in every state of `PCSpec`.

## Model

`FlightSurplusWordProof` extends `FlightSurplusClientProof` of LLP 0176.
It declares the producer variables and the writer reference constants,
and holds the producer, the dispatch, the invariant and the proof. It
has no checker configuration. `surplus-word.proofs.mjs` stages it with
`FlightSurplusClientProof`, `FlightSurplusClient` and
`FlightSurplusNext`.

## Rulings

No ruling is added or changed. Q60 governs B4. No Q60 cutoff and no
Q62 qualified pass.

## Verification and completion

```sh
pnpm --config.verify-deps-before-run=false --offline check:proofs --jobs 4
pnpm --config.verify-deps-before-run=false --offline check:llp-refs
pnpm --config.verify-deps-before-run=false --offline check:pairing
```

1. **Proof.** The prover of the pinned tla-ts 0.0.20 proves all 259
   obligations of `FlightSurplusWordProof`, with no missing or omitted
   proof (2026-12-10). tla-ts 0.0.10, the former pin, gave the same
   result.
2. **Mutants.** The 16 mutants of B3 each break their named theorem.
3. **Open.** The checked map of B5 from the live producer compositions
   to the abstract producer, the checked read order, and source
   transfer.
