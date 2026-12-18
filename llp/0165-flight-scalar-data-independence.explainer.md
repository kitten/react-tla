# Flight scalar data independence in successful main-only production

**Type:** Explainer
**Status:** Draft
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

Give one reusable reduction for the **content** of admitted scalars at
React `f732f2ad70f3334c7631b4cf7da413b0471521ea`. Fix a successful
main-only production input. Change only the contents of its scalars:
string text, number and BigInt values, Date epochs and registry symbol
keys. Keep each kind, each encoded width profile and the equality
pattern of the contents. If the source premises hold and the pinned
source refines the abstract model, the legal schedules stay the same,
and each completed decoded model is the renamed model. A reduction to renamed inputs would need to preserve each violating pair. This is the cutoff argument test for the content dimension only.

Keep two results apart:

- **Checked abstract step and proposed reduction.** B6 checks one step in the finite local universe and explains the proposed extension to larger lockstep states and other injective per-kind renamings, as LLP
  [0166](0166-flight-inline-date-composition.explainer.md) B3 does.
- **Source transfer.** Open. B1 and B2 are prose premises from indexed
  citations. No refinement mapping or trace validation relates the
  pinned source to the model, and the model does not represent widths or
  lengths.

B5 stays a finite regression (F). This LLP gives no cutoff for the
shape sizes of any family, does not close all-order coverage and adds no gate result or
family cell. It does not change cutoff argument–late-pipe failure. Status is Draft.

## Behaviour

### B1: Inventory of admitted scalar kinds

Prose-only. The admitted production scalars of LLPs
[0107](0107-flight-ordinary-certificate.explainer.md),
[0133](0133-flight-date-symbol.explainer.md),
[0156](0156-flight-multiple-iterator-fields.explainer.md),
[0158](0158-flight-blob-leaves-mixed-root.explainer.md) and
[0159](0159-flight-blob-root-fields.explainer.md) fall into these
kinds. The content is the part that a renaming can change.

| Kind | Content | Encoding | Definition | Readiness |
| --- | --- | --- | --- | --- |
| Singletons: null, booleans, undefined, NaN, the infinities, -0 | none | inline JSON or a fixed marker | none | none |
| Finite numbers other than -0 | value | inline JSON number | none | none |
| Short strings without a leading `$` | text | inline JSON string | none | none |
| Short strings with a leading `$` | text | inline, escaped as `$$` | none | none |
| BigInt | value | inline `$n` and decimal text | none | none |
| Valid Dates | epoch | inline `$D` and ISO text | none; one allocation per slot | none |
| Registry symbols other than the element sentinel | key | by-value hex reference | one import row per distinct key | the row can come before or after its first reader |

A singleton has no content, so no renaming moves it. A short string
with and without a leading `$` are different kinds, because the escape
changes the token. A Date is decoded once per slot (LLP 0133 B1). A
registry symbol is the only content kind that reserves an ID, and the
reservation tests key equality only (LLP 0133 B2). A reader of a
missing symbol definition gets a null placeholder and later the key
(LLP 0133 B3).

Excluded: long text at or over 1024 UTF-16 units, which has its own
length-prefixed definition
([LLP 0106](0106-flight-text-result.explainer.md)); invalid Dates,
whose encoding depends on the location (LLP 0133 B1); the element
sentinel key, local and well-known symbols; tainted values; strings
that are not well formed. These are not in the reduction.

### B2: Content-reading branches and the renaming premises

Prose-only. The producer and the client read scalar content only in
these places at the pin, as the cited LLPs and indexed lines state.

1. **Kind tests.** The number branch tests for -0, NaN and the
   infinities. The string branch tests a leading `$`. The client
   switches on the first two characters of a marker string. A renaming
   that keeps the kind keeps each of these results.
2. **Length tests.** The long-text threshold, the Node writer's direct
   write test, view overflow and exact fill read lengths, not text
   ([LLP 0137](0137-flight-sampled-capacity.explainer.md) B2–B3). Keep
   the **width profile** of each encoded token: the sequence of UTF-8
   byte widths of its code points after JSON escaping. Then each row
   has the same UTF-16 length (four-byte code points take two units),
   byte length and character boundaries. Keeping the short-string kind,
   not the encoded width profile, preserves the raw long-text test. So each write, stop and
   byte partition of one schedule is legal for the renamed input too.
