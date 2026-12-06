# Certified Flight lifecycle and owed service

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node main response (Q18) and abstract result channels (Plan 9)

## Intent and status

Compose result ownership with complete delivery and observation without
identifying producer settlement, server publication, client receipt, local
effect, response close or service. This is an abstract refinement with
separate concrete bridge fragments, not a joint React implementation model.

## Behaviour

### B1: Producer facts have stable owners

TLA tree/l4/flight-lifecycle/FlightLifecycle.tla#Owned

A task owns one result site. An object stream owns ordered item sites and
one final terminal site. A site is a channel and an ordinal, never a
payload, temporary outline address, callback or read request. Certify
values and producer outcomes before comparing schedules. The model uses
the site as an opaque payload token. A task can succeed, fail or be
aborted. A stream producer can complete normally or fail after a finite
prefix. The chosen item count in a failing stream certifies only that
prefix, not unread application input. A prepared fact is immutable.
Publishing it does not give ownership to a reference, and a shared
physical error need not mean a shared cancellation site.

### B2: Complete close marks delivery, not a local effect

TLA tree/l4/flight-lifecycle/FlightLifecycle.tla#Delivered
TLA tree/l4/flight-lifecycle/FlightLifecycle.tla#CloseIsSilent

The receiver consumes exactly a prefix of the publication word, even
when distinct channels publish in different orders. Normal close in
this complete-input abstraction requires delivery of every certified
site and changes only transport state. For a stream, receive of a
terminal is not its effect. For a task, retaining a result is not
observing it. Neither local effect nor late demand needs an open
transport. An incomplete response is outside this close rule, not a
successful drain or a producer error.

### B3: Failure, successful drain and local cancellation are different

TLA tree/l4/flight-lifecycle/FlightLifecycle.tla#Observed
TLA tree/l4/flight-lifecycle/FlightLifecycle.tla#DiscardFreezes

A task's received outcome serves a waiting or late subscriber. In the
coarse observation both producer failure and abort can reject, but
neither can turn into a value and their producer facts are not equal.
A stream's applied effects run in occurrence order. Success preserves
the unread queue until drained. Failure preserves fulfilled reads,
discards the unread queue and rejects the next serviced request, whether
pending or late. A reader cancel after successful local close with
unread items discards locally and no further item may be read. It does
not change the successful producer fact or send a request abort. The
projection stops at the first observed terminal, and covers one
outstanding stream read and a single task subscription per site.

### B4: Owed reads need service

TLA tree/l4/flight-lifecycle/FlightLifecycle.tla#OwedService
TLA tree/l4/flight-lifecycle/FlightLifecycle.tla#PostCloseService

An owed read is a pending request with an available result, next item
or applied terminal. It is not any outstanding producer task or an
unissued read. Once owed, a request is serviceable until settled.
Complete transport close plus a pending demand also implies eventual
settlement **if** received effects and service progress. A request
issued after close owes the same work as one already pending there.
No completion follows if the caller never demands, the producer
does not finish, input does not arrive, or required work is not serviced.

## Boundary contract

The abstract relation takes admitted channels and finite certificates
with no size cap. It starts after handle identity is fixed. Publish
means append a certified occurrence to an abstract output word, not
expose a public value. Deliver means receive the corresponding complete
occurrence, not receive an arbitrary byte fragment. Grant records
readiness independently of receipt and can follow close. The model
projects grants to a per-channel ready prefix, hiding any ready site
behind its first unresolved predecessor. Installation, framing, writer
readiness and ordered effects through delayed work are premises of a
bridge, not consequences of FIFO. A retained model with a certified
recipe and no unresolved external input can be granted even before
its lazy initialization, which is part of Serve. Apply makes a stream occurrence
available or installs its local terminal. Serve provides a task result
or one stream read. Synchronous concrete steps may realize several of
these transitions. The abstraction retains successful item observations
and the terminal class, not errors' full payloads or diagnostic identity.

For concrete correspondence use only the audited ordinary webpack Node
producer and client, functioning main transport, default non-partial
mode, and the shapes in the source ledger below. No stream producer
cancellation action or coupled request-abort/client-cancel action is
assumed. An abstract mixed instance is not evidence that a new
combination of concrete producer roles is admitted.

## Sources

| Existing audited input | What it supplies, and where the bridge stops |
|---|---|
| [LLP 0107](0107-flight-ordinary-certificate.explainer.md) and [LLP 0106](0106-flight-text-result.explainer.md) | Root and strong Promise success owners, ready definitions, stable aliases and retention. Under their framing and installation premises, move each complete prepared result to the same task site. A handle is not the result and a definition is not a second result. |
| [LLP 0091](0091-flight-server.explainer.md), [server audit](../docs/support/flight-server-round-1.md) | Native Promise rejection and accepted request abort are distinct producer facts in the audited ordinary task cases. Abort preserves ready outcomes and cancels pending slots, even when their encodings refer to one shared error. The producer projection establishes these facts and their delivery to the destination, not downstream abort service. |
| [LLP 0092](0092-flight-client.explainer.md), [client audit](../docs/support/flight-client-round-2.md) | Ordinary model and per-slot error receipt, retained late results, and rejection of an absent slot at close. An explicit audited ordinary error row maps to task failure service. An absent-row error cannot stand in for a delivered abort. The common-error/reference cancellation path still needs its own client composition and late-demand bridge. |
| [LLP 0094](0094-flight-ordered-terminal.explainer.md) B1–B4 and [LLP 0103](0103-flight-sequence-bridge.explainer.md) | Successful object stream drains, ordinary producer rejection after successful item models, and local reader cancel after successful close with an unread queue. The ordered effect and normal EOF arguments apply only with the audited readiness/installation premises. End may sweep unrelated unresolved chunks, so its silence is a projection for complete admitted sites, not a claim of global silence. |

