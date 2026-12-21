# Surplus client refinement under a dispatched word premise

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production client (Node webpack)

## Intent and status

LLP 0155 B11 defines `FlightSurplusClient` and its mapping `SN` to
`FlightSurplusNext`. The TLAPS runs recorded in LLP 0155 B13 and in
this LLP are historical evidence. They checked the client refinement,
laws on the image, layout-to-word obligations, read order, submitted
bounds and several live-core bindings under the hypotheses listed
below. They supply no all-size Flight guarantee beyond the checked profiles.

Current checked credit for the transport link is `Transport` and
`TransportSteps` on the two `FlightEntryTransportLive` profiles in
[R-110](0090-flight.explainer.md#r-110). [R-109](0090-flight.explainer.md#r-109)
records finite step checks for the surplus laws. The associated
producer/refinement configurations cover their own fixed profiles.
The every-size live refinement, the general layout instantiation and
the pinned-source transfer remain open.

The live text checks described in B6–B12 belonged to the archived
registration runner. They compared additional producer and composition
files with the proof inputs before starting the prover. The current
replay checks the 26 proof modules and eight dependencies listed by
`scripts/check/acceptance/flight-proofs.mjs`. A change confined to a
live file outside that snapshot does not invalidate its digest.

## Behaviour

### B1: The dispatched word premise

Prose-only. No checker configuration names this rule.
The archived proof run used it as a premise.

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
  references of `W` that `C` does not name are nonempty exactly for text
  writers and for record writers with `RefHasDefs = TRUE`. The scalar-only
  record writer can still allocate an object with `RefHasDefs = FALSE`.

Other rows are free: the start row, the root model row, definition
rows, hint rows and any other kind, in any order and number. The
premise checks reference sets and leaves row IDs unconstrained
beyond their type. Each row is a record of `RowT`, with natural IDs and
references. Definition availability and concrete chunk-ID ownership
need separate obligations of the producer composition.

The input step `Input` dispatches one such row, and only when
`Idle` holds: no wake runs, and close is not inside its loop (P4 of
LLP 0155 B1). The client steps `ClientNext` do not change `drows`.
`CSpec` is `CInit /\ [][CNext]_cvars` over `drows` and the client
variables.

### B2: The client refines FlightSurplusNext

Prose-only. No checker configuration names this rule.


**Claim.** `ClientRefines` of `FlightSurplusClientProof`: assume
`ClientConsts`, which is `SurplusConsts` of `FlightSurplusNext` as a
theorem hypothesis. Then `CSpec => SN!Spec`.

`SN` is the live instance of `FlightSurplusNext`. The proof module
adds no assumption. Its invariant `ClientInv` has five parts:

- `TypeC`: the types of `drows` and the client variables;
- `ShapeC`: the read index is at most the buffer length, and each call
  has the cell `-1` or a cell of the buffer;
- `WordC`: the latch holds exactly when `drows` holds `C`, the writer
  chunk is `"none"` exactly when `drows` holds no `W`, `"init"` only
  after `C`, and the references of `W` are `qwrefs`. For a writer kind,
  the presence of `C` requires `W`. The no-writer kind has no `W`;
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
The archived run exercised these theorems and proof controls.

The historical step theorems targeted `ClientInv'` and the image step:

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
row initialization. The archived proof joined the step cases in
`StepR` and used PTL for `ClientRefines`. The historical run discharged all 1397 obligations, and its summary
reports no missing or omitted proof.

**Mutants.** The archived client proof run applied 13 one-edit mutants.
Each made its named theorem fail:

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

### B4: No cutoff for this obligation

Prose-only.

The cutoff argument reduction test of the
[all-orders support note](0090-flight.explainer.md#wire-schedule-obligations)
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
B2 records the historical TLAPS check. Finite verification does not give that run
current Flight credit. The every-size client refinement remains open.

### B5: What the proof carries and its limits

Prose-only.

**Historical image-law derivation.** The archived `ClientLaws` run used `ClientConsts` and targeted `CSpec => []SNP!ProvedLaws`. Its `SNP` instance substituted `SN` into `FlightSurplusNextProof`. The run had 11 obligations:

1. `ClientConsts` gives `SNP!SurplusConsts`.
2. The historical derivation used `SafetyAlways` from LLP 0155 B13 for `SNP!Spec => []SNP!ProvedLaws`.
3. `ClientRefines` of B2 gives `CSpec => SN!Spec`.
4. The two instances have equivalent specifications by definition.
   In the current source, `SN!Spec <=> SNP!Spec` expresses the equivalence
   at temporal level. Value equality does not admit temporal arguments.
   The live and plain joins, the text join and the yield, plain, record
   and text client image lemmas use the same temporal equivalence for
   their instantiated specifications.

An earlier record said that the prover port does not import a theorem
through an `INSTANCE` with substitution. The cause was the missing
hypothesis: without `SurplusConsts`, the `ASSUME` of `FlightSurplusNext`,
step 2 fails on tla-ts 0.0.20 and 0.0.10.

The archived image-law registration pinned the statement and its inputs:

- the goal line and the text of `SNP`, followed by the theorem;
- the text of `ClientConsts`, of `SN`, and of `ProvedLaws`;
- the imports: the module extends only `FlightSurplusClientProof`,
  instances only `FlightSurplusNextProof`, and adds no assumption;
- `ClientRefines` and `SafetyAlways` must be the checked goals of
  their own entries, with the same goal lines.

**Controls.** Four one-edit controls must each make `ClientLaws` fail,
and each does: step 2 without the hypothesis; step 3 without
`ClientRefines`; `rows <- qcr` in `SNP`, so `SNP` differs from `SN`;
and the stronger goal `[](SNP!ProvedLaws /\ qwi = 0)`.

**Not claimed.**

- B5 itself assumes the producer word. The historical B11 case targeted that premise for the long-text return
  composition only. The other producer compositions
  do not get a checked transfer here.
- No source transfer. The link from `FlightSurplusClient` to the pinned
  client is the prose of LLP 0155 B2–B7.
- No liveness, completion, delivery, callback order, EOF, `then` with
  only a reject function, or error case.
- No cutoff and no pass for all arrival orders.

### B6: The layout entry word satisfies the producer certificate

Prose-only. This section describes the historical TLAPS layout-word
run for the row part of the producer map over the core of
[LLP 0179](0179-flight-surplus-item-layout.explainer.md). The every-size
row correspondence remains open.

**The entry word.** `FlightSurplusLayoutWordProof` extends
`FlightSurplusWordProof` and instances `FlightItemLayoutProof` as `LP`,
with `N <- M` and `Width <- ItemWidth`. `ItemWidth(a)` is `PW(a) + 1`
for a record item and `1` for a text item. Entries 1 and 2 are the
start and root model rows. The item entries `3 .. RetStart - 1` follow
the layout. Then come `RetP` return definitions, the writer row `W`
for a writer kind, and `C`. `EntryRow(k)` gives the row of entry `k`:

| Entry | Row |
| --- | --- |
| 1, 2 | `X`, `M0` |
| a text item | `V` with job `ItemOf(k)` |
| a record definition | `T` with ID `DefId(k)` |
| the last entry of a record block | `Y` with job `ItemOf(k)` and the IDs of its definitions |
| a return definition | `T` with ID `RetId(k)` |
| `Writer`, for a writer kind | `W` with references `RetIdSet` |
| `Done` | `C` with `{U}`, or `{}` with no writer |

This is the text of `CRow` of `FlightRecordReturnDemand`, with three
changes: the writer kind is a constant, so one map covers all four
kinds; a record is `a \in Recs`, not the encoding `x \div 100 = a`;
and the IDs `DefId(k)`, the units `Units(k)` and `U` are constants
with natural values.

**Historical theorem statement.** The archived `LayoutWord` run
used these `LayoutWordConsts` premises:

- `ClientConsts`;
- `PW(a) \in Nat` and `PW(a) >= 1` for each record item;
- `RetP \in Nat`, and `RetP = 0` exactly for `"none"` and `"plain"`;
- `U`, each `DefId(k)` and each `Units(k)` are natural numbers;
- `WR = RetIdSet` and `CR` is `{}` for `"none"` and `{U}` otherwise.

The later scalar-record extension changed the live `LayoutWordConsts`
premise. Positive `RetP` now corresponds to a text writer or a record
writer with `RefHasDefs = TRUE`. A scalar-only record uses `RetP = 0`
with `RefHasDefs = FALSE` and still has the writer row and the reference
to it in C.

The theorem targeted `WriterConsts` and the producer invariant on each prefix of length `n` in `0 .. Done`:
`InvOf` holds with the job ordinal `ItAt(n)`, `W` pushed exactly when
`WdAt(n)`, `C` pushed exactly when `DnAt(n)`, and nothing dispatched.
The archived derivation used the prefix invariant to obtain whole-word `Cert` and `WordNext` for in-order idle dispatch. The exported theorem does not assert that
each adjacent prefix is a producer transition. In particular, the
invariant does not pin C-row references to `CR`.

The historical TLAPS run used induction over `n`. `EntryStep` applies one step lemma
of LLP 0178 to each entry: `FreeStep` for start, root model and
definition rows, `ItemStep` for item rows, `WriterStep` and
`CloseStep`. `ItBefore` gives the job ordinal before an item entry
from the layout: the entry before the first entry of item `a` is the
last entry of item `a - 1`. It uses `EStartNat`, `EStartStep`,
`ItemOfBlock` and `Layout` of LLP 0179 through `LP`, with
`LP!LayoutConsts` as a hypothesis. The proof has no `PICK` step.

The archived layout-word registration pinned the constants, the definitions
from `ItemWidth` to `DnAt`, the goal line, `PrefixOK`, and the
definitions of `WordNextOn`, `Cert` and `InvOf` in
`FlightSurplusWordProof`. `ProducerRefines` and `Layout` must be the
goals of their own checked entries.

**Mutants.** Nine one-edit mutants must each make their named theorem
fail, and each does:

- row edits: a text item as `Y`; an owner with no definition
  references; a text job one too high; `W` with the references of `C`;
  the writer entry as a definition (`EntryStep`);
- layout edits: a record block one entry short (`EntryStep`); no `C`
  entry for a writer kind (`Shape`);
- hypothesis edits: a record with no definition (`EntryStep`); return
  definitions for `"plain"` (`Consts`).

A failed proof shows only that the proof uses the edited text.

**The live row link.** The live producer modules do not load in the
pinned prover (LLP 0178 B6). `FlightSurplusEntryRows` holds the layout,
the definition IDs and the row map `EntryRow` over the constants `M`,
`Recs`, `Ret`, `PW`, `RetP`, `U` and `Units`. It has no `RECURSIVE`
operator, so the prover loads it. Its `DefId(k)` counts the record
definitions in `3 .. k`, as the live `DefId` does.
`FlightRecordReturnDemand` instances it as `ER` with:

- `M <- NItems` and `Recs <- {a \in 1 .. NItems : IsRec(a)}`;
- `Ret <- IF RetText THEN "text" ELSE "ref"`;
- `PW <- P`, `RetP <- RetP` and `U <- U`;
- `Units <- LAMBDA k : Len(Chunks(k))`.

It takes `EStart`, `ELast`, `ItemOf`, `RetStart`, `Writer`, `Done`,
`RetId` and `RetIdSet` from `ER`. `DefId(k)` and `CRow(k)` read the
tables `DefIds` and `CRowF` of `ER!DefId` and `ER!EntryRow` on
`1 .. Done`, and `ER` directly elsewhere. So `CRow(k) = ER!EntryRow(k)`
for each `k`, under that substitution, by definition and function
application. The checker does not keep the values of definitions inside
an instance, so the tables make it compute each row once.

`LiveRow` of `FlightSurplusLiveRowProof`: assume `LiveRowConsts`. This
is `LayoutWordConsts` with `DefId(k) = ER!DefId(k)` for each natural
`k`, in place of natural `DefId`. Then `ER!Done = Done`, and
`ER!EntryRow(k) = EntryRow(k)` for each `k` of `1 .. Done`. In the archived derivation, `DefIdNat` related
`LiveRowConsts` to `LayoutWordConsts` via natural IDs. `LiveWord` used
`LayoutWord` to target `WriterConsts` and the producer invariant on prefixes of
`[k \in 1 .. ER!Done |-> ER!EntryRow(k)]`. The historical live-row run discharged all 72 obligations without a `PICK` step.

The archived live-row registration pinned the constants of
`FlightSurplusEntryRows`, `ER` and `LiveRowConsts`, and the statement of
`LiveWord`. `LayoutWord` and `Layout` must be the goals of their own
checked entries. The prover did not load `FlightRecordReturnDemand`,
so the archived runner pinned by text its instance `ER`, its tables and its
definitions of the ten operators above. A changed pin stopped the archived run
before any proof. The pins do not cover downstream consumers such as
`CRows` or the live copies of the row-kind predicates. Their agreement
with the shared operators was inspected and exercised by finite regressions,
not proved here.

Eight one-edit mutants must each make their named theorem fail, and
each does:

- shared row edits: a text item as `Y`; an owner that names its own
  entry; `W` with the references of `C`; a return ID one too low
  (`LiveRow`);
- shared layout and ID edits: a record block one entry short
  (`SameLayout`); `C` after `W` also for `"none"` (`SameDone`); IDs that
  start below zero (`DefIdNat`);
- hypothesis edit: free natural `DefId` in place of the live IDs
  (`LiveRow`).

The `"none"` edit does not change a row of `FlightRecordReturnDemand`.
It tests proof dependence. The historical B6 derivation concerned ID naturality: the producer invariant reads the references of
a `Y` row only to test that they are nonempty.

**Hand steps that remain.**

- `LiveRow` assumes `LiveRowConsts`. In the separate proof projection,
  `ProducerJoined` of `FlightSurplusTextJoinProof` derives
  `J!LiveRowConsts` at step 2. It sets `K` to `Calls`, `WR` to
  `RetIdSet` and `CR` to `ER!CRefs`. The premises include these facts:
  - `P(a)` is natural and `P(a) >= 1` for each record, and
    `U = 2 + PTotal` is natural. The archived B10 derivation targeted both facts
    for symbolic `NItems` and `Recs`;
  - `Len(Chunks(k))` is natural;
  - `RetP` is natural and positive for a text writer. The projection
    uses `RefHasDefs <- (RetP # 0)`. A record writer with `RetP = 0`
    therefore satisfies the width clause of `LiveRowConsts` too.
    The positive-width argument of LLP 0155 B12 has a stronger premise.
- `RECURSIVE PBefore` kept `FlightYieldJobs` out of the prover. B10
  replaces it by a function with the same values and names the three
  assumptions.
- `FlightSurplusPlainRowProof` checks the live `FlightReturnDemand`
  row correspondence under `Ret <- "plain"` and `RetP <- 0`, using
  pinned layout, `CRow`, `CRows` and `Chunks` text. The archived `PlainWord` theorem targeted authored prefixes with no dispatched rows under the live job assumptions and `K \in Nat`. It does not cover live
  submission, transport or dispatch by itself. B12 describes the historical live composition certificate.
- `FlightSurplusNoWriterRowProof` checks the `FlightPublicationBlocks`
  correspondence under `Ret <- "none"` and `RetP <- 0`, including
  the fallback outside the cached row table. It puts `C` at
  `EStart(NItems + 1)` with no references. The archived `NoWriterWord` theorem targeted authored prefixes
with empty dispatch under the live job assumptions. `FlightSurplusNoWriterBlocksProof` then projects the
  live `BlocksSpec` to the flush-core `Spec`. Under the live root and layout assumptions, the historical
`LiveRows` statement related `YWire` to the submitted authored
prefix and `DecRows` to its dispatched prefix. The entry
  units agree with the live chunk counts, and the terminal row is `C`
  with no writer. The historical `FlightSurplusYieldClientProof` run applied that publication certificate and `LiveBinding` to the client. Under
  the live layout assumptions and `Want \in Nat`, the historical `YieldClientLaws` run targeted `SC!SN!Spec` and the ten B13 laws on `CSpec`. The historical derivation used the prefix statements for
`WordNext` and the live read gate for `Idle`. The arbitrary-size
transfer remains open beyond the checked profiles. It does not prove symbolic reachability, liveness or source
  correspondence.
- B6 does not cover the read order of LLP 0178 B5. The historical B6 theorem targeted the producer invariant for the
  entry word. It does not show a
  producer transition, a run or a dispatch of a composition. B7 and B8 record historical TLAPS checks for conditional read order
  and the joined model relation. R-110 records the finite live checks.

The historical full proof run verified these dependencies in their own
entries. Focused runs checked only the selected entries.

### B7: The client reads the entries in push order, each once

TLA tree/l4/flight-wire/FlightEntryTransportLive.tla#Transport
TLA tree/l4/flight-wire/FlightEntryTransportLive.tla#TransportSteps

LLP 0178 B5 needs the read order: the decoder reads the regular entries
in push order, each once, and hint chunks add no entry. This is R1 and
R2 of LLP 0153 B13, with the every-size claim open. B7 records a
historical TLAPS result on the shared transport module. A finite check
shows that the live transport meets the premise of that proof.

**The shared transport.** `FlightEntryTransport` has no `RECURSIVE`
operator, so the pinned prover loads it. It has the constant `RPair`
and the variables `wire`, `rd`, `dec` and `disp`. It holds:

- `Chunks(k)` and `Lead(c)`, and `DRead`, the client read step;
- `Framed(w)`: each chunk of the word `w` is a hint, a single row, a
  pair header or a pair content, with a positive ID. A regular entry
  is a pair exactly when its ID is in `RPair`. A header is followed by
  its content, unless the header ends `w`. A content follows its
  header. Each regular entry has the ID of the regular entry before it
  plus one, and the first has ID 1. `Last(w, n, m)` says that `m` is
  the ID of the last regular entry that starts in `1 .. n`, or 0;
- `Whole(w)`: `w` does not end with a header;
- `ReadOK`: `dec` is `<<1, ..., Len(dec)>>`, and `Len(dec)` is the
  last regular ID in the first `rd` chunks of `wire`;
- `TOK(s, n)`: `wire \o s` is framed and whole, its last regular ID
  is `n`, no regular ID is above `n`, and `ReadOK` holds;
- `TStep(s, s2, n, n2)`: one transport step from the submitted chunks
  `s` and count `n` to `s2` and `n2`. It is a `DRead` step, one hint
  chunk appended to `s`, `Chunks(n + 1)` appended to `s` with
  `n2 = n + 1`, the hand-over of `s` to `wire` with `s2` empty, or a
  step that changes none of `wire`, `rd`, `dec`, `s` and `n`.

**Historical transport run.** `FlightEntryTransportProof` used these statements without a constant hypothesis:

- `TInit`: `TOK(<<>>, 0)` holds when `wire`, `rd` and `dec` are
  empty or zero;
- `TransportStep`: if `TOK(s, n)` holds and the step is
  `TStep(s, s2, n, n2)`, then `TOK(s2, n2)` holds after the step;
- `ReadOrder`: from a framed `wire` with `ReadOK`, one `DRead` step
  keeps `ReadOK`. A hint read leaves `dec` unchanged. Any other read
  appends `Len(dec) + 1` to `dec`, so a misframed pair (row 0) does not
  occur;
- `Dispatched`: if `TOK(s, n)` holds, then `Len(dec) <= n`, and for
  each operator `F` the rows `F(dec[j])` are the first `Len(dec)` rows
  of `F(1), ..., F(n)`.

The archived transport derivation targeted dispatch of a push-order prefix without repeated entries under `TStep`. With
`F <- CRow` this is the read order that LLP 0178 B5 needs. The historical run discharged 472 obligations without a `PICK` step. The proof uses the step
lemmas `AppendHint`, `AppendEntry` and `FramedPrefix` on the chunk
word and the uniqueness of `Last`. It uses no theorem of another module.

**The live text link.** `FlightIteratorHintsFlush` does not load in the
pinned prover: it has `RECURSIVE` operators. `Chunks`, `Lead` and the
body of its `Read` have the same text as in `FlightEntryTransport`.
`Read` adds only `UNCHANGED` of the other variables.
The archived entry-transport registration pinned the three texts in both modules, and
also the framing predicates, the transport steps and the goal. A
changed pin stopped the archived run before any proof.

The live module does not take these operators by `INSTANCE`, as
`FlightRecordReturnDemand` does in B6. Switching to `INSTANCE` would
affect every model that extends `FlightIteratorHintsFlush`, including
the models and mutants covered by seven shell check scripts. The
everystate runner evaluation left some checks inconclusive at its
limits of 5 to 10 minutes.

**The transport step premise.** `FlightEntryTransportLive` extends the
live module. With `NSub`, the number of regular entries in
`wire \o sub`, it checks:

- `Transport`: `TOK(sub, NSub)` holds in each state;
- `TransportSteps`: each step is `TStep(sub, sub', NSub, NSub')`.

The main configuration is the main profile of
`FlightIteratorHintsFlush`. The alternate configuration is its
alternate profile with an accepting writable, direct rows and a
generator gap of two calls. Both use `Spec`. Four one-edit mutants of
the live module each break their named property: a pair split over two
entries (`TransportSteps`); a duplicate start row; a dropped regular
read (alternate); a hint read that appends to `dec` (`Transport`).

**What remains.**

- The transport step premise is checked here at two finite profiles
  of `FlightIteratorHintsFlush`. R-110 records those bounds. B9 records
  a historical TLAPS result for the core `Spec`. The every-size live
  transport claim remains open for Flight.
- The compositions extend the live module, restrict its steps by
  `JobNext`, and add client steps that leave all core `vars` unchanged.
  The finite check does not use the composition constants.
- The historical B8 run concerned the join of `Dispatched` and B6 and the bound
  `n <= reg <= NReg` for each transport state `TOK(sub, n)` of the live
  `Spec`. For a composition, `NReg = Done` is its assumption
  `NReg = QNReg`, a hand step. The live row hypotheses of B6 are still
  by hand.
- No source transfer, no pass for all arrival orders and no cutoff.

**Finite pressure handoff probe.** The R-110 primary configuration
models publication at the flush handoff and lets the client read a
previously published prefix while the next flush runs. This is an
abstract whole-entry interface. It does not enumerate byte offsets
inside a write or host callbacks inside a flush. The guard-preserving
`entry-live-prepend-handoff` mutant reverses the two operands of the
handoff append. The runner isolates `TransportSteps` and detects the
reordered publication.

The standalone probe uses the same primary constants. Expect exit 12
naming `NoPressureHandoffWithUnreadPrefix`. Evidence revision `e63a6101fc91471d5df381a0f254a4dfb08b2c16`.

```sh
pnpm --config.verify-deps-before-run=false --offline exec everystate -workers 1 -config tree/l4/flight-wire/manual-configs/FlightEntryTransportLive.handoff.cfg tree/l4/flight-wire/FlightEntryTransportLive.tla
```

Everystate 0.4.7 reached a pressure stop at state 22 with the first
regular entry still unread and entries 2 and 3 awaiting handoff.
This witnesses the reorder opportunity in the finite model. Runtime
correspondence for additional byte cuts and arbitrary mixed programs
remains open under all-order coverage.

### B8: The dispatched rows are a producer state, with a checked bound

Prose-only. No checker configuration names this rule.


The archived B6 theorem targeted the producer invariant on prefixes
of the live entry word.
The historical B7–B8 checks concerned decoded IDs as a prefix of
submitted entries, including the bound `n ≤ NReg`. Their every-size
transfer is outside the current Flight checked credit.

**The join.** `Bridge` of `FlightSurplusDispatchBridgeProof`: assume
`LiveRowConsts` of B6, `TOK(s, n)` of B7 for some `s` and `n`, and
`n <= ER!Done`. `LW` is the live entry word
`[k \in 1 .. ER!Done |-> ER!EntryRow(k)]`. `DRows` is the row
`ER!EntryRow(dec[j])` of each decoded ID. Then:

- `WriterConsts` holds and `Len(dec) <= n`;
- `DRows` is `SubSeq(LW, 1, Len(dec))`;
- `InvOf(SubSeq(LW, 1, n), ItAt(n), WdAt(n), DnAt(n), DRows)` holds.

The last part is the producer invariant of LLP 0178 with the first `n`
entry rows pushed and `DRows` dispatched. The proof uses `LiveWord` of
B6. It uses `Dispatched` of B7 with `F <- ER!EntryRow`, through an
`INSTANCE` of `FlightEntryTransportProof`. `PrefixOf` gives the prefix
of a word that a row map defines.

**The live core.** `FlightIteratorFlushCore` holds the constants, the
variables, the steps and `Spec` of `FlightIteratorHintsFlush`. It omits
the `RECURSIVE` operators, the instance of `FlightOrdinaryHints`, the
properties and the assumptions, so the pinned prover loads it. Each
paragraph of the core after its `EXTENDS` line was pinned by text to the
live module. The archived check required each paragraph to start a
live line and rejected indentation on the following live line. It also
pinned the `EXTENDS` line and the first live assumption. A changed pin stopped the archived run before any
proof. So `Init`, `Next` and `Spec` of the core have the text of the
live module.

**Historical submitted-bound theorem.** `FlightSubmittedBoundProof` was
checked for every
constant that meets `RegHyp`:

- `BoundAlways`: `Spec => []QInv`. `RegHyp` is the first assumption of
  the live module, `NReg \in Nat /\ NReg >= 1 /\ NRoot \in 1 .. NReg`.
  `QInv` says that `reg` is in `0 .. NReg`, that the queue `rq` holds
  each pair whole, and that no regular entry ID in `rq` or in
  `wire \o sub` is above `reg`. The proof uses no other assumption.
- `SubmittedBound`: assume `RegHyp` and `QInv`. If `TOK(sub, n)` holds,
  then `n <= reg` and `reg <= NReg`.

**The joined statement.** `Joined` of
`FlightSurplusDispatchBridgeProof`: assume `LiveRowConsts`, `RegHyp`
and `NReg = ER!Done`. Then `Spec` of the core implies this in each
state: each `n` with `TOK(sub, n)` gives the producer state of `Bridge`.
The proof uses `BoundAlways`, `SubmittedBound` and `Bridge`. `SameTOK`
shows that the two instances of the transport give the same `TOK`.

The archived dispatch-bridge registration pinned the statements of `LiveWord`,
`Dispatched`, `SubmittedBound` and `Joined`. It also pinned the premises
and live texts of the entries of B6, B7 and the bound. `LiveRow`,
`TransportStep` and `BoundAlways` must be the goals of their own
checked entries. The historical run discharged 96 bridge obligations and 236 bound obligations. Neither has a `PICK` step.

**Mutants.** Nineteen one-edit mutants must each make their named
theorem fail, and each does:

- bound, live step edits: a push past `NReg`; a root row past `NRoot`;
  the next entry queued with a skipped ID; a hint chunk as a regular
  row; a pair split over two regular entries (`StepQ`);
- bound, hypothesis and statement edits: `RegHyp` without the `NRoot`
  bound (`StepQ`); every queued entry submitted, `n = reg`, and a
  transport state with no last regular ID (`SubmittedBound`);
- bridge, premise edits: no bound `n <= ER!Done`; no `LiveRowConsts`;
  only the read point `ReadOK` in place of `TOK` (`Bridge`);
- bridge, statement edits: the rows of the next IDs; every submitted
  entry read (`Bridge`); a prefix past the end of the word (`PrefixOf`);
- bridge, dependence edits: the proof without `Dispatched` or without
  `LiveWord` (`Bridge`);
- joined edits: no `NReg = ER!Done`; `NReg = ER!Done + 1`; the proof
  without `SubmittedBound` (`Joined`).

The three edits that remove a fact from a proof test proof dependence,
not an actual violation. A failed proof shows only that the proof uses
the edited text.

**What remains.**

- The archived `Joined` statement used `TOK(sub, n)` as a premise. The historical B9 derivation targeted `TOK(sub, NSub)` and uniqueness of that index in the text-pinned core. R-110 limits current transport credit to its two finite profiles.
- `LiveRowConsts` under the live substitution is by hand, as in B6.
- `NReg = ER!Done` is by hand. In `FlightRecordReturnDemand` it is the
  assumption `NReg = QNReg`, with `QNReg == Done` and
  `Done == ER!Done`. That `ER` is a substituted instance, so the
  transfer also uses the live substitution from B6. The prover does
  not load that module.
- The transfer of `BoundAlways` to a composition is by hand. `DInit` of
  `FlightRecordReturnDemand` implies `Init`, and each step of `DNext` is
  a `Next` step or keeps `vars`. So each step meets `[Next]_vars`.
- The core covers `Spec`, not `FairSpec`.
- No source transfer, no pass for all arrival orders and no cutoff.

### B9: Historical check of the live-count transport relation

<a id="b9-every-live-state-is-a-transport-state-with-the-live-count"></a>

Prose-only. No checker configuration names this rule.


B7 and B9 record the historical TLAPS read-order and transport-step
results for the core of B8. R-110 records the two finite transport
profiles. The every-size extension remains open beyond the checked profiles.

**The live count.** `NSub` is the count of the live module
`FlightEntryTransportLive`: `Len(RIds(wire \o sub))`. `RIds` is the
live operator of `FlightIteratorHintsFlush`. It selects the chunks
with the tag `"R"` or `"P"` by `SelectSeq`. `RIds` is not `RECURSIVE`,
so `FlightTransportBindingProof` holds the same text. The prover reduces
`SelectSeq` of an `Append`, so `RCountAppend` gives the count after one
chunk: one more for a chunk that starts a regular entry, the same for
a hint or a content.

**The invariant.** `BInv` of `FlightTransportBindingProof` says:

- `TOK(sub, NSub)` holds;
- `RqOK(rq, NSub, reg)`: `rq` holds the entries `NSub + 1 .. reg`, in
  order. It has no hint chunk. Each entry is a pair exactly when it is
  in `RPair`. A header is followed by its content, and a content
  follows its header. Each chunk that starts an entry has the ID after
  the ID of the chunk before it. An empty `rq` gives `NSub = reg`;
- the hint queue `hq` holds positive IDs and `pc` is positive;
- with no running flush, `sub` is empty.

`QPush` shows that a pushed entry joins the end of `rq`. `QPop` shows
that the regular loop takes `Chunks(NSub + 1)` from the head of `rq`,
and that the rest holds `NSub + 2 .. reg`.

**The theorems.** The proof uses no assumption of the live module.

- `StepB`: from `BInv`, each `[Next]_vars` step is
  `TStep(sub, sub', NSub, NSub')` and keeps `BInv`. A queued entry keeps
  `NSub`. A hint entry is a hint transport step. A regular entry is
  `Chunks(NSub + 1)` submitted, and `NSub' = NSub + 1`. `End` hands
  `sub` to `wire`. `Read` is `DRead`. `Begin` keeps the empty `sub`.
  Each other step keeps `wire`, `rd`, `dec` and `sub`.
- The historical `LiveBinding` theorem related `Spec` to `TOK` and
  `TStep`. [R-110](0090-flight.explainer.md#r-110) records the current
  `Transport` and `TransportSteps` checks at the two finite live profiles.
- `SubmittedIndex`: under `BInv`, each `n` with `TOK(sub, n)` is
  `NSub`. The historical statement identified the B8 submitted index with the live count.

**Historical live join.** Under `LiveRowConsts`, `RegHyp` and `NReg = ER!Done`, the archived `LiveJoined` run targeted the following invariant of the core:
`InvOf(SubSeq(LW, 1, NSub), ItAt(NSub), WdAt(NSub), DnAt(NSub), DRows)`.
The first `NSub` live entry rows are the pushed word, and the rows of
the decoded IDs are the dispatched word. The historical join applied `Joined` of B8 to `LiveBinding` and used `SameSpec` to identify the two core instances.

The archived transport-binding registration pinned `RIds` to `FlightIteratorHintsFlush`,
and `NSub`, `Transport` and `TransportSteps` to
`FlightEntryTransportLive`. It pinned the core paragraphs and live texts
of B8 and the premises of B7. It pinned the statements of `LiveBinding`,
`SubmittedIndex`, and of `TInit` and `LastUnique` of B7.
`TransportStep` must be the goal of its own checked entry.
The archived live-join registration pinned the statement of `LiveJoined` and
the premises and live texts of B8 and of the binding. `Bridge` and
`LiveBinding` must be the goals of their own checked entries. The
archived run discharged 516 binding obligations and 14 join obligations.
Neither has a `PICK` step.

**Mutants.** Seventeen one-edit mutants must each make their named
theorem fail, and each does:

- binding, live step edits: the next entry queued with a skipped ID;
  `reg` up by two for one entry (`QueueB`); a pair split over two
  regular entries; a hint chunk as a regular row; a regular row read
  with no ID appended; `sub` kept after the hand-over (`StepB`);
- binding, statement edits: `NSub` that also counts `rq` (`QueueB`);
  `NSub` one high (`InitB`); an index one high (`SubmittedIndex`); a
  queue from entry 1 in `BInv`; `BInv` with no empty `sub` between
  flushes (`StepB`);
- binding, dependence edits: the proof without `TransportStep`
  (`KeepB`) or without `RCountAppend` (`StepB`);
- live join edits: one pushed row more than `NSub`; no
  `NReg = ER!Done`; the proof without `LiveBinding` or without `Joined`
  (`LiveJoined`).

The four edits that remove a fact from a proof test proof dependence,
not an actual violation.

**Projection from the text composition.** `FlightSurplusTextProjectionProof`
copies the dependency slice from `FlightRecordReturnDemand` and
`FlightSurplusTextReturn`, including the actual surplus client instance
and both variable frames. It uses the pinned flush core in place of
`FlightIteratorHintsFlush`. Neither the recursive byte scans nor the
recursive split relation is needed for this projection.

The archived `DemandInit` and `DemandStep` theorems targeted
`DInit => Init` and `DNext => [Next]_vars`, respectively. In the text composition the lifted job action
implies `Next`. A surplus-client action leaves `dvars` unchanged, and
stuttering on `zvars` also leaves `vars` unchanged. `TextCore` therefore
was checked historically for `CSpec => Spec`. The historical
`TextBinding` theorem applied `LiveBinding` to text `CSpec`. Its
statement did not require a finite profile or text-only constant.
The general live transfer remains open beyond the checked profiles.

The archived `LiveDone` derivation took the live record/text assumption
`NReg = QNReg /\ RPair = QRPair` as a hypothesis and targeted
`NReg = ER!Done` using the actual layout instance. The archived `LiveUnits` case addressed
the units premise for that instance because `Chunks(k)` has length one
or two. The archive pinned the complete copied declarations, the live
inheritance chain, and the count assumption. The controls drop demand
initialization, the job's `Next` conjunct, or a frame on demand consume,
surplus-client steps or composition stuttering. Other controls remove
the use of `LiveBinding`, shift the count, or require singleton units.

**What remains.**

- Identifying the slice with the live definitions is by text and by
  hand. In the projection, `ProducerJoined` derives `J!LiveRowConsts`
  and `J!BP!RegHyp` and applies the join. It does not load the
  recursive live modules.
- `TextBinding` does not check the record surplus client's `CSpec`.
- The core covers `Spec`, not `FairSpec`. B9 gives no liveness.
- No source transfer, no pass for all arrival orders and no cutoff. The two
  finite profiles of B7 are regression checks, not a cutoff.

### B10: Record widths and the writer row ID of the live jobs

Prose-only. No checker configuration names this rule. The archived proof run is historical evidence for the symbolic
obligations. B10 claims no cutoff.

B6 needs two facts about the constants of `FlightYieldJobs` under the
live substitution of `ER`: each record item has a positive natural
count `P(a)` of long fields, and `U = 2 + PTotal` is natural. The archived B10 derivation treated `NItems` and `Recs` symbolically.

**The live change.** `FlightYieldJobs` defined `PBefore` as a
`RECURSIVE` operator, and the pinned prover does not load such a
module. It now has:

- `PBeforeF[i \in 1 .. NItems + 1]`: `0` for `i <= 1`, else
  `PBeforeF[i - 1] + P(i - 1)`;
- `PBefore(i)`: `0` for `i <= 1`, else `PBeforeF` at `i`, with `i`
  clamped to `NItems + 1`.

The clamp keeps the former domain. The live models read `PBefore` up
to `NItems + 2`. The three assumptions have the names `JobCount`,
`JobRecs` and `JobOnce`. Their text did not change.

**Historical theorem.** The archived `YieldJobs` derivation of `FlightYieldJobsProof` used `JobsHyp`, the conjunction of the three assumptions, as the premise for the following `JobLaws` obligations:

- `PBefore(i) = IF i <= 1 THEN 0 ELSE PBefore(i - 1) + P(i - 1)` for
  each integer `i`. This is the equation of the former `RECURSIVE`
  operator. The hand induction on `i` explains the intended uniqueness of a solution and preservation of `PBefore` on the integers. The general transfer remains open.
- `PBefore(i)` is natural for each integer `i`;
- `NItems` is natural and `RecItems` is a subset of `1 .. NItems`;
- `P(a)` is natural and `P(a) >= 1` for each `a` of `RecItems`;
- `U` is natural and `U >= 2`.

`RecItems` is `{a \in 1 .. NItems : IsRec(a)}`, and `U` is
`2 + PTotal`. These are the `Recs` and `U` that
`FlightRecordReturnDemand` passes to `ER`, with `PW <- P`. Under the proposed substitution, the relevant obligations of `LiveRowConsts` are
`\A a \in Recs : PW(a) \in Nat /\ PW(a) >= 1` and `U \in Nat`. The archived `JobsHold` derivation targeted `JobsHyp` under the three live assumptions.

The archived derivation reused the approach of `FlightItemLayoutProof`.
`SolExists` used induction for a solution on `1 .. n + 1`,
`PBeforeFix` targeted the equation of `PBeforeF`, and `PPast` used
`JobRecs` for the zero values of `P(i)` past `NItems` needed by the
clamp. The historical run discharged all 154 obligations without a
`PICK` step. The finite agreement below records the checked instances.

The archived yield-jobs registration staged `FlightYieldJobs` unchanged.
It required its three assumptions in order, with their exact text, and the
definition `IsRec` after the last one. It pinned the definitions of
`RecItems` and `U` in the proof, and `JobsHold`. The prover did not
load `FlightRecordReturnDemand`, so the archived runner pinned by text its
`U == 2 + PTotal` and the `Recs`, `PW` and `U` parts of its instance
`ER`. A changed pin, an extra assumption on its own line, or a
continued pinned assumption stopped the run before any proof.
The text guard is not a general parser for module assumptions.

**Historical controls.** In the archived TLAPS run, eleven one-edit mutants each failed
their named theorem:

- live edits: no clamp, or a clamp to `NItems` (`PBeforeAt`); the
  function on `1 .. NItems`, or the count of item `i` in place of item
  `i - 1` (`PBeforeFix`); one field for each item that is not a record
  (`PPast`); an assumption that admits a record with no long field
  (`JobsHold`);
- hypothesis edits: no lower bound on the field count (`PNat`); no
  item range (`PPast`);
- statement edits: two fields for each record; `U >= 3` (`YieldJobs`);
- dependence edit: the proof without `PNat` (`YieldJobs`).

The dependence edit tests proof dependence, not an actual violation.

**Finite agreement.** For 373 profiles of `NItems` and `Recs`, the
model checker evaluated the new `PBefore` and a copy of the former
`RECURSIVE` operator at each `i` of `-2 .. NItems + 4`. They agreed at
each profile. The profiles are all `NItems` of `1 .. 4` with zero to
two fields for each item, `NItems = 5` with zero, one or three fields
for each item, and each `Recs` set that a configuration or script of
the repository names, at each `NItems` of `1 .. 5` that admits it. A
control that adds one to `PBefore` fails.

**Finite regressions.** 28 modules depend on `FlightYieldJobs`. Their
finite checks were compared with the base commit in bounded batches,
with the same verdicts and distinct state counts:

- `pnpm check`: the 36 models of these modules and their 204 mutants,
  including the 3 deep models and the 6 deep mutants;
- `pnpm flight record-return`: the quick record section (99 cases)
  and the quick text section (56 cases), and the deep cases `fair` and
  `resplit-short`.

These runs were not made and stay unverified: the deep record cases
`two-records`, `split-refines-two`, `split-fair` and `split-service`;
the deep text cases `text-two-records` and `text-fair`; and the
scripts `pnpm flight yield-return`, `pnpm flight return-split`
and `pnpm flight yield-induction`. The last three have no case
selection. Their models are checked above, and the agreement of
`PBefore` covers their profiles.

**What remains.**

- The historical B9 check targeted natural `Len(Chunks(k))` and the consequence
  `NReg = ER!Done` of the live count assumption. In the projected
  product, `ProducerJoined` also derives the `DefId` equality for all
  natural indices. The separate scalar case uses `ScalarJoined` with
  `RetP = 0` and `~RetText`. These results depend on the projection
  matching the live definitions.
- `FlightReturnDemand`, `FlightReturnCertificate` and
  `FlightRecordReturnCertificate` also define `U == 2 + PTotal`. Only
  the definition in `FlightRecordReturnDemand` was pinned.
- No source transfer, no pass for all arrival orders and no cutoff.

### B11: From the audited text prefix to the live surplus client

Prose-only. The source explanation uses the projected `CSpec` of
`FlightSurplusTextProjectionProof`, whose live definitions and transport
core were pinned by B8–B10. The inherited job assumptions are `JobCount`,
`JobRecs` and `JobOnce`. `TextClientHyp` requires `RetText`, `RetP = 1`,
natural `Calls`, `NReg = QNReg`, `RPair = QRPair` and `NRoot = 2`.
The live text instance uses `WriterKind = "text"` and `CWitness = "off"`.
The live relation also assumes `Want = 0`. The surplus projection does
not use that bound.

`TextDispatchInput` takes the exact `CLift(JobNext)` action with a
one-entry increase in the decoder's regular row count. Its state
hypotheses are `TextInv` on both sides and `TR!TOK(sub, NSub)` before the
action. Only a transport read can make this change. The read leaves
`wire` and `sub` unchanged, so both certificates are prefixes of the
same submitted word. The post-prefix bounds the new row, and the
pre-prefix selects the next certified row. The certificate gives its
type, ordinal and writer/terminal reference conditions. The read
advances `rd`, so `CLift` supplies `SC!Idle` and the exact
`SC!DispatchStep`. Together these give the input of B1. No additional
word premise is assumed on the live action.

`TextClientStep` sends a dispatch to that input, a client-only action to
the corresponding client action, and the other producer or transport
actions and stutters to stutter on the client projection. `TextClientSpec`
uses `TextJoined` and `TextBinding` to supply the certificate hypotheses
on the behavior. The historical `TextClientLaws` run used the client refinement and B5 to target `SC!SN!Spec` and the ten live `MappedLaws` under those hypotheses.

The symbolic run is historical. No cutoff establishes the arbitrary-size text transfer. The two finite text configurations and
their controls are regressions. This proof does not show that any
schedule or witness is reachable, that React supplies the model
behaviors, or that they complete fairly. It gives no pass for all arrival orders.

### B12: The live plain return has certified prefixes

Prose-only. No checker configuration names this rule.


**cutoff argument first.** Deleting an item or a field changes subsequent entry
positions, definition IDs, or the writer ID. A smaller flush can also
change which chunks fall on either side of a pressure cut. There is no
known violation-preserving reduction for these concrete rows and steps.
The symbolic run on tla-ts 0.0.20 is historical evidence for this open transfer.

**Core projection.** `PlainCore` of `FlightSurplusPlainCompositionProof`
projects `CSpec` of `FlightSurplusReturn` onto the pinned flush core
`Spec`. The lift of `JobNext` retains core `Next`. Client-only
actions and product stutters leave all core variables unchanged.
`PlainBinding` uses B9 to obtain the transport state and step with
the live submitted count `NSub`. The archived registration pinned the layout, rows,
initialization, job restriction, and exact product actions by text.

**Historical join.** `PlainJoined` used the live job assumptions
`JobCount`, `JobRecs` and `JobOnce`, the product's natural `Calls`,
and the demand assumptions `NRoot = 2` and
`NReg = RetNReg /\ RPair = RetRPair`. The historical B8 bound on `NSub` by `Done` enabled the archived
application of `PlainWord` at that count. In the archived join, `Dispatched` related `CRows(dec)` to the
submitted prefix, and `PlainSubmittedIds` targeted IDs `1 .. NSub` in
order. The proposed live comparison uses `CRows(RIds(wire \o sub))`
as the submitted word.

**Plain client safety.** `FlightSurplusPlainClientProof` uses that
certificate and its post-state prefix to derive `WordNext` when a
live read appends a decoded row. The pinned read gate supplies
`Idle`. The archived `PlainClientLaws` run applied B5 to target `SC!SN!Spec` and the ten B13 mapped safety laws, with the live plain hypotheses including `Want = 0`. This does not include `ExcludeWitness` or prove
symbolic reachability, source transfer, completion, liveness, a cutoff
argument or a pass for all arrival orders.

<a id="b13"></a>
### B13: Compare controller observations at each dispatch and read

TLA tree/l4/flight-wire/TraceSurplusSource.tla#Controller

Use [LLP 0178 B8](0178-flight-surplus-producer-word.explainer.md#b8).
Sample one byte before each row completes. The partial row adds
no dispatch and no new answer. With demand at the root, count
answered items by the layout's last entry for each prior complete
job. With demand after EOF, require zero answers at every partial
row, including cuts after the last item. Compare the controller's
write index, buffer length and closed flag at model enqueue and
close entry. At each next call also compare the reader index.
The public answers and their own value fields must match a fresh
stock client. These samples check the selected operations. They
leave internal parser stutters, the full simulation relation and
general progress open. The historical B13 safety laws refer to
LLP 0155 B13.

## Sources

- OBSERVED B13, `Source packages/react-client/src/ReactFlightClient.js:4096@bd1b10d8245d`.
- OBSERVED B13, `Source packages/react-client/src/ReactFlightClient.js:6189@bd1b10d8245d`.

The sources are those of LLP 0155. This LLP cites no new upstream line.

## Invariants

Prose-only. The historical B2 derivation targeted `ClientInv` in `CSpec` and the image of those states under `SN` in `FlightSurplusNext`. The every-size transfer remains open.

## Model

`FlightSurplusClientProof` extends the live module `FlightSurplusClient`
and states the premise of B1, the invariant and the proof of B2. It has
no checker configuration. `FlightSurplusClient` instances the live
module `FlightSurplusNext` as `SN`. `FlightSurplusClientLaws` extends
`FlightSurplusClientProof`, instances `FlightSurplusNextProof` as `SNP`
and holds the proof of B5. `FlightSurplusLayoutWordProof` extends
`FlightSurplusWordProof` of LLP 0178, instances `FlightItemLayoutProof`
of LLP 0179 as `LP`, and holds the proof of B6.
`FlightSurplusEntryRows` is the live row map of B6, and
`FlightRecordReturnDemand` instances it. `FlightSurplusLiveRowProof`
extends `FlightSurplusLayoutWordProof`, instances
`FlightSurplusEntryRows` as `ER` and holds the live row link of B6.
`FlightEntryTransport` is the shared transport of B7 and
`FlightEntryTransportProof` extends it and holds the proof of B7.
`FlightEntryTransportLive` extends `FlightIteratorHintsFlush`, instances
`FlightEntryTransport` as `TR` and has the two checked properties of B7.
`FlightIteratorFlushCore` is the pinned core of the live module of B8.
`FlightSubmittedBoundProof` extends it, instances `FlightEntryTransport`
as `TR` and holds the bound of B8. `FlightSurplusDispatchBridgeProof`
extends `FlightSurplusLiveRowProof`, instances
`FlightEntryTransportProof` as `TR` and `FlightSubmittedBoundProof` as
`BP`, and holds the join of B8. `FlightTransportBindingProof` extends
the core, instances `FlightEntryTransportProof` as `TR` and holds the
binding of B9. `FlightSurplusLiveJoinProof` extends
`FlightSurplusDispatchBridgeProof`, instances
`FlightTransportBindingProof` as `LB`, and holds the live join of B9.
`FlightYieldJobsProof` extends the live module `FlightYieldJobs` and
holds the proof of B10. `FlightSurplusTextClientProof` extends the audited
text join and applies the B5 client laws under the live text substitution.
`FlightSurplusPlainCompositionProof` uses the plain row interface, B8
and B9 for the distinct B12 claims.

## Rulings

No ruling is added or changed. No cutoff and no pass for all arrival orders.

## Verification and completion

### Replaying the Flight proof modules

Run `nix shell nixpkgs#z3 -c pnpm exec node scripts/check/acceptance/flight-proofs.mjs`
from a source checkout with dependencies installed. This optional check
uses the pinned tla-ts 0.0.22 proof manager in a fresh directory per
module. It disables fingerprint reuse, rejects missing and omitted
proofs and compares the discharged count against both the summary and
the expected inventory. A repeated theorem can replace another with
the same number of obligations. A digest binds the statements and their
hypotheses to the 26 reviewed proof sources and eight local dependencies.
The replay snapshots these files before checking the digest and stages
only those snapshots. The proof process uses the bundled standard
library. Finding native `tlapm` on the inherited PATH can substitute its
library before checking any theorem. Resolve the Z3 executable first,
then give the proof process only the system shell path and the resolved
solver path. This also keeps the cache local to the staged module and
excludes inherited solver and flattening overrides. Review changes to their text, including comments,
before updating the digest. A source-only dependency such as
`FlightIteratorFlushCore` contributes no obligations. The 25 modules
ending in `Proof` and `FlightSurplusClientLaws` together discharge
6,749 obligations. The same sources also discharged 6,749 with the
historical tla-ts 0.0.20 prover.

The following eleven modules failed a separate experiment with native
TLAPM 1.4.5. Its logs reported unavailable `isabelle-process`, exhausted
backend attempts and, where indicated, missing LS4. That executable
does not reproduce the in-process prover used for the recorded checks.
Each row gives the successful discharge count on the current source using
both versions of the in-process proof manager.

| Module | Native run also reported missing LS4 | Discharged |
| --- | --- | ---: |
| FlightEntryTransportProof | No | 472 |
| FlightItemLayoutProof | No | 155 |
| FlightSubmittedBoundProof | Yes | 236 |
| FlightSurplusClientProof | Yes | 1,402 |
| FlightSurplusDispatchBridgeProof | Yes | 96 |
| FlightSurplusLayoutWordProof | No | 443 |
| FlightSurplusLiveJoinProof | Yes | 14 |
| FlightSurplusNextProof | Yes | 1,236 |
| FlightSurplusNoWriterBlocksProof | Yes | 239 |
| FlightSurplusPlainClientProof | Yes | 151 |
| FlightSurplusPlainCompositionProof | Yes | 136 |

The bundled SMT solver in 0.0.22 raised an internal instantiation-set
error on the no-writer blocks, plain client, record client, text client,
text join and yield client proofs. For those six modules the command selects external
Z3 for SMT work. The 0.0.22 external solver interface accepts an
output line beginning with `unsat` even after a nonzero exit. The replay
forwards only an exact solver response from a successful process.
The raw bytes must match the answer with at most one trailing LF.
Shell command substitution alone can erase a NUL in a malformed solver answer
and turn it into `unsat`. A conflicting result or additional diagnostic
invalidates the entire staged check, as does a nonzero solver exit.
The stage retains a failure marker across later successful calls.
Otherwise a broken solver can leave an unedited obligation unproved
and give a negative control false credit. A wall-clock timeout disqualifies the stage.
Each external query and its diagnostic repeat have a 30-second
wall-clock ceiling. A four-second ceiling interrupted the diagnostic
repeat for the unmodified no-writer blocks proof during concurrent
checks. The Z3 work limit remains 1,000,000 units on both original
and edited inputs. An `unknown` still permits fallback.
Repeat that query with Z3 statistics. The repeat must return
`unknown` with one of the observed reasons `canceled`, `push canceled`
or `max. resource limit exceeded` and exactly one integer `rlimit-count`
of at least 1,000,000. Check every statistic as a number. Count all
work-limit fields, including decimal repeats, before accepting the
single integer. Any other response disqualifies the stage. The
positive proof must discharge every obligation at that same budget.
The control measures loss of provability under these settings and
does not establish that the edited statement is false.
The other 20 use the bundled solver. The replay leaves
the hypotheses and theorem statements intact. A solver exception, a
successful parse or a summary alone cannot supply a positive result.

Running `node scripts/check-proofs.mjs --jobs 3` with the scripts and
tree at `1c5e5190a1803536e91f525b0ebb96a86a0916fa` and its pinned
tla-ts 0.0.20 reproduced all 225 registered checks. The 26 positive
runs discharged 6,749 obligations with no missing or omitted proofs.
Each of the 199 edits failed in its registered theorem. This run uses
the original runner and its own registrations, including its checks
on the exact text of imported definitions.

At `4096a65c` the archived runner rejected a changed comment in
`FlightPublicationBlocks` before proving anything. The executable block
definitions were unchanged. Replaying the current proofs checks their
own hypotheses. The two record products have different state transitions.

- `FlightSurplusRecordReturn` now assumes only `~RetText` locally and
  sets `RefHasDefs` to `RetP > 0`. The comment above `RecordJoined` in
  `FlightSurplusRecordJoinProof` describes the former positive-width
  assumptions. Applying that argument still requires `RetP >= 1`.
- `FlightSurplusScalarRecordProof` uses the `ScalarSpec` product of
  `FlightSurplusScalarRecordReturn`, with `RetP = 0` and
  `RefHasDefs = FALSE`. Its `DNext` updates the auxiliary demand client
  even when `Want = 0`. For instance, decoding definition 2 adds 2 to
  `chk` in the manual scalar profile. At the same width and inputs,
  `FlightSurplusRecordReturn` freezes `chk` with the other demand
  variables in `CLift(JobNext)`. The two products therefore differ on
  the full state. The scalar theorem supplies no projection between
  them. The inline record case of [LLP 0155 B18](0155-flight-iterator-surplus-next.explainer.md#b18-checked-bound-for-a-completed-program-across-the-return-writers)
  has separate finite evidence for the owed program.

**Finite comparison of the record products.** With everystate 0.4.13,
use `-workers 1 -dump dot` on `FlightSurplusScalarRecordReturn` with
`manual-configs/FlightSurplusScalarRecordReturn.cfg`. For
`FlightSurplusRecordReturn` use the same constants and
`SurplusRefines`, change `ScalarSpec` to `CSpec` and replace the
`ScalarTerminal` invariant with `WriterObjectMade`. Both runs passed.
Drop only `cl`, `cw`, `cr`, `alloc`, `chk`, `cbad`, `wst` and `tobj`
from each state label, compare records by field and sets by membership,
and retain sequence order. In each graph, every projected label still
identified a unique state. The initial label, 38,006 distinct labels
and 86,154 distinct ordered pairs of adjacent labels agreed exactly.
The discarded variables took five distinct joint values in the scalar
product and one in the frozen product. This comparison covers the
manual profile without owed calls or fairness.

Neither proof establishes transfer to the production renderer.

The 26 registrations at `1c5e5190` define 199 proof controls. For the
current-source cross-check, each named edit matched once in its target
file. Each run used a separate copy of the registered dependencies,
tla-ts 0.0.20 with fingerprints disabled and the line range of the
named theorem in the edited source. All 199 produced at least one
unproved obligation within that theorem. A failed backend attempt
followed by a successful proof of the same obligation does not qualify.
Toolbox mode can exit successfully on an unproved goal, so the audit
also checked the final diagnostic against the target module and source
range. These controls establish proof sensitivity to the edits. They
do not establish runtime reachability of each edited behavior.

### Current proof controls

Run the positive replay and all negative controls in a source checkout.

```sh
nix shell nixpkgs#z3 -c pnpm exec node scripts/check/acceptance/flight-proofs.mjs --controls
```

The current tree carries the 199 edits as data in
`scripts/data/flight-proof-controls.json`. The dependency lists, control
names, target files, theorem names and literal replacements come from
the 26 `tree/l4/flight-wire/*.proofs.mjs` registrations at
`1c5e5190a1803536e91f525b0ebb96a86a0916fa`. The replay reads current
proofs and dependencies from the same reviewed snapshot as the positive
checks. Before staging edits it checks a digest of the parsed registry.
Counting 199 distinct names alone would allow one edit to be replaced
with another under its original name. Compare any change to the edits
and dependency lists against the archived registrations before updating
the digest. Replay needs neither the old Git objects nor the old proof manager.

Each edit must match exactly once. The runner stages that edit in a
separate directory with its registered dependencies. It recomputes the
target theorem's inclusive line range after the edit, ending before the
next theorem header or at the end of the module. Six checks can run
concurrently. Each invokes tla-ts 0.0.22 on one thread with
`tlapm --strict --nofp --toolbox START END` and the same
solver selection as the positive proof. Only exit 10 with a final
`Could not prove or check` diagnostic in the selected module and range
counts. An unconfirmed external result invalidates the entire stage. In the unedited ProducerJoined example,
returning `timeout` on each call left line 55 unproved. The registered
reference edit with Z3 instead failed at line 45. Missing proofs, a failed prover attempt followed by a discharge,
a parse error or a failure in a different theorem give no credit.

On the reviewed snapshot with Z3 5.4.1 for the five external modules,
the 26 unedited proofs discharged 6,749 obligations. All 199 edits left
an obligation unproved in the designated theorem. Comparing the archived
registrations with the retained controls gave identical staged contents
and target ranges for all 199. This result measures proof sensitivity.
It establishes neither that each changed theorem is false nor that the
production system reaches a corresponding state.

### Source correspondence and earlier runs

At bd1b10d8245d, `pnpm flight surplus-source` checks 120 programs. Omitting a controller call, changing either reentrant write cursor inserting a partial-row dispatch or inventing a pre-demand answer violates `Controller`. These are R-129 observations.

The retired proof runner and its registrations are archived in commit
`61d552ef15b168513c66ada626cb01ae0f646449`. Invoking
`pnpm --offline check:proofs --only FlightSurplusClientProof` there
stops during registration validation. The no-writer blocks registration
imports an exact-text pin that includes the former layout comment in
`FlightPublicationBlocks`. The runner validates registrations for all
entries before it launches any selected proof.

The earlier archive `a61a888d2dc18c4ac87d41a54f8e58c688742aa0` reproduces
the layout, producer word and image-law results with tla-ts 0.0.20:

```sh
pnpm --offline check:proofs --jobs 6 --only FlightItemLayoutProof \
  --only FlightSurplusWordProof --only FlightSurplusClientLaws
```

1. **Historical client proof run.** The archived proof run invoked the prover
   on a copy of `FlightSurplusClientProof`, `FlightSurplusClient`
   and `FlightSurplusNext`. The run on tla-ts 0.0.20 discharged all 1397 obligations, with no missing or omitted proof
   (2026-12-10). tla-ts 0.0.10, the former pin, gave the same result.
   The script allows the one `INSTANCE` of `FlightSurplusClient`,
   because the entry names `FlightSurplusNext` and that module is staged
   beside it. The proof uses no `PICK` step:
   the summary of the port counts one extra obligation for each `PICK`,
   and the script needs the two counts to agree. A probe on 0.0.20
   still shows this.
2. **Mutants.** The 13 mutants of B3 each break their named theorem.
3. **Regression.** The archived B13 run also recorded the ten mutant detections. The 16
   surplus composition models of LLP 0155 B11–B17 and their 80 mutants
   pass with the named `IsItemRow` test.
4. **Laws on the image.** The historical proof run discharged the 11
   obligations of `ClientLaws` of B5, and its four controls fail. On
   2026-12-10, the five-item runs used tla-ts 0.0.20 and 0.0.10
   with `--jobs 4`.
5. **Layout entry word.** The historical proof run discharged the 443
   obligations of `FlightSurplusLayoutWordProof` of B6, and its nine
   mutants fail. On 2026-12-10, the ten-item runs used tla-ts 0.0.20
   and 0.0.10 with `--jobs 4`.
6. **Live row link.** The historical proof run discharged the 72 obligations of
   `FlightSurplusLiveRowProof` of B6, and its eight mutants fail. On
   2026-12-10, the nine-item run used tla-ts 0.0.20
   with `--jobs 4`. The finite checks of the live module did not change:
   the quick record and text sections of
   `pnpm flight record-return` (99 and 56 cases) and the 12 models
   and 61 mutants of `pnpm check` that depend on
   `FlightRecordReturnDemand` gave the same verdicts and state counts as
   at the base commit. The deep cases were not run. The quick record
   section and the `FlightSurplusRecordReturn` model used the tables.

7. **Read order.** The historical proof run discharged the 472 obligations of
   `FlightEntryTransportProof` of B7, and its nine mutants fail. On
   2026-12-10, the ten-item run used tla-ts 0.0.20
   with `--jobs 4`. `pnpm check` passes the two configurations of
   `FlightEntryTransportLive` (795 and 145 distinct states) and its
   four mutants. The live modules did not change,
   so their finite checks were not run again.
8. **Join and bound.** The historical proof run discharged the 236 obligations
   of `FlightSubmittedBoundProof` and the 96 obligations of
   `FlightSurplusDispatchBridgeProof` of B8, and their 19 mutants fail.
   On 2026-12-10, tla-ts 0.0.20 ran nine bound items with `--jobs 4`
   and twelve bridge items with `--jobs 2`.
   A run
   with an edited live paragraph, an edited core paragraph, or an
   indented line after a pinned paragraph stopped before any proof. The
   live modules did not change, so their finite checks were not run
   again.
9. **Live binding.** The historical proof run discharged the 516 obligations
   of `FlightTransportBindingProof` and the 14 obligations of
   `FlightSurplusLiveJoinProof` of B9, and their 17 mutants fail.
   On 2026-12-10, tla-ts 0.0.20 ran the 14 binding items and the five
   join items, both with `--jobs 1`. A binding mutant also ran alone.
   A full proof run covered 123 items with
   `--jobs 4`. A run with an edited live `RIds`, `NSub`, `Transport` or
   `TransportSteps` stopped before any proof. The live modules did not
   change in that check. The archived text projection run discharged 19 obligations and detected its eight proof controls on tla-ts 0.0.20. Both existing
   `FlightSurplusTextReturn` model profiles pass, and all 12 selected
   model controls are caught. These profiles are regression checks.
10. **Live jobs.** The historical proof run discharged the 154 obligations of
    `FlightYieldJobsProof` of B10, and its 11 mutants fail. On
    2026-12-10, the 12-item run used tla-ts 0.0.20
    with `--jobs 4`. A run with an edited live `U`, an extra assumption on its own line,
    or a continued assumption of `FlightYieldJobs` stopped before any
    proof. Everystate 0.4.7 ran the 373 profiles for agreement of
    `PBefore`. The `pnpm check` batches ran on each side, including
    the three deep `split-ind` mutants of the induction batch. The
    quick record and text sections also ran at the base commit for
    comparison. See B10 for the unverified runs.
11. **Text client transfer.** The historical tla-ts 0.0.20 run discharged all 140 obligations
    and rejected the five proof controls with `--jobs 3`.
    The controls remove the certificate use, the post-prefix, the idle
    gate, the audited join and B5, respectively. The two existing text
    profiles passed, and all 12 selected model
    controls were caught.
12. **Open.** The corresponding links from `FlightReturnDemand` and
    `FlightPublicationBlocks` to the client premise are outside B11.
    The other live row hypotheses and source transfer remain open.
13. **Plain authored word.** The historical tla-ts 0.0.20 audit discharged all
    94 obligations in `FlightSurplusPlainRowProof` and rejected all five
    controls. It does not replace a full dependency
    proof run.
14. **No-writer authored word.** The historical tla-ts 0.0.20 audit discharged
    all 130 obligations in `FlightSurplusNoWriterRowProof` and rejected
    all eight controls. The unchanged publication
    model passed on everystate 0.4.7 with 4,248 distinct states.
15. **Plain composition.** The historical tla-ts 0.0.20 audit discharged all
    254 obligations in `FlightSurplusPlainCompositionProof`, with no
    missing or omitted proof. All six controls broke their intended
    theorem. It does not replace a full dependency run.
16. **No-writer live prefix.** The historical tla-ts 0.0.20 audit discharged
    all 239 obligations in `FlightSurplusNoWriterBlocksProof` and
    rejected all four controls. It checked the exact live step frame,
    submitted order, dispatched prefix, and units.
17. **Plain client transfer.** The historical tla-ts 0.0.20 audit discharged
    all 151 obligations and rejected all five proof controls. The
    unchanged everystate 0.4.7 profile passed with 40,589 distinct
    states, and all eight controls, including five witness controls,
    were caught.
18. **No-writer client transfer.** The historical tla-ts 0.0.20 audit discharged 166 obligations and caught all six controls in about 102
    seconds. The unchanged everystate 0.4.7 profiles passed with 27,806
    and 70,078 distinct states. A separate replay at `1c5e5190`
    with everystate 0.4.7 reproduced both counts and caught all ten
    registered model controls. To select those two profiles and their
    controls run `node scripts/check.mjs --only FlightSurplusYield --only FlightSurplusYield.alt --jobs 3 --workers 1 --timings`
    with the scripts, tree and pinned dependencies from that revision.
19. **Positive-width record prefix.** The archived `FlightSurplusRecordJoinProof` run targeted the live submitted `CRows(RIds(wire \o sub))` and
    dispatched `CRows(dec)` under the ref-writer layout assumptions
    with positive natural `RetP` and `RetText = FALSE`. The historical tla-ts 0.0.20 audit discharged 22 obligations and caught three controls.
    The archived shared text join discharged 99 obligations and detected seven controls. `FlightSurplusRecordClientProof` uses the ref
    certificate to derive `WordNext` on lengthening dispatch and the
    read gate to derive `Idle`. The historical client run targeted the image safety spec and all ten B13 laws under the live ref assumptions. The historical audit discharged 142 obligations and caught seven client controls.
    The unchanged 50,337-state profile and all ten model controls
    passed. Zero return width stays outside these two positive-width
    proofs.
20. **Scalar-only ref client.** The historical `FlightSurplusScalarRecordProof` run used the scalar prefix certificate and live read gate to target the image spec and ten B13 safety laws with `Ret = "ref"` and
    `RefHasDefs = FALSE`. In the finite scalar profile below, the first terminal parse reads
    only `U` and allocates a writer object distinct from the result. The historical tla-ts 0.0.20 audit discharged 134 obligations and caught four controls.
    The 38,006-state profile and writer-object witness matched on
    tla-ts 0.0.20 and everystate 0.4.7. This model result does not
    establish source transfer, symbolic reachability or liveness.