3. **The Date suffix test.** The string branch tests for a trailing
   `Z` and then reads the original parent slot. Only a Date slot takes
   the Date path. The test result for a non-Date string does not change
   the output.
4. **Key equality.** The `writtenSymbols` map tests whether a key was
   written. An injective renaming keeps each hit and miss.
5. **Taint.** The taint test of a string reads the taint registry.
   The admitted inputs have no taint entries (LLP 0107,
   [LLP 0112](0112-flight-ordinary-end-to-end.explainer.md)), so the
   test misses for every content. This LLP cites no taint test for
   another kind. Any such test also misses on the empty registry.

Every other step copies content into a row or a decoded value. An
**admitted renaming** is a map of contents that is injective, keeps
each kind and width profile, and maps the admitted kinds of B1 into
themselves. For a symbol it keeps the key off the element sentinel.

### B3: The renamed copy takes the same steps

TLA tree/l4/flight-wire/FlightScalarIndependence.tla#GuardsAgree
TLA tree/l4/flight-wire/FlightScalarIndependence.tla#Lockstep

Run an input and its renamed copy with the same schedule labels. A
label names a root walk step, a Promise settlement, an import row or a
regular row. It names no content. At each step the same labels are enabled in both
copies, and the copy state is the renamed state: the same IDs, rows,
queue positions, waits and placeholders, with renamed contents.

### B4: Violations survive the renaming

TLA tree/l4/flight-wire/FlightScalarIndependence.tla#DistinguishPreserved
TLA tree/l4/flight-wire/FlightScalarIndependence.tla#ViolationPreserved

The renaming keeps every content difference of the input. The copies
complete together. One copy has a completed observation that differs
from its expectation exactly when the other copy has one.

*Candidate cutoff argument reduction for contents.* Take any legal completing
pair (σ, τ) of an input I whose observations differ. Take an admitted
renaming h. The reduction in B6 relates enabled labels and decoded values after
each step. Under that relation, σ and τ complete for h(I) and their
observations are renamed by h.
Injectivity would preserve a difference once the proposed schedule correspondence is established. The shared input constraints are
the same. Because h is invertible on its image, a pass for h(I) would transfer
to I if the proposed schedule correspondence were established. For the source, the legality premise is B2, in particular
item 2, and the correspondence of source and model is open (B7).

*Equality patterns.* In the model, contents are opaque and the root walk
visits one field per step. B6 explains the proposed reduction of equality patterns to the
checked two-value pool. For a source
transfer the renaming must still keep each kind and width profile
(B2), which the model does not represent.

### B5: The abstract response converges at the checked sizes

TLA tree/l4/flight-wire/FlightScalarIndependence.tla#CompletedAgrees

At the checked abstract sizes, `CompletedAgrees` requires each completed run to decode each slot to its authored content. A Date decodes to a fresh allocation per slot. A
symbol decodes to its key, also after a placeholder. This is a finite
check of the abstract rules. The source correspondence remains open.

### B6: Inductive step and the cutoff argument

`WellFormed` says that each CHOOSE of a step has one witness: the
written map and the installed definitions are functional, row tokens
are functional on slots, queued import IDs are distinct, unused and
below the counter, and the root row holds only walked fields.
TLA tree/l4/flight-wire/FlightScalarIndependence.tla#WellFormed

`FlightScalarIndependenceStep` checks the inductive step. Contents are
the model values of `Pool = {c1, c2}`, and `h` is each of the 8
per-kind permutations of `Pool`. The initial states are every state of
a local universe with `NF = 1` and `NP = 1` that satisfies
`WellFormedSt`, with `st2 = RenSt(h, st1)`. They are not only reachable
states. One lockstep step follows. The check covers:

- WellFormed after the step.
  TLA tree/l4/flight-wire/FlightScalarIndependenceStep.tla#StepWellFormed
