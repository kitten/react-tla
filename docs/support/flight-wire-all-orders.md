# Plan 9 round 3 schedule proof and evidence limits

[Q62](../decisions.md) closes the landing decision, not INV-WIRE.
There is no qualified pass. Q61 and [R-088](rulings.md#r-088) are unchanged.

## Quantified coverage

Fix any in-scope authored input and outcomes, and fix the Q18 binding and
mode. Let S be its protocol-legal schedules. A schedule includes the
producer's legal publication choices, delivery of each generated channel
word in order, and legal demand and service steps. Slicing a word does not
permute its bytes. Different publication orders can give different words.
A logical row replay is not evidence that a producer can emit its order.
Use only the partial orders and interleavings justified for the particular
interface. In particular, legality does not mean that all permutations of
distinct IDs are legal. It is also not defined by whether a run succeeds
or fits the proposed source correspondence below.

The convergence obligation is for every pair in S with completed decoded
observations, including pairs with different generated words. It compares
the whole designated observation, including observed identity relations
and terminal observations, not times of publication. Under Q63 it includes
all serviced consumer `next()` outcomes, including beyond each reader’s
first rejection and on late calls into retained slots. The [audited
rejecting X pair](flight-wire-coverage-matrix.md#q63-rejecting-repeatable-iterable)
fails this requirement. This is separate from
proving completion when owed service is provided and from comparing to the
authored input under the existing round-trip projections.

The committed lemmas give the following universal, conditional result for
every finite instance, with no bound on the number of occurrences, sites
or ordinals at the abstract boundary:

1. **Framing.** For every complete word in the benign framing domain of
   [LLP 0100](../../llp/0100-flight-row-completion.explainer.md) and every
   admissible in-order partition of that word, the ordinary completion
   interface supplies the same word of occurrence keys and payloads.
   At corresponding consumed-byte offsets, compare the **normalized pair**
   of completed occurrences and framing residue. If one parser is poised
   just past an empty length row's comma, normalize by appending that
   empty occurrence to the completed prefix **and** resetting the residue
   to row start at the same offset. The parser that already dispatched it
   has exactly this pair. This is a comparison of framing states, not a
   grant of runtime readiness. For the actual deferred dispatch require
   later nonempty input and service as in LLP 0100. Do not apply the
   normalization to justify dispatch at EOF with no such input. This is not independence from
   choosing a different word, or an assertion about partial byte-stream
   effects or truncation.
2. **Values.** Fix the occurrence-to-site mapping, immutable payloads,
   uniquely owned writer sites, ordered reads, and deterministic local
   operations of the finite acyclic adapter in
   [LLP 0102](../../llp/0102-ordered-sequence-composition.explainer.md).
   For *every* schedule of occurrence completion and demand that projects
   to these interfaces, site commits are one-shot, require all owed inputs,
   and agree with the rank-recursive normal form. A lower-rank prerequisite
   cannot be replaced by an uncommitted projection. The same site-slot
   names must preserve and reflect identity throughout the observation.
   Thus even two different legal occurrence orders give equal projections
   if they supply this same abstract instance. This does not infer a common
   instance from the mere fact that two words decode.
3. **Ordered observations.** For each fixed finite index and precomputed
   certificate, quantify over all batches and timings of sound readiness
   grants, legal publications and stutters. The ready set grows with fixed
   values. The published prefix of length k is exactly certificate
   positions 1 through k. The only extension appends the next ready
   position. The unique terminal owns the last position, even when there
   are zero items. Thus every completing pair has the full same certificate.
   For each audited shape *separately*, the
   [LLP 0103 bridge](../../llp/0103-flight-sequence-bridge.explainer.md)
   instantiates this for all allowed slicing and service timing within its
   hypotheses. Stream effects and iterator indexed results have different
   projections. Settlement order is not the iterator's logical prefix.
4. **Service.** After delivery and any external work required by the
   adapter, a least-rank uncommitted site in the demanded closure has its
   prerequisites. If these commits are eventually served, that finite
   closure empties. Eventual grant and successive publication service then
   drain the index. The concrete bridge also needs the specified demand
   and result service. Neither EOF nor terminal receipt proves completion.
   No fairness claim is made for arbitrary native schedules.

Together these prove equality for every pair of schedules admitted by a
proved refinement to the same instance. They do not restrict S to such
pairs. To extend to all of S, establish the producer correspondence and
refinement for every member of S, or cover remaining pairs by other proofs
or a justified finite reduction. Results for two fragments with different
certificates do not establish agreement on their union.

## Q60 reduction test

A finite check of a slice represents all sizes only if it preserves the
violation in question. For convergence, every violating legal completing
pair must map to a pair checked at the bound with the same shared input
constraints, legality, completion and an observable difference. For a
progress claim the reduction must separately preserve a fair failure to
complete. A finite alphabet or a check that removes an explorer budget is
not such an argument.

There is an exact finite **local** reduction for the abstract certified
prefix step above. Given the inductive invariant, stutter and grants leave
the prefix intact, regardless of the grant batch size. At a proposed
publish, first ask whether a next ordinal exists. If not, no append is
permitted. If it exists but is not ready, no append is permitted either.
Otherwise the appended entry is the fixed next certificate entry. The
next owner is either an item, which extends the proper prefix, or the
terminal, which produces the full log. This is
exhaustive for k = 0, k = n+1 and arbitrary n because the transition reads
no other index positions, the grant contract holds for every ordinal,
and the invariant already summarizes the old prefix. Induction lifts
these cases to every length. This is a reduction for one abstract safety
obligation, not a cutoff for the concrete refinement or for drain.
Likewise, fixed-graph normal form uses induction at every rank, not a
bound on graph depth.

Another possible reduction would connect legal orders by adjacent swaps.
For the linear extensions of one fixed finite partial order, one can
move the first event of the target extension leftwards past incomparable
events, then repeat on the remaining suffix. Predecessors of that target
event must already be fixed, and a successor could not stand before it
in a legal extension. This proves connectivity only for that schedule
family. A convergence proof by this route still needs every swap to
preserve both legality and observations in context, including remaining
service, and a correspondence between compared words. There is no such
round-wide argument here. For example, treating two occurrences as
interchangeable merely because their payloads agree forgets their distinct
owners. Treating all IDs as symmetric does not preserve dependency shape,
shared identity, or terminal roles. Bounds on cyclic fixture size,
successor count or demand positions therefore remain regression coverage.
No stabilization theorem for those dimensions is established.

## Independent abstract obligation discharged

A byte observer can be composed with the sequence view at a disjoint
interface. Fix an independently certified finite byte sequence B and
expose bytes in order. Require each successful positive read to return
exactly the next unconsumed slice, of a length allowed by that read,
and advance a single consumed offset. Zero-length observations do not
advance the offset. A successful completed drain observes done after
consuming all of B. Induction on the reads shows that the concatenation
of returned byte slices is exactly the prefix of B at that offset.
Two completed drains therefore agree on bytes, including for empty B,
without equating boundaries (R-089).

If each joint step projects to certified sequence steps and these byte
observer steps or to stutters, the product of their prefix invariants
holds by induction, for any legal interleaving and any sizes. Require
joint completion to include both local completion predicates. This
proves the projected pair agrees, not the full model if it observes
other state or cross-component identities. It does not assume independent
scheduling. [LLP 0104](../../llp/0104-flight-byte-object-product.explainer.md)
instantiates this product for one authored family on a single main
response. The family argument describes a common certificate even when the
generated words differ. Response close supplies neither component's
service, and this is not an independent sideband close theorem.

## Evidence and remaining obligations

- **Established counterexample to a stronger claim.** The committed
  [R-088 report](flight-wire-round-3.md) gives two independently produced
  legal schedules with the same completed decoded model and different
  final trees for a renderer that stores reveal history. This contradicts
  unconditional fixed-input final-tree equality. It does not contradict
  Q61 as ruled or the decoded-model guarantee. The committed round-trip
  loss rulings likewise document failures of stronger, unprojected
  comparisons, not exceptions to decoded convergence.
- **Tentative for this record.** The committed LLP 0093 correspondence boundary
  flags a possible decoded own-field-presence discrepancy. R-087 is a
  round-trip qualification and could not dismiss a real difference
  between completed schedules. This record does not verify that the
  candidate gives two legal completed observations with fixed authored
  inputs and outcomes. It is neither an established counterexample to
  INV-WIRE here nor evidence for convergence.
- **Open.** No supplied audited result closes general producer word
  correspondence or the decoder refinement outside the stated slices.
  In particular, the broader direct result and final empty item roles,
  multiple blocked model successors, general cyclic or lazy writer debt,
  unsuccessful terminal and cancellation behavior, native byte-controller
  composition and cross-channel close beyond LLP 0104, and in-scope module, argument,
  ledger and debug dependencies need separate coverage. The full authored
  round-trip and Q61 renderer correspondence also remain separate
  obligations. Neither silence about a schedule nor the lack of a
  confirmed counterexample discharges any obligation.

The prior sequence bridge and exact Q61 verification remain separate.
Their SHA256SUMS digests are
`2a9e8e0a17cf8fb73a697d9bc4237bd01cc6f404dd908e7fdc79a3ddbf148b52`
and `dc4022560ea60bd19bacce76db6eaf2ae65bd0b0836ba198986d86bfc8463138`,
respectively. This note adds static arguments and a coverage accounting,
not runtime results or a round-wide Q60 cutoff.

### Ordinary producer correspondence

[LLP 0107](../../llp/0107-flight-ordinary-certificate.explainer.md) supplies
one common instance for finite ordinary addressable records and dense
arrays with ordinary leaves and successful native Promise fields, only
when each compared word independently meets LLP 0100's framing range.
Successful producer drain does not establish that premise. Opposite
settlements can move the first materialization of a shared object
between tasks, changing reference paths and definition IDs. The
certificate names authored identities and result slots instead. Fresh
definitions install before lookup, and same-row aliases are local
patches from materialized slots, not a general chunk-cycle rule.
The digit-fold and local writer arguments separate framing range from
abstract shape size. They supply no Q60 reduction for legal completing
pairs outside the proved refinement. Coverage of such pairs remains an
obligation under the unchanged Q62 quantifier. This audit establishes
no completed-pair discrepancy. The remaining producer, service and
observation obligations above are unchanged.

### Joint producer-word certificate

[LLP 0134](../../llp/0134-flight-producer-word-certificate.explainer.md)
composes the audited family certificates in one main-only production
response. A token induction bounds reservations across interleaved
walks. A rank induction grants every destination from retained
answers, including a registry symbol definition that arrives after
its reader. It classifies each input once, in order: the exact
audited Q64 input, then the covered domain, else open. Other
rejecting X inputs with surplus calls are open, not Q64. It gives no
claim for open inputs and no Q60 cutoff. Its finite model checks are
regressions of the abstract rules, not source correspondence.

### Main flush cut

[LLP 0135](../../llp/0135-flight-flush-cut.explainer.md) states the
cut of one main Node flush for any queue contents and write results
over a healthy writable. Order within a queue, atomic pairs, flush
order and ledger before later loops are invariant. Import, hint and
debug before later loops, and regular before error, need a local
premise. The lemma covers no producer family by itself and adds no
gate result.

### Rejecting X over a healthy writable

[LLP 0136](../../llp/0136-flight-rejecting-x-flush.explainer.md)
composes the flush cut with the LLP 0130 controller for Ordinary
Rejecting X with scalar yields. With no item owed at E, the LLP 0130
B6–B9 result holds without the accepting writable. No flush stops on X
or the root. Short authors, including every author with at most one
item, owe no item for every write result. With an owed item, the
source gives an earlier rejection and late items after it. That case
needs a first `false` on a write-bearing item entry before the last
item of the flush that submits E. LLP 0137 shows that a Node writable
can return it there for one given flush. No whole run that reaches
such a flush is shown. The healthy write results are already admitted
schedules under LLP 0112 B13, so no scope decision is open. It adds no
gate result, extends no ruling, claims no new disagreement and leaves
Q62 open.

### Sampled capacity

[LLP 0137](../../llp/0137-flight-sampled-capacity.explainer.md)
states which entries of one main Node flush can take the first sampled
`false`: only entries that make a direct write, a view overflow or an
exact fill. The tail write and staged entries change no sample. For one
flush, the sealed Node v24.12.0 writable source admits the first
`false` on each such entry. It composes no whole run.

### Late pipe and an owed item

[LLP 0138](../../llp/0138-flight-late-pipe-owed-item.explainer.md)
composes one whole run for Ordinary Rejecting X with a 4080-byte
string item and a `null` item. The writable, its high-water mark of at
most 4094 and its sink are fixed. A pipe after E is queued gives one
flush that stops on the first item, submits E and owes the second item.
A pipe before the first pass owes no item. Pipe time is an admitted
schedule parameter (LLP 0112 B12). The second call of a reader is
fulfilled in one run and rejected in the other. This is in the
designated prefix, so it is not the Q64 pair. Q65 admits both pipe
times and rules this pair a React bug at the pin, allowed as one
counted FAIL. LLP 0138 B8 checks both complete schedules as abstract
model runs. Larger fixed high-water marks and other authors stay open.

### Arbitrary-finite rejecting X client law

[LLP 0139](../../llp/0139-flight-rejecting-x-induction.explainer.md)
proves `OwedMatchesClient`, `Storage` and `ObservationLaw` of the
LLP 0136 abstract model for every finite size, by induction over its
producer, flush, receipt and call steps. Settled cells never change,
so each serviced site, surplus and late reads included, has a fixed
outcome. The law maps to the pinned controller indexing. It holds for
every admissible abstract cut and proves no concrete reachability,
no service and no Q60 reduction. It adds no gate result.

### Complete receipt for rejecting X

[LLP 0140](../../llp/0140-flight-rejecting-x-receipt.explainer.md)
proves complete receipt of the same abstract model for every finite
size, under weak fairness of its producer, flush and dispatch steps,
by a decreasing work measure. Reader calls are demand with no
fairness. With LLP 0139, every issued call site settles and keeps its
outcome. Without dispatch of a final empty owed item, which LLP 0136
B5 leaves open, the rest of the word is still received and every
issued site still settles. It proves no listener service, no concrete
reachability and no Q60 reduction. It adds no gate result.

### Observation service for iterator cells

[LLP 0141](../../llp/0141-flight-observation-service.explainer.md)
derives from the pinned production client when a registration on an
iterator cell is notified. A direct `then` acts on the state at the
call. Native promise assimilation is a promise job that makes one
such registration. A retained model recipe is not an outcome until it
initializes. In the normal service domain (returning callbacks, a
finite program and admitted states), each registration on a settled
cell gets at most one call, with the outcome of that cell. It gets
exactly one when it is a native assimilation or its matching function
is present, given successful initialization of each recipe and, for
native assimilation, host job service. The abstract model
`FlightObservationService` checks these claims at fixed sizes under
explicit fairness. Its local `NativeContinuation` property checks that
each native notification consumes the head J2 job with the native
promise already settled. Concrete host checkpoints and cross-cell
ordering remain source arguments. With LLP 0140 every
notified registration on an issued Ordinary Rejecting X site sees the
LLP 0139 value, and it gives the observation part of LLP 0110 B6 and LLP 0130
B5. The observation is a function of the site outcomes, so the Q64
and Q65 failures stay. It makes no claim for throwing callbacks. It
proves no settlement, no concrete
reachability and no Q60 reduction. It adds no gate result.

### Resource hints beside the ordinary DAG

[LLP 0142](../../llp/0142-flight-ordinary-hints.explainer.md) adds one
synchronous server component at the first root field of the LLP 0107
main-only production DAG. It makes public `react-dom` hint calls whose
strings do not begin with `$`. From pinned source, each new key queues
one hint row with no ID and no length, and the client dispatches it
without reading or writing a chunk. The decoded observation is the
LLP 0107 observation with that field `null`, and every completed run
dispatches the certified hint list in order before EOF. All hints are
dispatched before the first model row only with an accepting writable
or a hint byte bound (LLP 0135 B5, LLP 0137 B3). Hint strings that
begin with `$`, other hint sites and late hints stay open. Its B10
refines the flush to the hint and regular loops at bounded sizes and
derives the byte bound there. It does not decide whether INV-WIRE
includes the dispatch list. It adds no gate result.

[LLP 0143](../../llp/0143-flight-iterator-hints.explainer.md) puts the
same hint site beside one successful LLP 0126 async generator whose
yields are strings and whose return is `undefined`. Each yield is a
regular text header and content pair. It proves that the base input,
with field `h` set to `null`, is an LLP 0126 certificate, that no hint
byte falls inside a pair, and that the accepted word with its hint
rows erased is the base word. The decoded observation, the iterator
included, is that of the base input. This is a statement about words,
not a replay of the same host writes. The hint priority needs the
same premises as LLP 0142. Its B8 extends the loop refinement with
pairs at bounded sizes. Hints while the stream is open and other
yields stay open. It adds no gate result. Its B6 re-splits the client
byte slices after erasure: when a hint byte completes an empty text
row, the first byte of the next regular row moves to that slice, so
each slice completes the same regular rows. This keeps the decoded
observation, not the parser state or the byte slices.

[LLP 0144](../../llp/0144-flight-generator-hints.explainer.md) adds
hint calls that the generator makes before it first suspends. They
run inside the root render with the request set, so they join the
certified list and reduce to LLP 0143. Calls after a later suspension,
between string yields, need the request store in later Promise jobs.
The pinned source does not decide that, so they stay open. It adds no
gate result.

[LLP 0145](../../llp/0145-flight-iterator-scalar-return.explainer.md)
lets that generator return a scalar: `null`, a boolean, a finite
number other than `-0`, or a short string without a leading `$`. The
done reaction queues a writer row at ID 2 and then `C` with `"$2"` in
one job, so a cut between them is a pressure cut. The client completes
the writer row first, and only the done cell reads it. After erasure
the writer row is the successor of the last empty text row. It adds no
gate result.

[LLP 0146](../../llp/0146-flight-publication-block.explainer.md)
states the return argument as a lemma for a finite publication block:
regular entries that one job pushes with no flush or user code between
them. The whole block is queued before a flush submits any entry, a
cut inside it is a pressure cut, no close falls inside it, and the
client completes it in push order.
[LLP 0147](../../llp/0147-flight-iterator-record-return.explainer.md)
applies it to a short fresh record return with Rscalar fields. Neither
adds a gate result.

[LLP 0148](../../llp/0148-flight-iterator-long-text-return.explainer.md)
applies it to a return string of 1024 or more units: a block of three,
the text definition pair at ID 3, the writer row `2:"$3"` and the done
row. Cuts after the pair and after the writer row are pressure cuts,
and the text chunk is initialized at every read. It also corrects the
ledger statement of LLPs 0142–0147: the pinned experimental build has
the Flight ledger flag on, and the families make no authored ledger
use. It adds no gate result.

[LLP 0149](../../llp/0149-flight-iterator-record-long-fields.explainer.md)
applies it to a record return with `p ≥ 1` long text fields: a block of
`p + 2`, the text definition pairs at IDs `3, …, p + 2` in field order,
the writer row `2:{…}` and the done row. It states the local conditions
for a pressure cut at each interior boundary, not their reachability in
whole runs. It adds no gate result.

[LLP 0150](../../llp/0150-flight-iterator-record-yield.explainer.md)
gives the first admitted producer of a block that later regular
entries follow: a fresh record yield with `p ≥ 1` long text fields.
The yield goes directly to the row emitter, with no outline and no
dedupe entry, so its block is the text definition pairs at IDs
`2, …, p + 1` and the yield row `1:{…}`. Later text pairs and `C`
follow it. It states cut conditions at each boundary, not their
reachability in whole runs. It adds no gate result.

[LLP 0151](../../llp/0151-flight-iterator-record-yields.explainer.md)
extends it to any finite number of distinct fresh record yields with
long text fields, between any admitted text yields. An induction over
the items keeps the next ID, the dedupe map, the debt and the client
cells in a fixed form, so block `i` has the next `pi` IDs and its own
owner, and the client completes the blocks in push order. The explanation
covers every finite size. The models check fixed sizes only, and the
cut conditions stay conditional. Its B11 derives the blocks from the
authored items and checks, at those sizes, that the block and flush
model refines its certificate model and meets its invariants and a
demand-free completion under the mapping. Its B12 adds a bounded
consumer with its own client state and checks reservation, readiness,
identity and, under separate demand and service premises, completion.
Its B13 extends that consumer to the terminal ordinal, with early and
late terminal calls around the client dispatch of `C`, at fixed sizes.
The Q62 coverage requirement is still unmet. It adds no gate result.

[LLP 0152](../../llp/0152-flight-iterator-record-yields-scalar-return.explainer.md)
replaces the `undefined` return of LLP 0151 with a scalar return of
LLP 0145. The done job puts the writer row at ID `2 + P`, directly
before `C`, and only the terminal cell reads it. It keeps the C
submission, the server completion, the actual close and the client
dispatch of `C` apart: a `false` sample on the last entry postpones the
close until `drain`, and the client can dispatch `C` before or after
the close. It checks a refinement to a certificate model at fixed
sizes. It adds no gate result.

[LLP 0153](../../llp/0153-flight-iterator-record-yields-record-return.explainer.md)
replaces that return with a distinct fresh flat record of LLP 0147 and
LLP 0149. The done job writes the dedupe entry of the record at ID
`2 + P`, puts its long fields at the next IDs, and pushes their pairs,
the writer row and `C` in one job. The terminal cell makes a new object
that no item cell holds. The order in which that object and the record
cell objects are made depends on the `then` attachments, not on the
calls alone. It checks a refinement to a certificate model at fixed
sizes, and a split consumer, with each call and its resolve handler as
separate steps, against a split certificate. Its B12 proves the safety
invariants of that certificate by induction at every admitted size. Its
B13 proves by induction at every admitted size that the concrete split
model refines that certificate. Its B14 proves the liveness of both
split models under stated fairness, with full demand only at
`Want = NItems + 1`. It adds no gate result.

[LLP 0154](../../llp/0154-flight-iterator-record-yields-long-text-return.explainer.md)
replaces that return with a long text string of LLP 0148. The done job
puts the outline task at ID `2 + P` with no dedupe entry, the text pair
at `3 + P`, the writer row and `C` in one job. The terminal value is the
string, and no object is made for it. Its B11 carries the prose arguments
of LLP 0153 B12–B14 to the text return. Its finite completion checks
run on the certificate only. It adds no gate result.

[LLP 0155](../../llp/0155-flight-iterator-surplus-next.explainer.md)
explains the proposed successful surplus law for LLPs 0150–0154.
The every-size extension remains open:
call `k` gets item `k`, the terminal at `M + 1` or done with
`undefined`, in every order of rows, calls and attachments, and only
the terminal reads the return writer. A surplus call at or after the
latch of `C` always takes the fast path. Its B10 checks an abstract
client model at fixed profiles. Its B11 composes that client with the
producer models of LLPs 0151–0153 at fixed profiles with calls past
`M + 1`, and checks a refinement to the B10 model. Its B12 adds the
text writer of LLP 0154 and proves that refinement by hand induction,
safety only, for every admitted profile of LLP 0153 with `p ≥ 1` and
of LLP 0154. Its B13 proves the safety laws of the B10 model by hand
induction for every size, and B12 carries them to those profiles only.
Its B16 proves the same refinement for the compositions of LLPs 0151
and 0152. The demand
and split models stay bounded through `M + 1`. Its B14 maps the record
and text compositions to the split certificate of LLP 0153 B11, safety
only, for every admitted profile. Under four fairness obligations and
a program of at least `M + 1` calls, it proves that the image reaches
`STerminates` for every admitted profile. Its B15 proves, for the same
compositions and every admitted profile, that a finite owed program of
calls and `then` calls completes, surplus sites included, as settled
model states and not as callback delivery. Its B16 carries B15 to the
compositions of LLPs 0151 and 0152, with no split projection. It adds
no gate result.

[LLP 0156](../../llp/0156-flight-multiple-iterator-fields.explainer.md)
proves a root with two or more LLP 0126 single-shot iterator fields,
with fresh disjoint outcomes and one reader per handle. The jobs of
different handles read no identity-keyed state of each other. The
shared counter gives fresh IDs in every job order, each stream task
holds its own stop unit so the response does not close early, and each
row at a stream ID routes to its own controller. Its B10 composes the
class with the LLP 0134 Promise, collection, Date and symbol parts in
the ledger-off profile of LLP 0134, with native Promises, valid Dates,
a total ID bound and outcome objects disjoint from the other walks in
both directions. Its B12 bridges the pinned ledger flag for that mixed
input with no authored ledger use: an inductive invariant shows that
the flag adds no ID, pending unit, row, wait or service dependency.
Hints, `X` (until LLP 0157), rejection, aliases across iterator outcomes, authored
ledger use and the excluded lanes stay open. Its `FlightMultiHandle`
model is a finite regression. It adds no gate result.

[LLP 0157](../../llp/0157-flight-repeatable-x-readers-mixed-root.explainer.md)
adds successful repeatable `X` fields, each with any finite number of
readers, to that mixed root beside another admitted successful field.
The iterable is the handle key, and readers reach no server state. Each
`X` handle has one slot array and each reader its own cursor. Every
call settles with the outcome at its ordinal, and readers share the
designated cells. Surplus cells are shared only when reserved before
`C`, so a call after `C` can read a retained cell. Wrapper and chunk
identity stay outside the observation by LLP 0126 B1, and the LLP
states the exact dependency. Its B8 extends the ledger bridge. Its
`FlightRepeatableReaders` model is a finite regression. It adds no
gate result. Its B4 states the wake transient: during the wake of a
fill, cell `w` is already written and `w` is not yet incremented, so the
pending clause of the open lemma holds only at step boundaries, while
the site law holds also inside callbacks. Its B12 describes how the argument
does not use the other field, and gives the corollary for one `X` as
the only root field, with any finite number of readers, in both ledger
profiles.

[LLP 0158](../../llp/0158-flight-blob-leaves-mixed-root.explainer.md)
adds benign public Blob leaves to the outcomes of the single-shot and
`X` fields of that mixed root, with at least two iterator fields. Each
Blob task holds a pending unit until its retry, and a work batch can
retry Blob tasks of several handles and Promise tasks in ping order. The
argument uses four order facts: whole blocks, each input block after
the job that made its task, the chain of each handle and the FIFO
queue. Blob edges stay inside the outcome subgraph of one handle, and
the readers of an `X` share the Blob of a designated cell. If a
subscribed fill parses the cell after the model at `b`, the grant wake
runs inside that fill. If the model at `b` follows the parse, the wake
runs in its dispatch, at a step boundary, and for a deferred return
after the latch. Its B9 extends the ledger bridge
to Blob tasks. Its B12 describes how the argument does not use a second
field, and gives the corollary for one single-shot or `X` field as the
only root field, in both ledger profiles. Its B13 admits several Blob
leaves in one return, and its B14 one iterator field beside an
ordinary part. It has no model and adds no gate result.

[LLP 0159](../../llp/0159-flight-blob-root-fields.explainer.md) adds
fresh unshared benign public Blobs at root fields of that mixed root:
held directly by a field, or as the whole result of an unshared native
Promise held directly by a field. The walk that visits the Blob fixes
the dependency of its holder row on the model at `b` in advance. The
input block is published later, after that holder row, in any order
against the other blocks. A Blob task is one more token of the
LLP 0134 B8 induction and holds a pending unit until its retry. The
root waits only for the relevant dependencies that are missing at its
parse: the base dependencies, and each direct Blob whose model at `b`
has not arrived. It does not wait for a Promise result. With none
missing, the root completes in its parse, in the fill of row 0 or in
the call of the program at a later subscription. Otherwise it
completes in the dispatch of the final writer among the base writers
and the Blob writers. A late root grant only removes schedules in
which a call comes early, so the handle lemmas hold. Its B9 extends
the ledger bridge. Its B12 admits fresh, singly held, acyclic,
non-Proxy nested records and dense arrays with only Blob leaves below
such a field or Promise result. The containers are inline in the holder row and
reserve nothing. Each holder row is one dependency group at every
depth, so the root waits also for each missing Blob of a nested
field. Its B13 admits Blob values of a fresh Map and Blob members of a
fresh Set held directly by a root field. The list outline is retried
inside the root job and queued before the root row. A list waits on
each missing `b`, and the root waits on each such list. Each
collection is constructed once. Its B14 admits such collections at
the end of fresh record and dense array paths below a root field, or
below the result of a fresh Promise held directly by a root field. The
list outline then runs inside the root job or the retry of the
Promise, before its holder row. A collection at a nested slot adds one
dependency to the group of its holder parse only while its list waits,
and the list is an independent chunk with its own group. All fields
share the one root group. Its B15 states one slot and release lemma
for these uses of `createBlob`, `createMap` and `createSet`, also at
the empty key of a model root, and its B16 limits the outline frame
to the admitted sites. Its B17 admits such a collection as the whole
result of a Promise held directly by a root field: the Promise chunk
waits on the list once and gets the collection at the empty-key
release. Its B19 gives one structural induction over successful
finite fresh trees of records, dense arrays, Blobs, Maps with scalar
keys, Sets and fulfilled exact native Promises at any depth, with
short scalar leaves at any position, scalar Set members and empty
records, arrays, Maps and Sets. It discharges the obligations of its
B18 at each site: an inner list row precedes its outer list row, a
waiting inner list adds one dependency to the outer list group, a
Promise at any position has the creator of its holder and adds no
dependency, and a short scalar reserves nothing and adds no
dependency. Blob keys, `undefined`, long strings and the other leaves,
rejecting Promises, trees in handle outcomes and shared nodes stay
open. It has no model and adds no gate result.

[LLP 0160](../../llp/0160-flight-iterator-callback-delivery.explainer.md)
replaces the listener flag with delivered callbacks for the successful
designated and surplus iterator sites of LLPs 0150–0158, in the normal
service domain of LLP 0141. Its B11 carries this to one `X` field as
the only root field (`MX1` of LLP 0157 B12), with eager and late grants
only. A resolve list is detached once and called
once, in list order, with the result object of its cell. Each
registration with a resolve function gets exactly one call, and no
reject function is called. The grant is eager inside the write, late
inside a later `then`, or deferred to the row of the last missing Blob.
The result object is made before every grant, and a `then` with no
resolve function can make it with no call. Only listed order facts
hold. It has no model and adds no gate result.

[LLP 0161](../../llp/0161-flight-chunk-callback-delivery.explainer.md)
gives the same delivery for the root chunk, the Promise chunks and the
list and Blob chunks of LLP 0159, for `MRF` with the admitted base
same-row aliases of LLPs 0107 and 0117. The root and each `$@` chunk
are exposed. A list or Blob chunk is internal-only and holds only
references. An array holds program functions and references together
only on a chunk that the base input exposes and that another row
waits on; this is proved if it occurs, not shown to occur. A wake can
initialize further chunks in the same synchronous step, depth first in
array order. The self references of same-row aliases are patched in
the completion of their own parse, before the chunk is initialized. Each
registration with a resolve function gets exactly one call with the
value of its chunk, and each reference one fulfillment. Eager and
deferred grants are inside row dispatches, before EOF. Only listed
order facts hold. It has no model and adds no gate result.

[LLP 0162](../../llp/0162-flight-final-tree-lift.explainer.md)
lifts completed decoded equality to the final tree under Q61 for one
class: inputs of `MRF` of LLP 0159 B19 over the bases of LLPs
0156–0158, `MX1` included, a fixed call program in the root callback,
and positional boundary renderers on the pinned production DOM client.
React's reads of a chunk are stutters, and Flight delivers each React
registration once with the value of its chunk. React work runs only in
jobs, never inside a Flight client step, under the host
run-to-completion premise. The schedule-dependent React registrations
change neither the program calls, their outcomes nor the decoded
values, whatever step parses each chunk. `MX1`, also as the `MB1`
input with an `X` field and no Blob leaf, is in the class by the
delivery corollary of LLP 0160 B11. Settled
values do not change, under the premise that the traced client write sites are
complete. The surplus wrapper shapes agree on `done` and `value`. The
per-boundary commit argument of LLP 0111 B5 holds for each boundary
and host parent. React service and the absence of React writes to a
chunk stay premises. Its B11 proves the same lift directly for the
hint-free standalone roots of LLPs 0150–0154 with one reader: root
acquisition and delivery from the pinned client, site delivery from
LLP 0160 and completed equality from the family source explanations, with
completion as a premise. It proves that a hint row runs no React
render, commit or scheduling inside a client step, touches no chunk
and writes outside the container, under host premises for the React
DOM dispatcher, and so lifts the input with admitted hints of those
families for the container. It has no model and adds no gate result.

### Round-wide obligation ledger

The [coverage matrix](flight-wire-coverage-matrix.md) maps the producer
and observation roles to their separate delivery, readiness and
completion arguments. It records the shared ordinary installation,
retention and service argument and its limits at the framing and
shared-error abort boundaries. Its
[iterator family ledger](flight-wire-coverage-matrix.md#iterator-family-ledger)
separates source explanations, model-only theorems, finite checks, counted
FAILs and open cells for LLP 0126, LLP 0130 and the iterator
families of LLPs 0136–0154, surplus calls included. It
neither changes the pair quantifier nor supplies a new Q60 cutoff.
