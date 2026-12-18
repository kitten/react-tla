# Successful Flight async-sequence producer row bounds

**Type:** Explainer
**Status:** Draft
**Systems:** finite verification, pinned webpack Node main production Flight

## Intent and status

Propose finite credit for the successful portions of the single-shot
async generator and repeatable async iterable rows in the
[producer and observed-role matrix](0093-flight-wire.explainer.md#coverage-by-producer-and-observed-role).
The original evidence uses React `f732f2ad70f3334c7631b4cf7da413b0471521ea`
and each cited profile's build, flags, fixtures and service assumptions.
The scope is the overlap of the existing producer, framing and owed-demand
checks for each author and program. The verification record below names
the source replays repeated at the refreshed pin.

## Behaviour

### B1: Match writers and framing to the same successful program

Prose-only. The table gives the exact profiles by reference to their
fixture tables. Every bound uses FIFO delivery to normal EOF. For a
landmark bound, slices can end only at the listed landmarks of that
word. Word counts refer to the concrete capture scope.

| Author and handle role | Producer and framing evidence | Owed observation evidence |
| --- | --- | --- |
| LLP 0126 B12, one `x`, zero or three yields and an undefined return | Two literal words, all positive byte partitions. The no-hint flush profiles check ordered publication, intact pairs and drain of all pending output under accepting writes. | The same B12 parser and demand profiles owe three or six calls including two extras. |
| LLPs 0152–0154, one `x`, one root DNS hint, one record yield, and scalar, inline-record, long-field-record or long-text return | The four [record-yield words](0152-flight-iterator-record-yields-scalar-return.explainer.md#record-yield-slices) at their landmarks. The producer queues definition before item, then the optional return definition before the return writer, then local C. | The same four [B18 programs](0152-flight-iterator-record-yields-scalar-return.explainer.md#checked-bound-ruling-for-llps-01520154), four calls and their resolve attachments. Only the terminal reads the return writer. |
| LLP 0156 main, two `x` handles | The single-shot main [mixed word](0156-flight-multiple-iterator-fields.explainer.md#mixed-iterator-slices), including empty text and the two different return jobs. The shared counter, disjoint owners and pending units are checked in the whole-row producer model. | The [main owed program](0156-flight-multiple-iterator-fields.explainer.md#finite-verification-finite-ruling-for-mixed-root-owed-initialization), f1 four calls then f2 three, with one attachment per call. |
| LLP 0157 main, `X` beside `x` | The repeatable main [mixed word](0156-flight-multiple-iterator-fields.explainer.md#mixed-iterator-slices), including both scalar outline rows before their respective C. The framing bound uses the captured field-order release. | The [main owed program](0156-flight-multiple-iterator-fields.explainer.md#finite-verification-finite-ruling-for-mixed-root-owed-initialization), three independent f1 readers owing 3, 3 and 1 calls, then three calls on f2, with one attachment per call. |
| LLP 0158 B35, one `x` with a whole Blob yield and a distinct whole Blob return | The six [Blob outcome words](0158-flight-blob-leaves-mixed-root.explainer.md#outcome-blob-slices) at their landmarks, with one or two positive windows per Blob. Separate part/model closures belong to the item and the terminal. The captured orders include the two possible orders of Blob-model arrival after C. | The two [four-call programs](0158-flight-blob-leaves-mixed-root.explainer.md#llp-0158-outcome-blob-iterator-bound). The item and terminal can initialize in either order as their own dependencies become ready. |
| LLP 0159 B37, one `X` beside a direct Blob and a Promise-of-Blob | The six [root Blob words](0159-flight-blob-root-fields.explainer.md#root-blob-slices) at their landmarks, for one or two inline-record items and a payload-free C. The two Blob blocks own separate definitions and model rows. | The two [one-reader programs](0159-flight-blob-root-fields.explainer.md#llp-0159-root-blob-iterator-bound), one call per item, one terminal and two extras. The direct Blob grants the eagerly subscribed root. The Promise-of-Blob owes a separate ready result. C can precede root grant. |

### B2: Observe retained slots and independently issued calls

Prose-only. Starts introduce a handle with its own ordered item slots.
Local C owns the first done result including the authored return where
encoded. An extra reserved before the close latch is filled with done
and undefined. A call beyond the closed buffer gets a fresh fast
result with done and undefined. Use each profile's own outcome,
payload and identity checks. The native mixed-root traces distinguish
the reserved and fast results by identity and own `value` presence.
Apply those shape assertions at the observed sites in the cited trace,
with the same call list and close boundary.

For the repeatable mixed main word, the `X` has one shared slot
array and each reader advances its own cursor. The two longer readers
can share an installed item, terminal or reserved surplus slot.
A late peer can read retained cells after EOF. Beyond the closed
buffer each call gets its own fast result. The short reader stops
after the first item. The neighboring `x` has separate owners and
one cursor. The root-Blob profiles contribute delayed root grant and
one-reader service. The multi-reader identity evidence comes from the
repeatable mixed main profile.

### B3: Require initialized completion under the checked service

Prose-only. Early means after root availability and before the
relevant receipt or close boundary, as the fixture permits. Late
includes calls after C or EOF and delayed attachments to retained
cells. The root-Blob program starts iterator demand only once the
direct Blob has granted root. Issue the fixed calls and attachments
under each profile's weak fairness premises. Completion includes
producer finish, full delivery, normal EOF and all designated
observations, including owed initialization where the profiles
represent attachment. B12 owes issuance and ordinal results for all
three or six calls. B18 checks initialized results from the four-call
program with resolve attachments. The model owes state-changing
attachments and treats a fast result as already initialized. The mixed
main programs track service of each owed registration, including
registrations sharing a cell. The Blob programs require their designated
writer dependencies and initializations.
Local C, the close loop, EOF and writer readiness remain distinct from
whether the consumer has observed all its results.

## Sources

[LLP 0126 B2–B4 and B12](0126-flight-iterator-producer.explainer.md#behaviour)
give single-shot writer ownership, source framing and the small
literal parser/demand bound. [LLP 0130 B1–B5](0130-flight-repeatable-iterator.explainer.md#behaviour)
and [LLP 0157 B2–B6](0157-flight-repeatable-x-readers-mixed-root.explainer.md#behaviour)
give repeatable installation, ordinal mapping and retention.
[LLP 0155 B18–B19](0155-flight-iterator-surplus-next.explainer.md#b18-checked-bound-for-a-completed-program-across-the-return-writers)
joins the evidence for the four return writers of LLPs 0152–0154.
The B1 runbooks cite the pinned producer, client and host paths and
record their separate source replays.

## Invariants

Each profile preserves its writer inventory and the FIFO dispatch
prefix. At dispatch boundaries, each observed item, return and surplus
belongs to its handle and ordinal or private fast allocation.
Initialization waits for the relevant dependencies. Shared repeatable
cells and separate reader cursors retain their own roles. Each owed
program has an explicit fair completion check under its stated
transport and service premises.

## Model

The finite union supplies the cited bounds. B12 checks parser
slices and calls in the same state space, and its flush check meets
that state space at the literal word. For the other profiles, the
framing check supplies a complete ordered dispatch prefix for the
exact word. An interior fragment changes only framing state until it
dispatches a row. Coalesced dispatch projects to consecutive row
steps. Calls between receipt events fit the controller model's
dispatch boundaries. The empty text in the mixed single-shot word
waits for a successor byte, as its framing check requires. The
owed-program checks carry the writer dependencies, deferred readiness
and fair service at that row boundary. In particular, repeatable
completion uses the mixed owed model with writer rows, close and EOF.
The earlier projected repeatable controller alone erases scalar
writers and cannot establish that joint completion.

This argument uses the common ordered rows and the source restrictions
against reentry. It leaves open a joint native trace refinement over
pipe timing, parser callbacks, host flush batches and arbitrary
callback schedules. The pinned captures and replays sample concrete
orders, cuts and demand programs. The model bounds quantify over
their abstract schedules. Within this bound the mixed alternates have
whole-row owed evidence. Their separate [LLP 0270 relay](0270-flight-serviced-immutable-list.explainer.md)
uses its own root-prefix/rest delivery contract. Wider source lemmas
keep their stated premises.

## Rulings

**Proposed finite verification single-shot row ruling.** Accept bounded successful
producer and observed-role credit for the `x` profiles in B1,
including the `x` sibling of the repeatable mixed main author. Credit
covers ordered item and explicit terminal ownership, the designated
surplus routes, and observed initialized results under the cited
service. Each author retains its own framing and demand bound.

**Proposed finite verification repeatable row ruling.** Accept bounded successful
producer and observed-role credit for the exact `X` in the mixed
main word, with its `x` sibling and 3/3/1 reader obligations, and for
the two B37 root-Blob profiles with one reader. The mixed main scope
includes independent cursors, shared retained ordinal results,
individual service of owed registrations and fresh fast results.
The root-Blob scope includes demand after the direct root grant and
separate completion of the Promise result. Credits across these
profiles do not form a Cartesian product of writer layouts, reader
counts, byte cuts or callback programs.

The rejected-sequence obligation remains separate and includes
serviced calls beyond the first rejection under post-rejection service.
Surplus-read failure remains one exact counted FAIL for the
audited rejecting repeatable pair and its surplus disagreement.
Late-pipe failure remains one exact counted FAIL for the
audited authored-item disagreement under late versus prompt pipe.
Their exact allowances remain in force. All-order coverage still has no qualified
pass. These bounds supply no cutoff. Composition and optional
Decoded convergence renderer read-syntax lifts remain outside these rulings, with
the [decoded convergence freeze](0093-flight-wire.explainer.md#flight-verification-runs)
in force.

## Verification and completion

Evidence is inherited from the cited positive model checks and
pinned-source replays at repository base `746fe5b`. B1 lists their
shared scope. Its linked runbooks record exact inputs, configurations,
exhaustion counts, guarded-route witnesses and source replay commands.
[R-105](0090-flight.explainer.md#r-105) and [R-153](0090-flight.explainer.md#r-153)
record the landed dispositions and remaining correspondence obligations.

The source recheck at `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
on Node v24.22.3 used the stamped production bundles identified in
[LLP 0257](0257-flight-native-byte-row-bound.explainer.md#verification-and-completion).
The following landed cases passed. Run `pnpm flight --describe <case>`
for the arguments for each invocation.

| Profile family | Source cases rechecked |
| --- | --- |
| Single-shot B12 | `single-shot-source` |
| Four record-yield returns | `owed-returns-source` with `record-yield` |
| Mixed main | `mixed-owed-source`, `mixed-iterator-slices-source` |
| Blob outcomes | `outcome-blob-source`, `outcome-blob-slices-source` |
| Root Blobs | `root-blob-source`, `root-blob-slices-source` |

The recheck reuses the same separate source cases for slicing and
owed demand. Correlating both in a single native trace through arbitrary
callback batches remains open.
