# Concrete bridge for authored Flight sequences

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node (Node webpack) and abstract ordered sequences (Flight)

## Intent and status

The two successful shapes in [LLP 0101](0101-flight-ordered-completion.explainer.md)
motivate separate proposed refinements of the
[LLP 0102](0102-ordered-sequence-composition.explainer.md) certificate
contract. The object stream
refines the log by actual enqueue and close effects. The iterator refines
it by a logical prefix of indexed results, not by settlement order.
The proposed comparison concerns the certified prefixes of each
shape separately. [LLP 0412 B3](0412-native-sequence.explainer.md#b3)
checks this joint transfer for the two-item native fixtures. Each
shape has its own certificate.

## Behaviour

### B1: Fix the owners and values before delivery

This rule is prose-only. Fix the authored inputs, the successful producer
outcomes, and one handle of the audited kind. Install the handle before
use. Its two item occurrences own ordinals 1 and 2, and its local C owns
ordinal 3. Use the handle ID and occurrence ordinal, not an outline
address, a matching value, a demand index assigned on wake, or EOF.

| Owner | Designated readiness gate | Independently determined certificate entry |
|---|---|---|
| 1, either shape | First item occurrence complete and its item site committed | The plain item with its fresh Blob built from the specified ordered parts and type, and the nested Uint8Array with its specified view kind and byte window. For the iterator the call result has `done: false`. |
| 2, either shape | Direct item occurrence complete and decoded at its designated site | The specified Unicode scalar string or Uint8Array, including empty. For the iterator the call result has `done: false`. |
| 3, stream | Local C complete and accepted for this stream's terminal, independently of executing close | Close with no return payload. The drained reader observes done after the items. |
| 3, iterator | Local C complete and its designated return result committed | `done: true` with the authored plain return object revived using its own fresh Blob's ordered parts and type. |

Use [LLP 0100](0100-flight-row-completion.explainer.md) to obtain these
values from fixed local operations on immutable inputs, not from a
drained run. The first model reads its installed nested binary
definition and its Blob input model, which reads its installed part
definitions. The iterator return has a separate writer closure. Its
outline precedes C but its Blob input can still be owed at C. The direct
item needs no model writer. At an empty-item comma cut it still needs
the documented next nonempty input to complete. Neither C receipt nor
EOF pays a writer debt.

Apply one stable naming of retained allocations across the certificate,
including nested destinations and the return. Keep forwarded identities
where the fixed writers supply them and keep fresh allocations distinct
even when payloads match. The fixture has no cross-constructor authored
aliases. This compares the decoded observation up to allocation renaming,
not native addresses across runs, backing storage placement, or native
alias preservation for other authored shapes.

### B2: Map the stream's actual effects

This rule is prose-only. Framing and revival supply grants, while actual
enqueue of the model item, enqueue of the direct item, and controller
close append ordinals 1, 2 and 3 respectively. Where readiness and effect
are synchronous, take grant then append. Handle receipt, registering a
callback, latching C, reading buffered items, and response EOF do not
append. In particular, accepting C can grant 3 without publishing it.

Before the first item enqueues, any deferred direct enqueue and close
are registered behind it on its same blocked chunk in occurrence order.
If it wakes between arrivals, already executed effects precede the
remaining ones. There is no later model to replace the tail and no
later same-handle occurrence after C to bypass the cleared pointer.
The proposed effect transfer requires each append to take the next
ready owner and native reads to drain the enqueued values in order
before observing done. The logical
append for the terminal means the close effect, not that a reader has
already received done.

### B3: Map iterator slots before projecting the logical prefix

This rule is prose-only. The first two next calls take item slots 1 and
2 and the third takes the return slot, whether the calls reserve chunks
early or consume stored results late. Each occurrence assigns its own
slot once, independent of reservation or wake order. C assigns slot 3.
That assignment is not readiness while its return model still waits.
An initialized result can be retained for late demand.

Grant an ordinal when its own indexed result is ready, including a
ready retained result. Each successful settlement of a call in 1–3
observes that slot's certified value. After a readiness change, append
the increase in the longest consecutive ready prefix starting at 1,
in increasing ordinal order. Equivalently, let `k` be the greatest
length with all slots 1 through `k` ready and retain the log
`[(i, C(i)) for i in 1..k]`. Readiness is monotone, so one concrete
step can grant and then append several entries, or grant and append
none. A settled second call with slot 1 still blocked publishes
nothing in this log. A ready return can also wait in this projection
without waiting to settle its native call. Every append has its own
certificate and the terminal enters the log only when all three
slots are ready.

Calls beyond 3 are outside the index. C can settle already reserved
extras with `{done: true, value: undefined}` while the return is still
blocked. Later extra calls at the closed boundary have the same result.
Neither creates another ordinal, pays the return's debt, or completes
the logical prefix. Do not import the stream's effect gate into native
iterator settlement or infer notification order from the logical log.

### B4: Keep service separate from safety

This rule is prose-only. The proposed mappings must preserve certified prefixes even when
work stalls. The open comparison requires designated observations
to agree across completing schedules of the same shape and certificate.

For drain, assume successful producer reads and Blob work, service of
Writable backpressure, full in-order delivery of the generated word
under admissible slicing, and service of the required writer and
controller work. Assume the demand and result initialization needed
for the projection. The proposed completion transfer uses the acyclic closure cases of
LLP 0100 and the ordered-effect and indexed-result cases of LLP 0101. A full external observation
also needs stream reader demand through done or iterator calls through
the return and service of their results. No extra iterator call is
required. Neither transport EOF, handle availability, C receipt nor
an extra done result is the completion test.

## Boundary contract

Use only LLP 0101's ordinary object ReadableStream and single-shot
async generator with one possibly blocked plain item, one direct item
and local C. Preserve its stable native inputs, definition installation,
fresh constructor placements, independent Blob tasks, successful
outcomes and no competing readers, mutation, import, external argument
or debug dependency. The source argument is at Node webpack's pinned webpack
Node version. React 19.3.1 is a fixture cross-check only. The open bridge concerns allowed slicing and service timing of these
shapes under those hypotheses.

## Sources

- [LLP 0100](0100-flight-row-completion.explainer.md) supplies the
  complete-occurrence and ready-site boundary and acyclic normal form.
- [LLP 0101](0101-flight-ordered-completion.explainer.md) supplies the
  audited producer roles, stream effects, iterator slots and normal EOF.
- [LLP 0102](0102-ordered-sequence-composition.explainer.md) supplies
  the ordinal certificate, prefix proof and separate drain premises.
- [INV-WIRE](0090-flight.explainer.md#b1-wire-composition-covers-the-successful-strong-reference-slice) supplies the contract-wide wire scope.

## Invariants

No new checked invariants. B1–B4 explain the proposed concrete transfer of the abstract
premises. See [R-244](0412-native-sequence.explainer.md#r-244) for the joint check.

## Model

LLP 0101 checks bounded framing, writer gates, effect order and slot
assignment for the audited shapes. LLP 0102 checks the abstract
certificate adapter on a different, bounded writer graph. These checks
are complementary, not a joint model of the native implementation.
The additional NativeTransfer model checks the correspondence
with the joint native observations under the premises in LLP 0412.

## Rulings

All legal arrival orders must agree. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin)
records the counted failures. No new equivalence waiver or downstream rendering
implication follows. In particular, the bridge does not establish decoded convergence's separate
renderer correspondence and delivery-history premises.

## Verification and completion

Baseline `046c3d73ceaa613e9d3be378c0038b75d15736a3` supplies the audited
inputs. Reuse the sealed abstract adapter evidence (SHA256 of
SHA256SUMS `68971c65cbf482bddd902c81a1a39c0527c50084adbcf282192f5e0099037840`)
and the separate exact-commit decoded convergence verification (SHA256 of SHA256SUMS
`dc4022560ea60bd19bacce76db6eaf2ae65bd0b0836ba198986d86bfc8463138`).
These are prior results, not new runtime or model runs for this bridge.

**Protocol-wide limits.** The contract does not establish a full
in-scope authored round-trip argument or completed decoded-model
convergence across all legal schedules under existing equivalences.
The limits include general producer roles and installation
(including ordinary direct results and final empty direct placements
beyond the proved cases), multiple queued blocked model successors,
and cyclic or lazy writer debt. The successful local terminal argument
does not cover rejection, cancellation or other unsuccessful lifecycle
interactions. A protocol-wide downstream result is outside this bridge
unless it separately establishes the decoded convergence premises and renderer
correspondence for the cases it claims. Neither bounded model discharges
these limits.

**Independent Flight units.** Byte-prefix/BYOB controller composition
and cross-channel close, client-module preload/require and bound-reference
argument service and identity with Node webpack, and the debug sideband's
independence guards and endpoint service can be specified independently.
They are not prerequisites of this bridge. Where the protocol-wide scope
includes those channels or dependencies, their corresponding refinement
obligations remain open as well. Bundler integration outside Node webpack and
the server-action round are not prerequisites for this result or
grounds to reopen Wire here.
