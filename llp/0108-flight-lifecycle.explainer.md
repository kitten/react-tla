# Certified Flight lifecycle and owed service

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node main response (Node webpack) and abstract result channels (Flight)

## Intent and status

**Coverage.** Only the cited finite profiles earn checked credit. See the
[scope of the source arguments](0099-flight-wire-value-eof.explainer.md#intent-and-status).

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
prefix, not unread application input. The outcome certificate stays fixed
on every step, including preparation. Each channel can prepare its next
site and publish its next prepared site independently of demand.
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
transport. Each outstanding publication prefix admits its next receipt.
For every channel with received but ungranted sites the next grant is
available even before close. Complete receipt enables close independently
of demand, grant and service. An incomplete response is outside this close rule, not a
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
not change the successful producer fact or send a request abort.
Cancellation remains in the discard set on every later step, including
a fresh demand that would otherwise revive the unread queue. The
projection stops at the first observed terminal, and covers one
outstanding stream read and a single task subscription per site.
Each driver step advances one stage on one channel or closes the
transport. Publication cannot subscribe a reader. Demand adds just one
channel and changes no other state. Service removes just one pending
channel and preserves the other channels' reads and answers.
At every cut the next demand must be possible exactly when no request
is pending and no terminal answer has been observed on that channel.
Removing a pending request requires an owed result. Item service extends
the observed prefix by one site even when the previous answer was also
an item. Steps without service preserve that channel's answers and reads.
A granted stream occurrence can be applied before or after close.
An uncancelled reader with unread items and no pending request can
cancel after local success.

### B4: Owed reads need service

TLA tree/l4/flight-lifecycle/FlightLifecycle.tla#Observed
TLA tree/l4/flight-lifecycle/FlightLifecycle.tla#OwedService
TLA tree/l4/flight-lifecycle/FlightLifecycle.tla#PostCloseService

An owed read is a pending request with an available result, next item
or applied terminal. It is not any outstanding producer task or an
unissued read. Once owed, a request is serviceable until settled.
Check this at every cut through both Serve and the driver. An unapplied
later grant cannot delay an already available item, even when fair
application would eventually unblock the read.

Complete transport close plus a pending demand also implies eventual
settlement **if** received effects and service progress. A request
issued after close owes the same work as one already pending there.
No completion follows if the caller never demands, the producer
does not finish, input does not arrive, or required work is not serviced.

### B5: Accepted abort delivers a result, not an EOF substitute

This composition is prose-only. Fix an admitted ordinary request and
the cut where its abort is accepted. Partition its reserved result sites
into prepared and outstanding as in LLP 0091 B2–B3. The former keep their
own outcomes, even if not yet written. The latter acquire one aborted
outcome each. A repeated abort or late producer notification does not
change the partition or prepare a replacement. Certify those outcomes
at their original sites. Reading a successful root that exposes a child
handle does not certify success of the child's separate site.

Use the following adapter at the public task boundary. It assumes
ordinary complete delivery and an installed, retained same-slot terminal
recipe. For a cancellation encoded by a reference to a common error,
the recipe must resolve to that request's error by ordinary client work,
without any input supplied by EOF. Count the slot-bearing occurrence as
receipt and grant only once the recipe can supply that error with no
unresolved external input. A shared error by itself does not deliver any
of its referring sites, and a received reference by itself does not
prove readiness. The error definition is a dependency, not a second
result site. Administrative input and partial receipt stutter on public
answers. If one concrete action delivers, grants and serves, project it
to those steps in that order. This is a dependency order, not a claim
about dispatch, initialization or callback order across sites.

For each site, the projected state is empty, received, or granted,
with demand independent of those stages. Induct on the steps in B1–B4.
Publication and receipt extend the site's projection by its unique
certified outcome. Grant preserves its cause and makes its answer
available. If demand is already pending, that grant makes Serve owed.
If demand arrives later, the retained grant makes Serve owed at demand.
If late demand precedes grant, it waits by the first case. These cases
explain the proposed adapter property that Serve preserves a prepared
value and rejects an aborted site at each admitted demand cut. Progress
requires delivery, readiness and service as
in B4. In particular, complete close may precede service and cannot
change the delivered outcome. A successful result already observed is
also unchanged. Projection to any one site erases work at other sites,
so several cancellations can share an error dependency without sharing
ownership or imposing an order on their service.

In contrast, a connection rejection for an absent slot at EOF in LLP
0092 B1 and B3 has no corresponding ordinary result delivery. A pending
subscription can reject at that EOF, and a late lookup can reject for
the closed response, but neither path can furnish the adapter's receipt
or grant. Erasing error identity can make the public answers look alike.
It cannot establish abort causality. The successful-model and explicit
error paths in LLP 0092 justify their own retention and service, not
the common-error adapter's readiness premise.

A focused public fixture observes a narrower concrete case. The root
exposes an authored literal and an unresolved native Promise before
the request is aborted. The server's public error callback receives
the authored reason and supplies an opaque digest. The client sees
that digest both with demand pending at abort and with first demand
after all producer output, while client EOF is still withheld. First
demand after client EOF also sees the digest. The already observed root
literal is retained. This rules out EOF as the source of the public
rejection in those runs. It does not establish the general receipt and
grant correspondence, unwritten prepared results, or other delivery orders.
B7 supplies the source argument for this authored family only.

### B6: Indexed iterator service retains the reservation frontier

This composition is prose-only and uses the separate single-shot
iterator correspondence of LLP 0094 B2–B3. Keep B1–B2's certificate,
publication and complete receipt projection. Replace the stream's
Apply, unread queue and Serve with indexed calls and slot service.
Use the audited iterator receipt and dependency premises of LLP 0094,
including all required target input at complete close. Do not require
the stream model's ready prefix across distinct iterator slots.

Let the received terminal have ordinal `t` after items `1..t-1`.
Before terminal receipt, each next call reserves its invocation ordinal.
Item receipt assigns its own ordinal without changing earlier
assignments or its own outstanding demand. On producer-error receipt
freeze `f = max(t, calls so far)`. Assign rejection to `t..f` and
done with undefined to higher ordinals when called. On successful
terminal receipt assign the returned result to `t` and done with
undefined to all higher calls. These assignments describe what service
returns, not when it settles. The terminal ordinal is assigned even
without a pending call there.

Induct on receipt, call and service. Receipt fixes each item once and
never rewrites an earlier item, even one still blocked when the terminal
arrives. A call selects exactly one new ordinal and cannot move a
recorded frontier. Service returns only that ordinal's assigned outcome
once its own dependencies are ready. End after complete input changes
none of the assignments. This explains the proposed correspondence
between service before and after end under the same readiness and
progress premises. A first call
at `t` after error still rejects, a reserved extra at or below `f`
rejects, and a new extra beyond `f` returns done. This source explanation preserves
earlier item results without applying object-stream discard, and makes
no claim about settlement order or equal frontiers across call schedules.
It does not map request abort or incomplete EOF to an iterator terminal.

### B7: Ordinary abort installs a rejection before EOF

Prose-only. This discharges B5's cancellation recipe premise for the
Node webpack development and production builds used by the public
fixture. The authored root is a plain record with a literal and one
strong native Promise with no forwarded debug info. The root has
already been observed, and the Promise remains unresolved through
accepted public request abort. The reason is a plain authored Error
without a cause or aggregate members, and the non-reentrant error
callback returns a string digest. Use a functioning FIFO main transport
with complete input, ordinary non-partial close and no separate debug
channel or additional diagnostic dependencies.

**Producer and receipt.** The root's handle exposes the child task's
slot without reading its result. The public abort delegates to the
normal request abort. That branch passes the authored reason to the
error callback and queues a main-stream error definition carrying its
digest at a fresh request-local address. It marks the pending task
aborted. Finishing abort queues one ordinary model for that task,
referring to the shared error, at the task's original result slot.
Both entries are appended to the same error queue, with the definition
first. The flush consumes an ordered prefix of that queue and drops
only the written prefix if it pauses for backpressure. Complete FIFO
client dispatch therefore installs the error definition before the
slot-bearing model, regardless of how receipt splits or groups the
output. Reverse dispatch is not reachable in this family. The error
definition is independently ready in this plain-Error case, not a
pending outlined value. Its receipt alone does not supply the child's
result. Receipt of the child's model is the first cut at which B5 can
grant the child: the model and its sole terminal dependency are now
both local. No new transport input is needed to initialize it.

**Demand and service.** Root initialization has already acquired the
child chunk, but merely holding that handle is not subscribing. With
early demand, the pending chunk holds the listeners. Model receipt
replaces the pending state and initializes immediately when listeners
are attached. The ordinary reference lookup encounters the already
errored dependency and records its reason on the initialization
handler. Model completion marks the child errored with that reason,
and the wake step uses the rejection listeners. First demand after
definition receipt but before the child's receipt is still early in
this sense: it waits on the child, not on the definition. If there is
no listener at child receipt, the child retains the resolved model
and the dependency remains in the response table. First late demand
initializes that model and rejects with the same reason. If internal
work already initialized the child, demand takes the stored rejection
directly. Neither retained representation can return a value for the
aborted child. This is a claim about the reason and result slot, not
about client/server Error object identity or callback scheduling.

**EOF.** Node end sets the response's closed reason and sweeps
unresolved chunks. It does not rewrite an ordinary resolved model or
an errored chunk, and lookup of an installed dependency returns it even
on a closed response. Thus EOF preserves both granted representations:
a retained model plus its errored dependency, or an initialized child
with its rejection. EOF provides no part of the grant. The connection
rejection of an unreceived pending result or a missing lookup is
different and cannot implement this correspondence. The literal in the
already observed root is unchanged. This does not prove retention for
arbitrary prepared but unwritten success. Those results still need
the separate success correspondence and its installation premises.

**Public evidence.** The four saved runs (pin and 19.3.1 release,
development and production) cover three demand cuts each. In eight
cases, demand pending before abort or first issued after producer output
rejects with the callback's digest while client end is withheld. Those
are causal controls against EOF as the source. In the other four,
first demand after client end still rejects with that digest, which
tests retention rather than independently establishing provenance.
All twelve retain the root literal. The test forwards producer output
unchanged and asserts the authored reason at the callback. The
observations support the scoped source argument, not arbitrary abort
cuts, a proof at the release, or a new transport guarantee.

### B8: A prepared scalar and a pending sibling survive the same abort cut differently

Prose-only. Use the B7 transport and plain-Error premises, but abort
before attaching the main destination. The plain root has a literal and
two distinct strong native Promises, initially unresolved. Resolve only
the first with the number `42`. The following schedule accounts for the
cut at the Node webpack pin, without inferring preparation from either Promise
settlement or a later client answer.

**Before abort.** The Node entry starts work before returning the request.
Its queued first-pass microtask runs before the fixture's first await
continuation. The pass serializes the root and creates a pending task for
each Promise, adding each to the abortable set and using its ID in the
root's handle. The first continuation resolves the scalar Promise. Its
registered fulfillment reaction installs the value on that existing task
and pings it. The second microtask await puts that reaction before the
fixture registers its immediate. In the opening case the ping schedules
work as a microtask, which runs before the immediate. In the open case it
schedules work as an earlier Node immediate. In either case the retry
has run when the fixture resumes from its immediate. The retry emits an
ordinary model at the child's original ID, marks the task completed and
removes it from the abortable set. The sibling has no notification and
stays pending in the set. The main destination starts null, and the
main flush writes only with a destination. Thus the root and scalar
model are prepared but unwritten to the main response at the cut. No
claim about publication on any other channel is needed.

**Joint delivery.** The accepted abort visits the remaining set, not the
regular queue. It leaves the root and numeric model intact. B7's shared
definition and same-slot cancellation model apply to the sibling alone.
The later pipe drains the ordinary models from the regular queue and
the two cancellation entries from the error queue, with regular data
before errors and the definition before the reference. If abort
finishing occurs after attachment, its later flush delivers the
sibling's model in the same order relative to the definition. Complete
FIFO delivery retains these original-site outcomes together. The root's
two handles do not themselves deliver either child. The numeric model
needs no outlined value to initialize, so its receipt suffices for
grant. The sibling grants at receipt of its model with the already
installed error dependency, as in B7. Neither grant depends on demand
or the other child's grant. Pending demand can use ordinary receipt
and initialization, and late demand can initialize a retained model
or use a stored answer. Complete EOF leaves those representations
intact and cannot supply any of the three result sites. This extends
B7 at this mixed cut, without moving B7's public pending-demand
observation to the new fixture or assuming any cross-site callback order.

**Public evidence.** With the input end withheld, first demand after
producer output observes `42` and the sibling's authored abort digest.
Repeat demand after EOF sees the same pair. A separate request first
demands both children after EOF and sees that pair too. Each request
also retains the root literal. The fixture forwards only genuine
producer output without interpreting it. Its zero-byte check confirms
no output on the unattached destination, and its error callback checks
the authored reason. These are public observations, not measurements
of task status, queue contents or slot IDs. Preparation and original
ownership come from the pinned source accounting above. The React
19.3.1 dev/prod runs are outcome controls, not a source explanation there.

### B9: Normal abort preserves the completed side of the scalar sibling partition

Prose-only. At the Node webpack pin, take a normal request whose
plain root model has completed preparation. It contains an ordinary
literal and any finite number of distinct direct fields holding distinct
strong native Promises. Each owns an independent task, with no other task
or stream produced by its scalar result. Admit ordinary scalar model
recipes with the successful decoding premises of LLPs 0106–0107, including
their definition-before-model case for outlined text. No sibling has
prepared a producer rejection. Use B7's authored plain Error and
non-reentrant digest callback, with no extra diagnostic dependency on
the successful or cancelled results. Take cuts between producer actions
and exclude reentrant producer work from render, error handling,
cache-signal listeners and destination callbacks. Assume one healthy
Node writable, eventual service of queued
abort work and of pipe/drain, and complete FIFO framing, dispatch and
ordinary non-partial EOF. Receipt need not keep pace with writing.

**The cut.** At the first accepted abort, classify the sibling tasks as
follows. Here written means the result model has been handed to the main
writable at a completed producer step, not that its bytes have arrived
or been parsed. A preceding definition can already have been written
while its result model is still queued.

| State at the cut | Before pipe | Piped to a normal writable | Site outcome |
|---|---|---|---|
| Pending (including settled before its reaction, or pinged before retry) | Reachable | Reachable while flowing or paused | Cancel at the original site |
| Completed, model queued and unwritten | Reachable | Reachable when backpressure leaves a regular suffix or a retry prepares it while paused | Retain the queued scalar at the original site |
| Completed, model written | Unreachable | Reachable even if the client has not received it | Retain the written scalar at the original site |

The root is completed and has the same queued/written distinction, but
is never in the cancelled set here. Before pipe, let the first pass
prepare the root, then run the retries of just the intended successful
siblings, as in B8. After pipe, a serviced flush can write that prefix
before abort, as in B7's observed-root cut. A capacity pause after
accepting a prefix can leave a prepared suffix, or further retries can
prepare the suffix before drain. Thus written and queued success can
coexist with pending siblings in one attached request. With immediate
capacity and a completed flush, no regular suffix remains at an external
cut. These are reachable classes, not a free product of per-site write
choices: at each cut the written regular output is a prefix of the
regular enqueue order. Pending does not require a ping window for
reachability, but resolving and aborting in the same turn gives settlement
before notification, and an open-request ping queues a later work turn,
leaving a cut before retry. Neither event completes the task.

**Producer ownership and retention.** The root model at its own ID
publishes each field's handle using that task's fresh ID. Match sites
across requests by authored field, not by numeric ID. Fulfillment's
reaction installs the value and pings, but leaves the task in the
abortable set. A completed retry queues the original-ID model, marks
the task completed and removes it. With no in-flight render at the cut,
the remaining set is exactly the pending siblings. Normal abort marks
that set aborted, queues one fresh error definition if the set is
nonempty, and finishes with one model referring to it at each cancelled
task's ID. Retry requires a pending task, so neither an already queued
ping nor a late notification can produce a second result. Repeated abort
is ignored. If the set is empty, abort while still open only finishes
and flushes; there is no common error to grant. An abort after normal
close is ignored, not an accepted cut.

Abort does not consume, replace or append replacements for regular
models. Only the flush consumes their written prefix. A capacity stop
counts the accepted entries, then removes that prefix, not the unused
suffix. Initial pipe and later drain both resume through
`startFlowing`. The common definition and cancellation models use the
same error FIFO, so the definition precedes every referring model even
if one flush writes the definition and another writes the references.
No global regular-before-error order is needed or inferred across
flushes. Pending output accounting includes the cancelled slots as
well as the extra definition, so draining the definition alone cannot
end the main output. The proposed publication correspondence requires
complete progress to write the retained regular models, cancelled models
and their dependencies exactly once.

**Grant, demand and EOF.** A complete successful model grants its
scalar at receipt under the admitted success recipe. A complete
cancelled model grants at receipt because B7's independently ready
error definition is already installed. The common opaque abort reason
is the terminal dependency, not a result site or a grant to all the
slots at definition receipt. Each slot has its own same-site grant.
Neither root receipt nor demand is a child grant. If a child model
arrives before the root is read, lookup through the later handle still
finds the retained child. Demand pending before a model receipt is
served by ordinary initialization and wakeup. First demand after it
initializes the retained model or uses the stored value or rejection.
This is B5 service on each independent site, with progress of required
initialization and consumer work. It imposes no order on callbacks and
does not require an unissued demand to be served. EOF is a separate
transport event after the complete dispatch. It neither creates a
grant nor overwrites a retained model, installed definition or stored
answer. An unresolved-site rejection at an incomplete EOF is not an
abort outcome.

**What may vary.** Fix the authored fields, the set of siblings completed
at the cut, their scalar outcomes, and the opaque abort outcome
(including the chosen digest in a public comparison). Over admitted
schedules with that certificate, writing can move successes between
queued and written, the FIFO word can vary with producer scheduling,
and byte arrival boundaries, demand and service times can vary. The
proposed comparison requires completed per-field agreement and excludes
wire words, cross-request Error identity and intermediate observations.
Moving abort
across settlement or a ping alone need not change the certificate.
Moving it across a successful retry changes membership and can turn a
cancellation into a value even with the same eventual Promise
fulfillment. That compares different producer outcomes, not two arrival
orders under a fixed certificate.

### B10: Prepared ordinary definitions survive a mixed sibling abort

Prose-only. Use B9's accepted external cut and B7's plain authored Error
with a non-reentrant callback returning a string digest. Restrict to
LLP 0107's main-only nonprofiling production profile with ledgers off.
The plain root has a short scalar literal and distinct direct strong
native Promise fields. Each successful fulfillment is a stable addressable acyclic graph
of plain records, dense arrays and ordinary leaves from LLP 0107, with
no Promise below the result. The result object graphs (including binary
identities) are disjoint from one another and the root. Shares within a
result are admitted under LLP 0107's first-materialization path rules.
At least one completed sibling has a fresh outlined text or ordinary
binary definition, and at least one sibling remains abortable. As in
B9, exclude producer rejection, interruption inside a walk and reentrant
work. No streams, active constructor or lazy debts, additional diagnostic
dependencies, or incomplete or failed transport are admitted.

**Reachable prefix.** First serialize the ordinary root in its
synchronous task walk. Each strong Promise field reserves a child
task, attaches its native settlement reactions and contributes a
handle marker to the root model. The walk does not await or render
the fulfillment. Queuing that root model is neither writing it nor
observing it on the client. Settle the chosen successful siblings
and let their retries finish before abort.
For example, one can fulfill with a plain record containing a long
well-formed string, an empty native binary view and a nested record,
leaving another Promise unresolved until after abort. The ordinary walk
queues the fresh definitions before the original-ID result model,
then the retry marks the task completed and removes it from the
abortable set. There is no suspended subtask left over from that walk.
Before pipe, all of this is queued. With pipe attached, the retry can
flush the whole result while the other task is pending. A healthy
writable can also pause with the result unwritten, or after a
definition pair but before the referring model. For the latter cut,
choose, for example, a nonempty binary window larger than the Node
writer's buffer, with a write that accepts the window but reports
backpressure. Abort between that work turn and drain. Definitions and
models are not independently selectable as written: the written
regular output is a prefix of entries counted as a whole model or a
whole definition pair. Receipt can lag any such prefix. Settlement
or ping alone still leaves a task abortable, and an aborted task cannot
retry to produce definitions later.

**Two accounts.** Let $P$ count the root's strong Promise identities,
$B$ the ordinary binary identities in the successful result graphs,
and $L$ the outline-eligible text slots there (at least 1024 UTF-16
units). Use the fixed successful side of the certificate, not possible
post-abort fulfillments of cancelled tasks. LLP 0107's traversal charges
each materialized binary identity once and each visited long-text slot
once. Root ID is zero, the root uses no other definitions, and the only
additional reservation beyond $P+B+L$ is the shared error ID. Each task
already owns the ID of its success or cancellation model. Thus all
post-root reservation prefixes fit $A=P+B+L+1$, even with the error
allocated while some regular output is still queued. Require
$A \le 2^{31}-1$ and the same bound on the maximum definition length.
Use exact UTF-8 length for well-formed outlined text and exact native
window length for binary. The production error JSON and ordinary model
rows are newline-framed, not additional length fields.

Separately, at producer action boundaries, pending main units equal
the unconverted task units plus regular model entries, twice the
number of regular definition pairs, and the error FIFO entries. A new
task reserves one unit, and its model converts rather than adds that
unit. Each fresh definition adds two units (payload and extra header),
even for a zero-byte payload. The atomic marker costs none. Abort adds
one unit with the error definition, marks the remaining tasks aborted
without spending their units, and finishing abort converts each such
unit to one same-site model in the error FIFO. This invariant counts
work still owed even if the shared error is written before every
cancelled model is queued. Flush consumes each accepted model or
error entry once and each accepted pair as two units, splicing only
the accepted prefix of each queue. Abort does not splice regular
output. Pipe and drain restore the destination and service the
remaining entries. Normal server end requires zero pending units
and a destination on which to close. It is not proof of client
receipt, framing, or initialization.

**Joint byte order.** The regular loop writes the header then the
payload before acting on capacity, so the error loop cannot insert
bytes inside a length frame. In particular, that loop can run after
a regular capacity stop even with regular rows left over. Do not
treat the total word as regular output followed by error output.
Instead each FIFO keeps its own order, with interposition only
between complete entries. If a binary payload is empty, its first
referring model is a nonempty successor in the regular FIFO on the
same main endpoint. It remains owed across abort and eventual drain,
even if another row supplies the first byte after the comma. If the
comma ends an input slice, the next nonempty slice dispatches the
zero-length row without spending its first byte. LLP 0100 then
applies to each complete resulting word. Neither a zero-byte write
nor EOF is needed to dispatch the definition.

**Installation and original-slot grant.** A fresh definition is
not a handle ID and no admitted operation looks it up before a
referring model. Complete FIFO dispatch installs text and binary
as initialized values before their first lookup. This is an
installation argument, not a claim that replacing a pending
definition entry would wake listeners. At the success model's
receipt all its definition reads are local, and any same-row alias
patches are the finite local patches of LLP 0107. They introduce no
external wait. The model can grant at this receipt and still be
lazily initialized. In the error FIFO the independently ready
production E definition precedes the cancelled models. Its JSON
contains only the digest from the string-returning abort callback.
The client creates a generic production Error and sets its digest
from that definition. This does not preserve the authored reason's
name, message, stack or identity, and is not the ordinary Error-valued
model path. Receipt of E is not itself a grant to any slot.
Each cancelled model instead grants at its own receipt by B7's
ordinary by-value error lookup. Neither definition path redirects
the handle to a new result address. Success and cancellation both
bind the ID the root published for that task.

Root holding a handle is not demand. A pending reader attaches to
the result slot, not to any definition. Receipt initializes a model
with listeners and publishes the value or wakes the rejection
listeners. A first late read initializes the retained model using
the installed definitions or uses the retained answer. This also
covers first reading the root after the child models have arrived.
With complete dispatch and normal consumer service, both outcomes
are available before input end. On ordinary non-partial input end,
the close sweep does not rewrite these retained models, installed
definitions or stored answers. Later lookup still returns an
installed entry. Server end can precede complete receipt; normal
client end after complete receipt adds no grant, patch or wake
needed by this family. A missing-slot connection rejection is not
the authored abort outcome.

**Fixed comparison.** Compare by authored root field and original
result site, fixing which retries completed, their ordinary graph
outcomes and the shared opaque abort outcome including digest.
LLP 0107 fixes the graph observation of each success, with binary
type and window and admitted aliases, not backing-storage identity.
The other sites reject through the abort path with the generic
production Error and its callback digest. Producer queue
interleaving, FIFO byte partitions, demand and callback timing, numeric IDs and
cross-response Error identity are not compared. Moving abort across
retry completion changes the certificate, even if native Promise
settlements would ultimately be the same. This source explanation supplies neither
a schedule bound nor a comparison of those changed outcomes.

<a id="b11"></a>
### B11: Distinguish local close from receipt of a missing head dependency

TLA tree/l4/flight-wire/TraceWaitingHead.tla#TransportDebt

On each [LLP 0163 B9](0163-flight-stream-ready-successors.explainer.md#b9)
capture truncate at each of the four prefixes preceding the last
newline. Demand the full read list immediately after root or at
the cut. All responses remain outstanding before transport EOF.
Every pending read and one subsequent read must reject with
`Connection closed.` after EOF, including when C already arrived.
On the full controls each read has already succeeded before EOF.
This is one interrupted delivery at a time. [R-181](0262-flight-transport-envelope.explainer.md#r-181)
covers the paired deliveries for G166 at a separate finite bound.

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

- OBSERVED B11, `Source packages/react-client/src/ReactFlightClient.js:6570@bd1b10d8245d`.

| Existing audited input | What it supplies, and where the bridge stops |
|---|---|
| [LLP 0107](0107-flight-ordinary-certificate.explainer.md) and [LLP 0106](0106-flight-text-result.explainer.md) | Root and strong Promise success owners, ready definitions, stable aliases and retention. Under their framing and installation premises, move each complete prepared result to the same task site. A handle is not the result and a definition is not a second result. |
| [LLP 0091](0091-flight-server.explainer.md), [server audit](0091-flight-server.explainer.md#server-replay-evidence) | Native Promise rejection and accepted request abort are distinct producer facts in the audited ordinary task cases. The observed abort retains a root and writes one error and two same-request aliases for outstanding sites. The projection ends at the destination, not downstream abort service. |
| [LLP 0092](0092-flight-client.explainer.md), [client audit](0092-flight-client.explainer.md#conformance) | Ordinary model and per-slot error receipt, retained late results, and rejection of an absent slot at close. B5 composes these distinctions at the public interface. LLP 0092 excludes aliases and blocking outlined dependencies, so it cannot establish concrete readiness or retention of the cancellation recipe. |
| [LLP 0094](0094-flight-ordered-terminal.explainer.md) B1–B4 and [LLP 0103](0103-flight-sequence-bridge.explainer.md) | Successful object stream drains, ordinary producer rejection after successful item models, and local reader cancel after successful close with an unread queue. The ordered effect and normal EOF arguments apply only with the audited readiness/installation premises. End may sweep unrelated unresolved chunks, so its silence is a projection for complete admitted sites, not a claim of global silence. |

B7 also uses the pinned source below.

- Public entry, error callback and ordered output:
  `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:235@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5390@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8472@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5629@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7946@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8421@f732f2ad70f3`,
  and `Source packages/react-server/src/ReactFlightServer.js:8191@f732f2ad70f3`.
- Handle, installation and initialization:
  `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4371@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2867@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`,
  and `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`.
- Input end and retained lookup:
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
  and `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`.

B8 and B9 additionally use the following pinned source (with LLP 0106 for
ordinary scalar serialization and retained model initialization).

- First pass and Node scheduling:
  `Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3` and
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`.
- Strong task insertion, handle and ping:
  `Source packages/react-server/src/ReactFlightServer.js:1680@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3554@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5029@f732f2ad70f3` and
  `Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`.
- Retry, preparation and main destination:
  `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7813@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:858@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8044@f732f2ad70f3` and
  `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`.
- Retry guard and attached writable resumption for B9:
  `Source packages/react-server/src/ReactFlightServer.js:1849@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7733@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  and `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:79@f732f2ad70f3`.

B10 additionally uses the definition reservation, paired write and
installation paths:
- `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6518@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`.
- `Source packages/react-server/src/ReactServerStreamConfigNode.js:203@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:220@f732f2ad70f3`.
- `Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`.

The source arguments are pinned to Node webpack. Existing React 19.3.1 runs are
black-box controls, not a proof at that release. B6 uses the existing
iterator source correspondence only within its admitted shapes.
Byte-prefix and BYOB obligations are separate.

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
describes the proposed product invariant for finite admitted certificates,
with the general composition still open beyond the checked profiles,
not just the sizes in TLC. Comparing full successful drains (without
local cancel) gives the whole item certificate and done. For failure
or cancel, equality of the observed prefix requires the same consumed
cut. For example, in the abstract failing case a serviced item read
before error preserves that item, while a first read after error rejects
without it. This rejects unconditional unsuccessful trace agreement,
not all-order coverage's completed decoded-model requirement. Cancellation's done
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
  B5 and B6 explain the proposed abort and indexed-iterator service
  transfers. The general channel-count and item-count extensions remain
  open beyond the configured checks.
- **Discharged at specific concrete cuts.** Certified successful
  ordinary model results with the previously proved framing/writer
  applicability. Explicit ordinary task rejection with retained error
  receipt. Object-stream success, ordinary producer error, and
  post-success reader cancellation under the audited controller and
  complete-input premises. Producer-side request abort accounting,
  including shared-error ownership. The B7 cases sample the simple
  authored abort and the B8 cases sample a pre-pipe cut with a prepared
  ordinary scalar and outstanding sibling. B9 and B10 explain the open
  extensions for independent siblings under framing and service premises,
  including the additional definition and queue obligations in B10.
- **Retained.** Per-word producer classification and framing
  representability (including metadata), definition installation and
  any writer grants behind complete receipt. Complete close needs
  full FIFO transport service, and actual observation needs effect,
  reader and initialization service. Still open are the concrete
  shared-error abort-to-client bridge outside B7–B10, including additional
  diagnostic dependency and wakeup obligations, abort before root
  preparation or during render, coupled results or other non-scalar families, incomplete
  or failed transport, broader
  direct and final empty placements, multiple blocked successors and cyclic/lazy
  debts, wider byte-controller or cross-channel close, and module,
  argument, ledger and debug dependencies. Neither full authored
  round-trip nor decoded convergence renderer correspondence follows.
- **Rejected as proof rules.** Treating EOF as a result, a controller
  effect, an implicit failure or a service step for these admitted
  sites. Treating a rejection as proof of abort, local cancel as a
  server signal, transport drain as reader drain, or conditional
  service as unconditional convergence. A missing premise is not a
  demonstrated discrepant completed pair.

## Rulings

All-order coverage's protocol-wide quantifier is unrelaxed and there is no qualified pass. The
[failure summary](0486-ruling-catalogue.explainer.md#verification-on-the-pin) records the counted failures. This is
neither a new scope restriction nor a cutoff based on graph, item, word or
partition size.

## Verification and completion

At bd1b10d8245d, `pnpm flight waiting-head` checks 48 interrupted deliveries and twelve complete controls. False done, lost rejection and a successful subsequent read after interruption violate `TransportDebt`. These are R-129 observations.

Run `pnpm flight lifecycle -- "$report_dir"`.
The explicit configurations use one task and one stream with one and two item
sites respectively. Both vary the certified outcomes and explore
early and late demands. In either profile a task can demand its result
before close, then delivery and a grant make the demand owed. With
all records delivered, close can occur while the demand is still
waiting and while stream effects are unapplied. This exercises both
service guards and the silent-close check. For the discard guard,
apply a successful stream terminal with an unread item, cancel, then
demand a read. The next service step leaves the read prefix fixed.

Standalone negative controls test foreign ownership,
out-of-order delivery, premature close, draining discarded data,
removing Serve fairness, EOF applying local effects and a producer
error returning done. The controls mutate the abstract relation only.

The model checker runs main and alt and the mutants in the
[lifecycle registry](../tree/l4/flight-lifecycle/flight-lifecycle.mutants.mjs).
The controls also reject gating production on demand, disabling
close after complete delivery, rewriting a certificate at production,
requiring close before grant or application, disabling cancel and
clearing cancellation on the next demand. Applied occurrences also
remain applied, so demand cannot roll back a failure and read an item.
Deliver a stream item before close to exercise grant and application,
then apply its successful terminal without reading to enable cancel.
The registry rejects suppressing demand after close and consuming
a pending request without recording its answer. For the former, deliver
all sites and close before first demand. For the latter, demand a task,
deliver it, grant it and serve it. Additional controls subscribe during
publication and withhold an owed read until the next effect. For the
second control, demand the first item, apply its grant and grant the
second occurrence before serving the first.
The registry enables foreign ownership, LIFO delivery and error-as-done
unconditionally to check `Owned`, `Delivered` and `Observed`.
Unconditional draining of discarded data checks `DiscardFreezes`.
Applying effects at EOF and removing Serve fairness check
`CloseIsSilent` and `PostCloseService` in alt. Serving owed reads only
after complete close checks `OwedService`, because close has no fairness.

This unit reuses the committed ordinary evidence at baseline
`fe6250cb47bd6a238f62d7a9e5d5fd82f08d2ce8` and the prior framing
audit SHA256SUMS digest
`adfe7cf44ac867cf71c90bb1444930d6e2839fb9456128af09733e0559002471`.
The B5–B6 extension reuses the lifecycle checks from
`0181be68f75aa523663b9903cfa85efc85f2b3ba` whose prior evidence
SHA256SUMS digest is
`a99e7bed4c12d7d514b9634472f4baa1bbb2ddd8e7a87a7929fad38290984e08`.
It changes no TLA relation or bounds. Those checks cover the existing
abstract core, not the B5 adapter premise or B6's prose extension.

Run the public abort fixture for the Node webpack pin and 19.3.1 release in
development and production. The current harness verifies the React and
Flight build stamps against `react.sha`. The three requests passed on
`bd1b10d8245d` and 19.3.1 in both modes. The earlier source evidence
remains tied to its recorded revision.

```sh
for target in pin release; do
  for mode in development production; do
    NODE_ENV=$mode pnpm exec node --conditions=react-server harness/flight/flight-public-abort.mjs "$target"
  done
done
```

Each run uses three separate requests. The client receives every
producer write unchanged in FIFO order. Only the client input end
signal is held back, until after the two open-input observations or
until all producer output arrives for the post-end case. The fixture
hashes the complete output without interpreting it and reports the
loaded webpack Node bundle hashes. It observes values and errors
only through public APIs. The pin uses the existing Flight build
without enabling instrumentation. No TLA properties or bounds change.

B7 is a source argument, with no new TLA model or explicit configuration.
It reuses the twelve ordinary public outcomes at
`ccebfbf387bb00a5011283fdaf2939488705ed4c` (manifest SHA-256
`32a01396b3ded37805f3132bf5e1a3466c36c443e63276736117511754531e07`).
The separate async-diagnostic baseline manifest SHA-256 is
`71d893271f9e79942612eb8283fd6b47c4ac7a08b64a03065a16e006b79714e3`.
Neither baseline is rerun for this source argument.

For B8, use `harness/flight/flight-public-mixed-abort.mjs` from
`ed36a3b780e5abef943986f9170961c4244def75` in the same matrix. Each
archived build runs a late-open and a late-closed case and reports the
complete word and loaded bundle hashes. The current fixture checks the
attached three-sibling cut in [LLP 0264 B2](0264-flight-ordinary-terminal-evidence.explainer.md#b2-accepted-abort-fixes-the-partition-at-retry-completion).

B9 is a pinned-source explanation, not a new runtime matrix or an explicit configuration model
change. It reuses the B8 saved exact run at
`ed36a3b780e5abef943986f9170961c4244def75`, with SHA256SUMS digest
`c4a14215bdc616c6db6f594f694d99f1dd125f0f969faa7c243a9aa8d5e9de76`.
Those eight public cases cover late-open and late-closed demand at the
mixed pre-pipe cut in the four builds. They do not measure task state
or independently verify the attached or settled-before-retry cuts.

B10 is a pinned-source explanation. No explicit configuration model, profile or control
changes and no new runtime, wire or boundary observations. All-order coverage still has
no qualified pass.

<!-- Ruling records -->

## Lifecycle controls

`pnpm --config.verify-deps-before-run=false --offline check --only FlightLifecycle --only FlightLifecycle.alt --jobs 8 --workers 1 --timings` passed both baselines and reported the expected violation for the seven controls below with everystate 0.4.7. The main config explored 7,824 distinct states and the alternate explored 26,220.

| Property | Registry mutant | Config |
| --- | --- | --- |
| `Owned` | `flight-lifecycle-foreign-owner` | Main |
| `Delivered` | `flight-lifecycle-lifo-delivery` | Main |
| `Observed` | `flight-lifecycle-error-as-done` | Main |
| `DiscardFreezes` | `flight-lifecycle-drain-discard` | Main |
| `CloseIsSilent` | `flight-lifecycle-end-applies` | Alt |
| `OwedService` | `flight-lifecycle-serve-after-close` | Main |
| `PostCloseService` | `flight-lifecycle-unserved` | Alt |

The standalone lifecycle check ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/termination/lifecycle.sh`)
also passed both baselines and all seven fault controls, including its
additional premature-close check for `Delivered`.

### Trace replay

The [generic runner](../src/cli/model-check.mjs) excludes `*.trace.cfg`
from its model and mutant runs. Replay needs concrete observation words
generated by the corresponding harnesses. Each replay script writes a
temporary TLA module with those words and uses the trace configuration
as its checker config. Each named negative variant edits a recorded
observation word in memory and asserts that the checker reports
`Invariant Replay is violated`.

| Module and replay script | Generated inputs | Existing negative replay variants |
| --- | --- | --- |
| `TraceFlightServer` · `pnpm flight server` ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/sessions/server.mjs`) | [Server harness](../harness/flight/flight-server.mjs) public words from release and pin in development and production, plus pinned work words. The script defines `Observations` and `Internal`, which the config binds to `Words` and `Grey`. | `reject-truncated`, `reject-unregistered-work-value` |
| `TraceFlightClient` · `pnpm flight client` ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/sessions/client.mjs`) | [Client harness](../harness/flight/flight-client.mjs) fixture steps from release and pin in both modes. The script defines `Words` from projected public steps or pinned work steps with chunk stages, and sets `Grey` for work replay. | `reject-missing-end`, `reject-premature-result`, `reject-premature-stage`, `reject-row-labeled-read`, `reject-row-labeled-continuation` |
| `TraceFlightWire` · `pnpm flight wire` ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/values/wire.mjs`) | [Wire harness](../harness/flight/flight-wire.mjs) authored tokens and observations from release and pin in both modes and both delivery orders. The script defines the token domain and replay words, adding hidden reservation and publication steps. | `reject-early-prefix-result`, `reject-missing-end` |

The verification run covers only the abstract lifecycle checks above.
The table records separate replay coverage from the corresponding harnesses.
