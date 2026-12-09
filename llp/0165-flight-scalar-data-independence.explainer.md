# Flight scalar data independence in successful main-only production

**Type:** Explainer
**Status:** Draft
**Systems:** Plan 9 round 3, pinned webpack Node main production transport and client (Q18)

## Intent and status

Give one reusable reduction for the **content** of admitted scalars at
React `f732f2ad70f3334c7631b4cf7da413b0471521ea`. Fix a successful
main-only production input. Change only the contents of its scalars:
string text, number and BigInt values, Date epochs and registry symbol
keys. Keep each kind, each encoded width profile and the equality
pattern of the contents. If the proposed source premises and lift hold, the legal schedules stay the same, and
each completed decoded model is the renamed model. So every violating
pair of one input maps to a violating pair of the renamed input. This
is the Q60 test for the content dimension only.

The reduction has two parts. B1 and B2 state the source premises in
prose from indexed citations. B3 and B4 check the abstract rules with
TLC as a lockstep product of an input and its renamed copy. This LLP
does not give a cutoff for shape sizes, does not close Q62 and adds no
gate result. It does not change Q60–Q65. Status is Draft. B3–B5 are finite regression evidence (F). The
source transfer and arbitrary-size lift remain open under Q67.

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
label names a Promise settlement, an import row or a regular row. It
names no content. At each step the same labels are enabled in both
copies, and the copy state is the renamed state: the same IDs, rows,
queue positions, waits and placeholders, with renamed contents.

### B4: Violations survive the renaming

TLA tree/l4/flight-wire/FlightScalarIndependence.tla#DistinguishPreserved
TLA tree/l4/flight-wire/FlightScalarIndependence.tla#ViolationPreserved

The renaming keeps every content difference of the input. The copies
complete together. One copy has a completed observation that differs
from its expectation exactly when the other copy has one.

*Candidate Q60 argument for the content dimension.* Take any legal completing
pair (σ, τ) of an input I whose observations differ. Take an admitted
renaming h. The source legality premise is B2, in particular item 2; the
abstract label agreement in B3 does not check it. The proposed
parametric lift below is needed to transfer completion and renamed
observations beyond the checked profiles. h is injective, so the
renamed observations also differ. The shared input constraints are
the same. So the pair maps to a violating pair with the same legality,
completion and an observable difference. Conversely h is invertible on
its image, so a pass for h(I) is a pass for I.

*Bound.* Let I have m scalar slots with content. Per kind and width
profile it has at most m distinct contents. So an admitted renaming
maps them injectively into a pool of min(m, |bucket|) contents.
The candidate reduction removes the choice of names, not the equality
pattern. Check every realizable partition of the slots in each bucket. This bounds contents, not
shapes. The number of slots, fields, Promises, keys and rows stays
open for every size.

### B5: The abstract response converges at the checked sizes

TLA tree/l4/flight-wire/FlightScalarIndependence.tla#CompletedAgrees

In the abstract model every completed run decodes each slot to its
authored content. A Date decodes to a fresh allocation per slot. A
symbol decodes to its key, also after a placeholder. This is a finite
check of the abstract rules, not a source proof.

### B6: Limits

Prose-only. The reduction does not cover renamings that change a kind,
a length or a width profile, for example `"a"` to `"$a"`, `0` to `-0`,
`"ab"` to `"é"` or short text to long text. It does not cover the
excluded kinds of B1, development mode, hints, debug or ledger rows,
the Q61 renderer lift, or the Q63 iterator call outcomes. It does not
reduce shape sizes. The source premises of B2 are taken from the cited
LLPs and indexed lines. This LLP did not read the pinned source again.

## Boundary contract

The checked boundary is the three finite abstract profiles below.
A future family transfer must preserve kind, width and equality
patterns, and check every realizable partition with a pool of
min(m, |bucket|) contents per bucket. Its shape, source legality and
refinement obligations stay with the family.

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

None. The checked properties support Q62 coverage. They are not a
pass of the round-trip invariant.

## Model

`FlightScalarIndependence` is a product of two copies of one abstract
response. Copy 1 runs an input `In1`. Copy 2 runs `In2`, the input
after a renaming `h`. Both copies take the same label at each step.
The root has `NF` scalar fields and `NP` Promise fields. Each Promise
fulfills with a whole scalar. The kinds are `text` for every inline
kind with content, `date`, `sym` and `null` for every singleton.
Contents are `1 .. NC`.

The root walk runs in field order. Each Promise field and each new
symbol key reserve the next ID. A repeated key reuses its ID. A
Promise settles in any order and queues its model row at its ID. A new
key in a result queues an import row. Either queue head can be
delivered next, which over-approximates the import loop stop of
LLP 0133 B2. A reference to a missing definition writes a null
placeholder and waits. The import row fills it.

`h` is the identity, or one swap or one cycle of the contents of one
kind. These generate every permutation of the contents per kind, so a
property that every generator keeps holds for permutations of the
content domain of that checked profile. The model kinds are coarser
than B1 buckets. Lengths and width profiles are not modelled.

**Proposed parametric lift (unchecked).** Under an injection on the
contents in use, each non-fault step commutes with renaming. Content
is copied or compared for equality, and the choices select unique
entries or positions. An induction would establish that initialization
and each transition preserve the renamed state at arbitrary size. This
is a prose obligation, not a consequence of the generator runs. Source
transfer also needs the unchecked B2 premises.

The model omits records, arrays, Blobs, iterators, long text, hints,
debug, ledgers, bytes and lengths, listeners and the EOF sweep. The
main profile has one scalar field and two Promise fields, the alt
profile two scalar fields and one Promise field, the wide profile
three Promise fields and no scalar field. Each profile has three
contents per kind, which covers every equality pattern of its three
slots.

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

## Rulings

None. This LLP uses Q60 and Q62 as ruled and asks no new question.

## Verification and completion

Keep three results apart.

1. **Checked abstract rules.** Run:

   ```sh
   sh scripts/check-flight-scalar-independence.sh <new report dir>
   ```

   The script runs the three profiles, the witnesses, the fault
   controls and the reduction controls. `pnpm check` runs the main and
   alt profiles and the repository mutants. A pass shows only that the
   finite abstract profiles satisfy the rules.
2. **Source premises.** B1 and B2 with the cited LLPs and indexed
   lines. No model run checks them. Run `pnpm check:llp-refs` and
   `pnpm check:pairing`.
3. **Open.** B4 is not a checked Q60 reduction. It needs the
   parametric lift and source correspondence above. Each family still
   needs its own shape and order argument. Q62 coverage stays unmet.