- GuardsAgree at each universe state and after the step.
  TLA tree/l4/flight-wire/FlightScalarIndependenceStep.tla#StepGuardsAgree
- Lockstep after the step.
  TLA tree/l4/flight-wire/FlightScalarIndependenceStep.tla#StepLockstep
- ViolationPreserved at completed universe states under Lockstep.
  TLA tree/l4/flight-wire/FlightScalarIndependenceStep.tla#StepViolationPreserved

Every content read of `Fault = "none"` and its universe:

| Label | Content reads | Equality tests and witnesses | CHOOSE | Universe varies |
| --- | --- | --- | --- | --- |
| `walk`, scalar field | `in[Order[cur]]`: the kind test, then a copy into a token, a `wr` entry and an import row | `Written(wr, c)` tests `e[1] = c` for each entry. A hit has one witness, the entry with key `c`. A miss has none | `KeyId`, unique by `Functional(wr)` | the read value, `next`, every partial `wr` over two IDs, `impQ` of length at most 1 |
| `walk`, Promise field | none | none | none | the earlier root tokens |
| `walk`, end | none | none | none | `impQ` of length at most 1 |
| `settle` | `in[<<"p", j>>]`, as for a scalar field | as for a scalar field | `KeyId` | the read value, `next`, `wr`, `impQ` and `regQ` of length at most 1 |
| `imp` | the head key, copied into `imps` and each filled slot | none; IDs are compared | none | the head ID and key, zero or one tail row, `imps`, waits and the decoded value at one slot |
| `reg` | token contents and installed keys, copied into decoded values | none; IDs and slots are compared | the token of a slot, unique by `Functional(toks)`; the installed key of an ID, unique by `Functional(imps)` | tokens at both slots, `imps` with `next = 3` to admit resolved refs, waits and the decoded value at one slot |
| guards, `Done` | none | none | none | as for the label |
| `Expect`, `ViolationPreserved` | a copy per slot | decoded value against expected value, per slot | none | a completed state with one varied slot |

**Base case.** `Init0` holds no content, so `RenSt(h, Init0) = Init0`
and `WellFormedSt(Init0)` holds, for every `NF` and `NP`.

**Reduction of a step violation at any size.** Take `NF, NP ≥ 0`, any
set of contents, an injective per-kind renaming `h`, a lockstep state
with `WellFormed` and `Lockstep`, and a label that breaks
`GuardsAgree` there or breaks `WellFormed` or `Lockstep` after the step.
The candidate maps must retain the violation in the universe:

1. **Contents.** In the step module, TLC rejects order and arithmetic on
   a content. Only the profile renamings (`Swap`, `Cycle`, `Merge`) and
   the fault controls name a content, and no step uses them in
   `Fault = "none"`. So a step uses a content only by a copy, an
   equality test or a CHOOSE. No step compares contents of two kinds:
   the one equality test compares a symbol key with symbol keys, and
   decoded values compare kind and content together. So a per-kind
   renaming acts as one permutation of the disjoint union of the
   per-kind content sets. An expression of this form commutes with every
   permutation of the contents when each CHOOSE has at most one witness.
   This is the soundness condition of TLC symmetry reduction. It is a
   fact of TLA+ semantics, not checked here. `WellFormed` gives the one
   witness for each CHOOSE in the table. An injective renaming of a
   finite content set extends to a permutation of a finite set of model
   values. The equality test compares one read key with the keys of
   `wr`. Two contents per kind give a hit and a miss, each with and
   without another key, and every renaming of them.
2. **Fields.** Each action reads only the fields that its `Dom` entry
   varies. A field outside the action can still matter to the
   invariant. For example, walk and settle vary delivered imports even
   though neither reads them. The invariant keeps delivered, reserved
   and queued import IDs below the next allocation. This excludes a
   fresh allocation colliding with an already delivered ID. Project
   away a field only when it cannot affect the tested conjunct.
3. **Slots.** `walk` reads one position and `settle` one Promise slot.
   `imp` and `reg` act slot by slot. Only `walk` and `settle` read the
   kind of a slot, and a Date allocation copies the slot name. So a
   violation is at one slot, which maps to `<<"f", 1>>` or
   `<<"p", 1>>`. Allocation fields are content-free and are not
   renamed, so they cannot distinguish the two copies.