The source arguments are pinned to Q18. Existing React 19.3.1 runs are
black-box controls, not a proof at that release. The iterator result
discipline of LLP 0094 is intentionally not mapped to the stream discard
rule. Its error rejects the terminal slot and already reserved extra
slots, while future extra calls return done. A corresponding reusable
iterator service relation must retain that reservation frontier and
indexed ownership rather than impute controller queue or notification
order. Byte-prefix and BYOB obligations are also separate.

## Invariants

- INV-OWNER — TLA tree/l4/flight-lifecycle/FlightLifecycle.tla#Owned
- INV-DELIVERY — TLA tree/l4/flight-lifecycle/FlightLifecycle.tla#Delivered
- INV-OBSERVATION — TLA tree/l4/flight-lifecycle/FlightLifecycle.tla#Observed

## Model

### Compositional argument

Project a publication word to each channel by deleting all other
occurrences. The empty projection is a prefix of that channel's
certificate. Each publish extends exactly one projection by its next
prepared site, preserving the other projections. Taking the transport
prefix commutes with projecting in the sense that each result is a
prefix of that channel's publication projection. At complete close all
are the full certificates. This does not require swapping concrete
writes or callbacks. Independent channel instances compose by that
projection provided joint transitions refine the occurrence/observation
steps or stutter, and close uses the joint delivery predicate. Shared
definitions or other cross-channel dependencies must be discharged at
the boundary, not assumed independent on the wire.

For a stream, until discard, the observed item prefix followed by its
unread queue equals the applied item prefix. Apply appends the next
item, and Serve removes the head. Success leaves that invariant
unchanged at the terminal. Failure or admitted cancellation discards
the queue but leaves the observed prefix immutable. For a task, delivery
installs its sole certified result and later service cannot invent a
different outcome. Close never extends these observations. Induction
proves the product invariant for arbitrary finite admitted certificates,
not just the sizes in TLC. Comparing full successful drains (without
local cancel) gives the whole item certificate and done. For failure
or cancel, equality of the observed prefix requires the same consumed
cut. For example, in the abstract failing case a serviced item read
before error preserves that item, while a first read after error rejects
without it. This rejects unconditional unsuccessful trace agreement,
not Q62's completed decoded-model requirement. Cancellation's done
also does not certify a full drain.

At complete close use a finite rank of received but ungranted
sites plus unapplied stream sites. If grants remain, Grant is
enabled until it decreases their count. The corresponding abstract
service premise requires the concrete writers to actually supply
those grants, not merely to have returned a handle. With a granted
next stream occurrence, Apply remains enabled until it reduces the
second count. Neither can increase the total rank. Once a request is owed, more
effects may change its answer (e.g. from the next item to rejection)
but cannot disable Serve. Grant and Apply service reduce the rank to zero
if needed, and Serve service discharges the request. Other channels
do not increase this rank or steal the pending demand. The checked
spec uses per-channel weak fairness only for Grant, Apply and Serve. It
does not assume producer, publish, delivery, close or demand fairness,
or prove that any runtime scheduler supplies it. Full service also
needs the caller to issue the finite sequence of reads through the
chosen terminal.

### Obligation ledger

- **Discharged in the abstraction.** Ownership, FIFO prefix
  preservation, silent complete close, success drain, error and cancel
  discard, retained late demand and conditional owed service.
  These compose without a channel-count or item-count cutoff.
- **Discharged at specific concrete cuts.** Certified successful
  ordinary model results with the previously proved framing/writer
  applicability. Explicit ordinary task rejection with retained error
  receipt. Object-stream success, ordinary producer error, and
  post-success reader cancellation under the audited controller and
  complete-input premises. Producer-side request abort accounting,
  including shared-error ownership, ends at the server projection.
- **Retained.** Per-word producer classification and framing
  representability (including metadata), definition installation and
  any writer grants behind complete receipt. Complete close needs
  full FIFO transport service, and actual observation needs effect,
  reader and initialization service. Still open are the concrete
  shared-error abort-to-client bridge and wider abort or cancellation
  timing/coupling, incomplete or failed transport, broader direct and
  final empty placements, multiple blocked successors and cyclic/lazy
  debts, wider byte-controller or cross-channel close, and module,
  argument, ledger and debug dependencies. Neither full authored
  round-trip nor Q61 renderer correspondence follows.
- **Rejected as proof rules.** Treating EOF as a result, a controller
  effect, an implicit failure or a service step for these admitted
  sites. Treating a rejection as proof of abort, local cancel as a
  server signal, transport drain as reader drain, or conditional
  service as unconditional convergence. A missing premise is not a
  demonstrated discrepant completed pair.

## Rulings

Q1–Q61 and R-088 remain unchanged. Q62's round-wide quantifier is
unrelaxed and there is no qualified pass. Q63 is next. This is neither
a new scope restriction nor a cutoff based on graph, item, word or
partition size.

## Verification and completion

Run `pnpm exec sh scripts/check-flight-lifecycle.sh "$tlc_jar" "$report_dir"`.
The Q48 configs use one task and one stream with one and two item
sites respectively. Both vary the certified outcomes and explore
early and late demands. Negative controls test foreign ownership,
out-of-order delivery, premature close, draining discarded data,
removing Serve fairness, EOF applying local effects and a producer
error returning done. The controls mutate the abstract relation only.

This unit reuses the committed ordinary evidence at baseline
`fe6250cb47bd6a238f62d7a9e5d5fd82f08d2ce8` and the prior framing
audit SHA256SUMS digest
`adfe7cf44ac867cf71c90bb1444930d6e2839fb9456128af09733e0559002471`.
It adds no runtime or wire tests.
