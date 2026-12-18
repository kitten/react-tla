# A checked item layout shared by the surplus producers

**Type:** Explainer
**Status:** Draft
**Systems:** pinned webpack Node main production client (Node webpack)

## Intent and status

The live producers obtain `EStart` from `FlightItemLayout`, which
defines the shared recurrence. B2 records a historical TLAPS run on
that recurrence. It carries no every-size Flight credit beyond the checked profiles.
B3 explains the proposed instance step.

[R-109](0090-flight.explainer.md#r-109) records the fixed
`FlightPublicationBlocks` checks, including `BlocksInOrder`, and
the fixed return-demand refinements. The every-size layout instance,
the remaining live-to-abstract mapping, and the pinned-source
correspondence remain open.

## Behaviour

### B1: One layout core for the live producers

Prose-only. No checker configuration names this rule.
`pnpm check` checks the live producers that use it.

`FlightItemLayout` has two constants: the item count `N` and the
operator `Width(_)`. It has no assumption.

- `EStartF[a \in 1 .. N + 1]` is `3` for `a = 1`, and otherwise
  `EStartF[a - 1] + Width(a - 1)`. `EStart(a)` is `EStartF[a]`.
- `ELast(a)` is `EStart(a + 1) - 1`.
- `ItemOf(k)` chooses an item `a` of `1 .. N` with
  `EStart(a) <= k <= ELast(a)`.

`FlightReturnDemand` instances it as `Lay` with `N <- NItems` and
`Width <- ItemWidth`, and takes `EStart`, `ELast` and `ItemOf` from
`Lay`. `FlightRecordReturnDemand` takes these three operators from
`FlightSurplusEntryRows` (LLP 0176 B6), which instances the core with
the same item count and widths. Their own definitions of these three
operators were the same text with `EStart` as a `RECURSIVE` operator.
`FlightPublicationBlocks` takes only `EStart` from `Lay`. Its `ELast` and
`ItemOf` also cover the entry of `C` as item `NItems + 1`, so they stay
local.

The old operator and the function both start at 3 and add the preceding
item's width at each successive index through `NItems + 1`. The old
operator also returned 3 for `a <= 0`. The function's domain starts at 1
and ends at `NItems + 1`. The return modules use the shared `ELast` only
on item ordinals through `NItems`, so its successor lookup stays in the
domain. Their `ItemOf` calls are for entries in the item region.
`FlightPublicationBlocks` also uses `EStart(NItems + 1)` for C, and its
local `ELast` handles that ordinal without a successor lookup. The
configured models and mutants that load these modules pass unchanged
(Verification).

### B2: Historical TLAPS layout check

<a id="b2-the-layout-holds-for-every-size"></a>

Prose-only. No checker configuration names this rule.
The historical proof run checked it.

**Historical theorem.** `Layout` of `FlightItemLayoutProof`: assume `LayoutConsts`,
which is `N \in Nat` and `Width(a) \in Nat /\ Width(a) >= 1` for each
`a \in 1 .. N`. Then `LayoutLaws` holds:

- `EStart(1) = 3`;
- `EStart(a + 1) = EStart(a) + Width(a)` for each `a \in 1 .. N`;
- `ItemOf(k) = a` for each `a \in 1 .. N` and each entry `k` of
  `EStart(a) .. ELast(a)`;
- each entry `k` of `3 .. EStart(N + 1) - 1` has `ItemOf(k)` in
  `1 .. N`, and lies in the block of `ItemOf(k)`.

The historical run used the live definitions:

1. `SolExists`: for every `n <= N` some function `g` on `1 .. n + 1`
   solves the recursion. The step extends `g` by one entry. Induction
   is `IsaM("(intro natInduct, auto)")`.
2. `EStartFix`: the pinned port exposes `EStartF` as a `CHOOSE` of a
   fixpoint. The solution for `n = N` shows that the fixpoint exists.
   A probe on 2026-12-10 gave the same result on tla-ts 0.0.20 and
   0.0.10: `EStartF` equals that `CHOOSE` by its definition, and the
   recurrence does not follow from the definition alone.
3. `EStartStep` and `EStartNat` give the recurrence and the types.
4. `EStartMono`: `EStart(a) + d <= EStart(a + d)`, by induction on `d`.
5. `Before` and `BlockUnique`: an earlier block ends before a later one
   starts, so an entry lies in at most one block. `ItemOfBlock` follows.
6. `Cover`: by induction on `n`, each entry below `EStart(n + 1)` lies
   in a block of `1 .. n`.

The proof has no `PICK` step, so the summary count equals the proved
count. The runner pins `LayoutConsts`, `LayoutLaws` and the five
definitions of the core.

### B3: The instance on the live producers

Prose-only. This is a hand step.

The live producers instance the core with `N <- NItems` and
`Width <- ItemWidth`. `ItemWidth(a)` is `P(a) + 1` for a record and `1`
for text. The assumptions of `FlightYieldJobs` give `NItems \in Nat`, and
`P(a)` is `x % 100` for some `x` of `Recs \subseteq Nat`, or `0`. So each
width is a natural number of at least one, and `LayoutConsts` holds under
the substitution. This checks the shape of the premise for a proposed instance of `Layout` at `Lay`.

The pinned prover does not check this step. `FlightYieldJobs` declares
the `RECURSIVE` operator `PBefore`, so the port cannot load it (LLP 0178
B6). A probe on 2026-12-10 gave the same load failure on tla-ts 0.0.20.

The proposed instance would carry these facts into
`FlightReturnDemand` and `FlightRecordReturnDemand`. R-109 records
fixed importing checks. The general instance remains open:

- the entries `3 .. EStart(NItems + 1) - 1` split into the blocks of
  items `1 .. NItems`, in order and without overlap;
- each entry of the block of item `a` has `ItemOf` equal to `a`;
- the last entry of a block is `ELast(a)`, so `IsOwner(k)` holds exactly
  at the last entry of a record block;
- a record block has `P(a) + 1` entries, and `P(a) >= 1` by the
  assumption on `Recs`, so the block has at least one definition before
  its owner.

For `FlightPublicationBlocks` only the `EStart` facts carry over. Its
local `ItemOf` is not proved.

### B4: Mutants

Prose-only. No checker configuration names this rule.
The historical proof run checked the mutants.

The archived item-layout registration defined six one-edit mutants. Five edit the live
core and one edits the hypothesis. Each must make its named theorem fail:

- `layout-start-shift`: item 1 starts at entry 4 (`EStartStep`);
- `layout-width-of-self`: the step adds `Width(a)`, not `Width(a - 1)`
  (`EStartStep`);
- `layout-domain-short`: the function stops at `N` (`EStartFix`);
- `layout-last-overlap`: `ELast(a)` is `EStart(a + 1)`, so blocks overlap
  (`Before`);
- `layout-item-past-n`: `ItemOf` may choose `N + 1` (`ItemOfBlock`);
- `layout-empty-width`: a width may be zero (`MonoStep`).

A failed proof shows only that the proof uses the edited text.

### B5: cutoff argument review

Prose-only.

**Cutoff status.** B2 records historical TLAPS evidence. A cutoff argument
cutoff for model checking the live layout at every size remains open.

**What an item-removing projection cannot keep.** A finite check of the
live layout would need a projection that removes items. Such a projection
is not the identity on any of these values:

- **Entry indices.** Removing item `b` moves `EStart(a)` of each later
  item `a` back by `Width(b)`. Every later entry index, `Writer`, `Done`,
  `RetStart` and each span change.
- **Ordinals.** `ItemOf` of each later entry drops by one, and so does
  the job of its row.
- **Definition IDs.** `DefId(k)` counts the earlier definitions through
  `Cardinality`. Removing a record moves each later ID back by `P(b)`.
  The references of each later `Y` row, and the IDs of the return
  definitions and the writer, change with it.

So a violation at size `n` maps to a smaller size only under a renaming
of indices, ordinals and IDs. No property is shown to be invariant under
that renaming, and no such projection is claimed. B2 records historical layout evidence. The cutoff for layout,
`DefId`, and individual entry rows remains open.

### B6: Open transfers from the historical layout check

Prose-only.

**Open transfer.** The proposed instance would carry the partition,
block order, block widths and `ItemOf` into the live return models
and the `EStart` recurrence into `FlightPublicationBlocks`.
R-109 covers the configured profiles. The general instance remains open.

**Not claimed.**

- No checked instance step (B3).
- No proof about `DefId`. It uses `Cardinality`, which the tla-ts 0.0.10
  port could not load. tla-ts 0.0.20 loads `FiniteSets`, but each module
  that defines `DefId` still fails to load at a `RECURSIVE` operator
  (LLP 0178 B6). `DefId` is not replaced here and stays outside the
  proved scope.
- No row of each entry, no `WordNext` premise of LLP 0176 and no checked
  link to the abstract producer of LLP 0178.
- No read order of the transport and decoder, and no source closure.
- No proof of the local `ELast` and `ItemOf` of `FlightPublicationBlocks`.
- No cutoff and no a pass for all arrival orders.

<a id="b7"></a>
### B7: Compare submitted entries with the live layout operators

TLA tree/l4/flight-wire/TraceSurplusSource.tla#LayoutMatch

In production Node at bd1b10d8245d capture a single-shot generator
in root field sequence. The definition counts per yielded record
are [1], [1,2] or [2,1]. The first string in each record has 4,101
characters and a second string has 1,025. Return 42, a one-field
scalar record, 4,100 copies of t or another two-string record.
Use water marks 1024 and 65536 with asynchronous write callbacks.

In an in-memory producer probe observe append on the regular queue.
Count the atomic marker, header and text as one entry. Compare its
framing length and the observed start and end offsets. Require
positive contiguous spans, starting at zero. Instantiate
`FlightSurplusEntryRows` with the item widths and return definition
count. Its `FlightItemLayout` instance determines each entry's owner.
Compare every row ID, role and reference set and reject duplicate
references in this profile. This check uses the entry projection.
The number of queue units and the general recurrence proof remain
separate.

## Sources

- OBSERVED B7, `Source packages/react-server/src/ReactFlightServer.js:6617@bd1b10d8245d`.
- OBSERVED B7, `Source packages/react-server/src/ReactFlightServer.js:6249@bd1b10d8245d`.

The sources are those of LLPs 0151–0155 and 0178. This LLP cites no new
upstream line.

## Invariants

Prose-only. `LayoutLaws` of B2 is a constant-level theorem, not a state
invariant.

## Model

`FlightItemLayout` is the shared core of B1. It extends `Naturals` only
and has no checker configuration. `FlightItemLayoutProof` extends it and
`TLAPS` and holds the proof of B2. The archived item-layout registration staged both modules. The flight-wire shell checks copy the core beside the live
producers.

## Rulings

No ruling is added or changed. Cutoff argument governs B5. No cutoff and no all-order coverage
qualified pass.

## Verification and completion

At bd1b10d8245d, `pnpm flight surplus-source` compares 24 producer schedules. A displaced start or borrowed field ID violates `LayoutMatch`. These are R-129 observations.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightPublicationBlocks --only FlightSurplusYield \
  --only FlightSurplusReturn --only FlightSurplusRecordReturn --only FlightSurplusTextReturn
pnpm --config.verify-deps-before-run=false --offline check llp-refs
pnpm --config.verify-deps-before-run=false --offline check pairing
```

1. **Historical layout run.** The archived tla-ts 0.0.20 run discharged all 155
   obligations of `FlightItemLayoutProof`, with no missing or omitted
   proof (2026-12-10). The prover of tla-ts 0.0.10, the former pin, gave
   the same result when this LLP was written.
2. **Mutants.** The six mutants of B4 each break their named theorem.
3. **Live models.** The configured models and mutants that load
   `FlightItemLayout` pass.
4. **Open.** The checked instance step, `DefId`, the row map and read
   order of LLP 0178 B5, and source transfer.