4. **IDs.** `next`, row IDs, `pid` and the IDs in `wr`, `imps` and
   waits are content-free. They are copied, incremented and compared
   for equality. Both copies hold the same IDs. A step compares one head
   or token ID with the entries of one set, so two IDs below `next ≤ 3`
   give each outcome. For delivery, projecting next to 3 preserves
   the below-next test because the at most two witness IDs from item 5
   are mapped injectively into {1, 2}. The regular-row action itself
   does not read next.
5. **Sets.** Each conjunct of `WellFormedSt` quantifies over at most two
   entries, and a step adds at most one entry to a set. `Lockstep`
   compares sets entry by entry. So a violation needs at most the new
   entry and one old entry.
6. **Sequences.** `impQ` and `regQ` are used only by `Head`, `Tail`,
   `Append` and the test for empty. For append, keep one existing row
   as a witness against the appended row. For import delivery, keep the
   head and one tail row. This preserves a possible collision between
   the newly delivered ID and an ID still queued, which a head-only
   universe cannot test. Regular delivery removes only the head. The
   remaining regular rows are unchanged, so their functional token sets
   remain valid.

Each map keeps the label, the kinds and the equality pattern that the
step reads. For the proposed induction to transfer `WellFormed`, `GuardsAgree` and `Lockstep` to arbitrary schedules, these maps would have to preserve counterexamples outside the checked universe. `Done` reads only content-free fields, and
`Expect` and the decoded values are renamed slot by slot by the same
injective map, which motivates checking `ViolationPreserved` slot by slot.
`DistinguishPreserved` is the injectivity of `h`.

This is a candidate cutoff argument reduction for the abstract content obligation. The general lift remains open. Item 1
uses the symmetry fact, and items 1 to 6 are hand readings of the model
text. It is not a source refinement, not a cutoff for completed
agreement (B5) and not a cutoff for any family shape.

### B7: Limits

Prose-only. The reduction does not cover renamings that change a kind,
a length or a width profile, for example `"a"` to `"$a"`, `0` to `-0`,
`"ab"` to `"é"` or short text to long text. It does not cover the
excluded kinds of B1, development mode, hints, debug or ledger rows,
the decoded convergence renderer lift, or the post-rejection service iterator call outcomes. It does not
reduce the shape sizes of a family check. The source premises of B2 are
taken from the cited LLPs and indexed lines. This LLP did not read the
pinned source again. No refinement mapping relates the pinned source
steps to the model steps, so the proposed reduction of B6 does not
transfer to the source.

## Boundary contract

The proposed lifted boundary is the abstract model of the Model section at every
`NF` and `NP`, under the hand items of B6. A future family transfer
must give a refinement of its source steps to these model steps, and
must preserve kind, width profile and equality patterns (B2). Its
shape, source legality and refinement obligations stay with the family.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:4061@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5274@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4095@f732f2ad70f3`
  encode numbers, special numbers and BigInt.
- `Source packages/react-server/src/ReactFlightServer.js:4576@f732f2ad70f3`
  escapes a leading `$`.
  `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`
  tests the Date suffix and the long-text threshold, and
  `Source packages/react-server/src/ReactFlightServer.js:4089@f732f2ad70f3`
  serializes a Date from its JSON text.
- `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`
  reuses a written registry symbol or reserves one.
- `Source packages/react-server/src/ReactFlightServer.js:776@f732f2ad70f3`
  reads the taint registry for a string.
- `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`
  outlines and settles a strong Promise.
- `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  write the import rows and then the regular rows.
- `Source packages/react-server/src/ReactServerStreamConfigNode.js:67@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:85@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:100@f732f2ad70f3`
  write long rows directly, encode whole characters into the view and
  write an exactly full view.
- `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3227@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3243@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3252@f732f2ad70f3`
  decode escapes and markers.
- `Source packages/react-client/src/ReactFlightClient.js:2396@f732f2ad70f3`
  leaves a null placeholder for a waiting reference, and
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
  resolves a model and wakes its listeners.
