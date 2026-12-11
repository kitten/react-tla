# Successful Flight async-sequence producer row bounds

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, pinned webpack Node main production Flight

## Intent and status

Propose finite credit for the successful portions of the single-shot
async generator and repeatable async iterable rows in the
[producer and observed-role matrix](../docs/support/flight-wire-coverage-matrix.md#coverage-by-producer-and-observed-role).
Use React `f732f2ad70f3334c7631b4cf7da413b0471521ea` and each cited
profile's build, flags, fixtures and service assumptions. The scope
is the overlap of the existing producer, framing and owed-demand
checks for each author and program.

## Behaviour

### B1: Match writers and framing to the same successful program

Prose-only. The table gives the exact profiles by reference to their
fixture tables. Every bound uses FIFO delivery to normal EOF. For a
landmark bound, slices can end only at the listed landmarks of that
word. Word counts refer to the concrete capture scope.

| Author and handle role | Producer and framing evidence | Owed observation evidence |
| --- | --- | --- |
| LLP 0126 B12, one `x`, zero or three yields and an undefined return | Two literal words, all positive byte partitions. The no-hint flush profiles check ordered publication, intact pairs and drain of all pending output under accepting writes. | The same B12 parser and demand profiles owe three or six calls including two extras. |
| LLPs 0152–0154, one `x`, one root DNS hint, one record yield, and scalar, inline-record, long-field-record or long-text return | The four [record-yield words](../docs/support/flight-record-yield-slices.md) at their landmarks. The producer queues definition before item, then the optional return definition before the return writer, then local C. | The same four [B18 programs](../docs/support/flight-owed-returns-bound.md), four calls and their resolve attachments. Only the terminal reads the return writer. |
| LLP 0156 main, two `x` handles | The single-shot main [mixed word](../docs/support/flight-mixed-iterator-slices.md), including empty text and the two different return jobs. The shared counter, disjoint owners and pending units are checked in the whole-row producer model. | The [main owed program](../docs/support/flight-mixed-owed-evidence.md), f1 four calls then f2 three, with one attachment per call. |
| LLP 0157 main, `X` beside `x` | The repeatable main [mixed word](../docs/support/flight-mixed-iterator-slices.md), including both scalar outline rows before their respective C. The framing bound uses the captured field-order release. | The [main owed program](../docs/support/flight-mixed-owed-evidence.md), three independent f1 readers owing 3, 3 and 1 calls, then three calls on f2, with one attachment per call. |
| LLP 0158 B35, one `x` with a whole Blob yield and a distinct whole Blob return | The six [Blob outcome words](../docs/support/flight-outcome-blob-slices.md) at their landmarks, with one or two positive windows per Blob. Separate part/model closures belong to the item and the terminal. The captured orders include the two possible orders of Blob-model arrival after C. | The two [four-call programs](../docs/support/flight-outcome-blob-owed-bound.md). The item and terminal can initialize in either order as their own dependencies become ready. |
| LLP 0159 B37, one `X` beside a direct Blob and a Promise-of-Blob | The six [root Blob words](../docs/support/flight-root-blob-slices.md) at their landmarks, for one or two inline-record items and a payload-free C. The two Blob blocks own separate definitions and model rows. | The two [one-reader programs](../docs/support/flight-root-blob-owed-bound.md), one call per item, one terminal and two extras. The direct Blob grants the eagerly subscribed root. The Promise-of-Blob owes a separate ready result. C can precede root grant. |

### B2: Observe retained slots and independently issued calls

Prose-only. Starts introduce a handle with its own ordered item slots.
Local C owns the first done result including the authored return where
encoded. An extra reserved before the close latch is filled with done
and undefined. A call beyond the closed buffer gets a fresh fast
result with done and undefined. Use each profile's own outcome,
payload and identity checks. The native mixed-root traces distinguish
the reserved and fast results by identity and own `value` presence.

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
represent attachment. Local C, EOF and the readiness of referred-to
writers are separate events. The mixed and Blob completion checks
include the close loop and service of the owed program.

## Sources

[LLP 0126 B2–B4 and B12](0126-flight-iterator-producer.explainer.md#behaviour)
give single-shot writer ownership, source framing and the small
literal parser/demand bound. [LLP 0130 B1–B5](0130-flight-repeatable-iterator.explainer.md#behaviour)
and [LLP 0157 B2–B6](0157-flight-repeatable-x-readers-mixed-root.explainer.md#behaviour)
give repeatable installation, ordinal mapping and retention.
[LLP 0155 B18–B19](0155-flight-iterator-surplus-next.explainer.md#b18-q69-bound-for-a-completed-program-across-the-return-writers)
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

The finite union suffices for these row bounds. B12 checks parser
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
their abstract schedules. The mixed alternates have whole-row owed
evidence only and remain outside the proposed framing-backed row
credit. Wider source lemmas keep their stated premises.

## Rulings

**Proposed Q69 single-shot row ruling.** Accept bounded successful
producer and observed-role credit for the `x` profiles in B1,
including the `x` sibling of the repeatable mixed main author. Credit
covers ordered item and explicit terminal ownership, the designated
surplus routes, and observed initialized results under the cited
service. Each author retains its own framing and demand bound.

**Proposed Q69 repeatable row ruling.** Accept bounded successful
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
serviced calls beyond the first rejection under Q63.
[Q64](../docs/decisions.md) remains one exact counted FAIL for the
audited rejecting repeatable pair and its surplus disagreement.
[Q65](../docs/decisions.md) remains one exact counted FAIL for the
audited authored-item disagreement under late versus prompt pipe.
Their exact allowances remain in force. Q62 still has no qualified
pass. These bounds supply no Q60 cutoff. Composition and optional
Q61 renderer read-syntax lifts remain outside these rulings, with
the [Q61 freeze](../docs/support/flight-wire-round-3-burndown.md)
in force.

## Verification and completion

Evidence is inherited from the cited positive model checks and
pinned-source replays at base `746fe5b`. B1 lists their shared scope.
The runbooks record exact fixture inputs, checker configurations,
exhaustion counts and source replay results. The proposed rulings add
no model. Run LLP reference and pairing checks on the new record.