- Family contracts: LLPs 0106, 0107, 0112, 0133, 0137, 0156, 0158 and
  0159.

## Invariants

None. The checked properties support all-order coverage coverage. They are not a
pass of the round-trip invariant.

## Model

`FlightScalarIndependence` is a product of two copies of one abstract
response. Copy 1 runs an input `In1`. Copy 2 runs `In2`, the input
after a renaming `h`. Both copies take the same label at each step.
The root has `NF` scalar fields and `NP` Promise fields. Each Promise
fulfills with a whole scalar. The kinds are `text` for every inline
kind with content, `date`, `sym` and `null` for every singleton.

The root walk runs in field order. Each Promise field and each new
symbol key reserve the next ID. A repeated key reuses its ID. A
Promise settles in any order and queues its model row at its ID. A new
key in a result queues an import row. Either queue head can be
delivered next, which over-approximates the import loop stop of
LLP 0133 B2. A reference to a missing definition writes a null
placeholder and waits. The import row fills it.

The root walk is one label per field, then one label that ends it. No
other label is enabled before the walk ends, as the root task runs to
its end in the source. A renaming has one content map per kind. In the
profiles, `h` is the identity, or one swap or one cycle of the contents
of one kind, and contents are `1 .. NC`. `Key0` is the content that the
fault controls single out. The model kinds are coarser than B1 buckets.
Lengths and width profiles are not modelled.

`FlightScalarIndependenceStep` replaces `Cont` by the model values of
`Pool` and checks one step from the universe `Dom` of B6 under every
per-kind permutation.

The model omits records, arrays, Blobs, iterators, long text, hints,
debug, ledgers, bytes and lengths, listeners and the EOF sweep. The
main profile has one scalar field and two Promise fields, the alt
profile two scalar fields and one Promise field, the wide profile
three Promise fields and no scalar field. Each profile has three
contents per kind.

Witnesses show a placeholder, a repeated key that reuses one
definition, and a completed run under a renaming that moves a content
of the input. Fault controls: `collapse` admits a merging renaming
(`DistinguishPreserved`), `keyorder` queues new definitions by key
(`Lockstep`), `peek` lets one key wait for the regular queue
(`GuardsAgree`), `epochalias` shares a Date between equal epochs and
`lateplaceholder` drops a late fill (`CompletedAgrees`), and `dropone`
decodes one content wrongly (`ViolationPreserved`). Reduction controls
show that `epochalias` and `lateplaceholder` keep the lockstep and
preserve their violation, and that `peek` and `keyorder` pass
`CompletedAgrees` alone. So the lockstep finds content dependence that
the convergence check at one content does not find.

Unplanted action mutants change the action text, not a fault branch.
The benign one queues the import row of `Key0` first. Every completed
run still decodes correctly (`CompletedAgrees` passes), but `Lockstep`
and `StepLockstep` fail. Others reuse any written ID
(`StepLockstep`), reserve a written key again (`WellFormed`,
`StepWellFormed`), peek one key at the step (`StepGuardsAgree`) and
leave decoded Dates unrenamed (`StepViolationPreserved`).

## Rulings

None. This LLP uses cutoff argument and all-order coverage as ruled and asks no new question.

## Verification and completion

Keep three results apart.

1. **Finite abstract checks.** Run:

   ```sh
   pnpm flight scalar-independence -- <new report dir>
   ```

   The script runs the three profiles, the step check of B6, the
   witnesses, the fault controls, the reduction controls and the benign
   action mutant with its control. `pnpm check` runs the main and alt
   profiles, the step check and the repository mutants. B3 and B4 are checked at the configured profiles, including the finite local step universe in B6.
2. **Finite regression.** B5 at the three profiles. It has no cutoff argument
   argument.
3. **Source transfer.** Open. B1 and B2 with the cited LLPs and
   indexed lines are prose premises, and no run checks them. Run
   `pnpm check llp-refs` and `pnpm check pairing`. No refinement
   relates the pinned source to the model. Each family still needs its
   own shape and order argument. All-order coverage coverage stays unmet.
