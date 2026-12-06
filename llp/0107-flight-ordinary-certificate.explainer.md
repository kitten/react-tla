# Ordinary Flight results across producer orders

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node main transport and client (Q18)

## Intent and status

Lift ordinary root and strong Promise models into one authored result
instance across differing legal generated words. This is a source proof
at `f732f2ad70f3334c7631b4cf7da413b0471521ea`. React 19.3.1 is a
black-box cross-check, not a proof for the release implementation.

## Behaviour

### B1: Result roles belong to the authored input

Prose-only. Fix the root value and each native Promise's successful
outcome before comparing schedules. The root and each distinct Promise
have separate result slots even when their values are identical.
Every handle occurrence for a Promise names the same slot. A model
result may embed the first copy of an object or refer to its first
copy in another model. Neither the first task to visit the object nor
its physical address is its logical identity.

### B2: Definitions install before the first read

Prose-only. A fresh text or binary definition precedes its first
referring ordinary model. A strong handle can instead be obtained
before its result model arrives, since it names a model chunk, not
the definition. A backward model path reads initialized data, except
for a narrowly specified same-row patch as described below.

### B3: Complete schedules agree on ordinary decoded data

Prose-only. With full FIFO delivery, normal EOF and successful demand
for the observed results, the same ordered contents, field presence,
result status and admitted aliases are observed in every legal
schedule in this family. Completion does not observe the order of
callbacks or debug notifications.

## Boundary contract

The finite authored graph has a root and includes field/index edges
and a value edge from every native Promise to its fixed fulfillment.
It is acyclic, but can share nodes. Plain records have ordinary own
enumerable string data fields and dense plain arrays have only their
indexed data. Use ordinary unambiguous reference path segments, with
no colon, empty key, or special model/revival fields (including
`__proto__`, `then`, `toJSON`, `$$typeof` and debug metadata).
No mutation, custom hooks, elements, registrations, taint, contextual
rendering or externally instrumented Promise state. Promises need not
settle in discovery order or even after discovery. Their fulfillment
is ordinary data, not a thenable. The root is not a Promise.

Leaves are null, booleans, JS numbers, BigInt, undefined, ordinary
text (well-formed Unicode for outlined UTF-8 text), and the stable
native ArrayBuffer and view types of LLP 0097, without subclasses,
shared storage mutation or custom serialization. Compare each binary
leaf's type and ordered window, not physical offset, backing-buffer
identity or hidden storage. Endianness is fixed. Own undefined record
fields are absent in the observation (R-087); array indices remain
present. The observation is the ordinary data graph and Promise handle
identity and outcomes, not diagnostics, property descriptors or
history-sensitive rendering. Retain and read results using the public
Node client on the same main response, with no side channel. Only
successful complete producer output, functioning FIFO delivery and
service for demanded results are in scope. No producer bound or byte
partition bound is imposed by the proof.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3505@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3555@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5001@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`
  give the task registration, ordinary walk and result emission.
- `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  give fresh definitions, FIFO regular output and normal drain.
- `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1234@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`
  give initialization, reference writes, handle lookup and field revival.
- LLPs [0099](0099-flight-wire-value-eof.explainer.md),
  [0100](0100-flight-row-completion.explainer.md) and
  [0106](0106-flight-text-result.explainer.md) supply leaf/framing and
  EOF rules. LLPs [0104](0104-flight-byte-object-product.explainer.md)
  and [0105](0105-schedule-reduction.explainer.md) supply the
  authored-role method and common-instance reduction.

## Invariants

The proof uses the framing, writer and retention lemmas in LLP 0100
and the certified acyclic commit reduction in LLP 0105. It adds no
bounded model or checked TLA property.

## Model

### Authored certificate and physical interpretation

Name each record, array, binary leaf and Promise by its authored
identity class, e.g. the first path to it in a fixed traversal of the
*authored* DAG including outcome edges. Choose names before rendering.
Give every ordinary result a destination (root or Promise identity),
and every record field and array index its own ordered destination on
its container identity. The certificate records scalars and leaf
windows, presence, the identities stored at each destination, and the
unique owner and successful payload of each result. A handle allocates
one identity independently of its outcome. Attaching the outcome is a
separate operation. Equal contents do not merge identities.

In each execution induct over successful task walks in producer work
order and, within a walk, over the ordinary depth-first traversal. The
following interpretation uses the authored node supplied at each
visit, not any client observation.

1. The root is registered at its task ID. A Promise first seen at a
   field or array index reserves a task and records its strong marker.
   Later visits reuse it before the ordinary parent-path branch.
   Even if fulfillment is already available, that task's model is
   scheduled, not recursively rendered by the ordinary walk. Its model
   changes from the Promise to the fulfillment, without assigning the
   fulfillment a premature address. The Promise job does not interrupt
   a synchronous walk. Deduping a containing object cannot lose hidden
   Promise discovery: its first complete materialization walks every
   field, and the entire authored closure is finite.
2. A fresh container result registers its own task address before
   walking its fields. The model-root check allows that root to be
   emitted rather than referring to itself. A fresh nested object gets
   the registered parent's address extended by the actual field or
   index. Ordinary records and dense arrays keep their authored keys
   and indices in that walk. Its intermediate address segments name
   inline containers: an already registered container is referred to
   as a whole and is not descended a second time. An address to a
   binary leaf ends at the field receiving the leaf, not at a path
   *through* the native object. These entries are not overwritten by
   subsequent ordinary visits. In particular, a later task returning
   an already known object emits a reference as its own result model
   without replacing the old address. This covers a fulfillment
   shared with the root walk, two competing fulfillment walks, and
   repeated paths within one walk.
3. Binary and long string materialization queues a fresh definition
   and produces a primitive reference marker. Inline scalars and
   escaped short strings need no separate definition. Binary and text
   roots of tasks take the same primitive-result path (LLPs 0099 and
   0106), not the direct stream-item emitter. Binary aliases reuse the
   first registered path. Text definitions need no identity even for
   equal strings at distinct slots. The local leaf rules supply the
   fixed payload for the corresponding materialization.
4. Consequently each task writes one ordinary model and each
   materialized outline writes one fresh definition. The physical
   place of allocation maps to the authored object identity, even if
   that allocation moves between results. Inlining, copying a
   reference into its destination and resolving an outlined leaf are
   parts of one fixed recipe per logical destination, not new logical
   result owners. Every payload occurrence is thus a result, a
   definition, or part of one of those recipes. With the ordinary
   default environment and no debug channel, incidental time origin
   and timing metadata have no data references. Time origin records
   change timing state and inline timing records target task IDs, not
   fresh definition IDs. That bookkeeping (including array diagnostics)
   is silent for this data projection, not for debug consumers.

The address invariant is an admission boundary, not a general dedupe
claim. The pin can skip a path reservation at a colon or without a
registered parent. A later addressable visit is not proof that an
earlier unregistered copy is an alias. The theorem uses the stated
field/index domain so **every** possible first visit of an admitted
identity is addressable. It makes no equivalence for schedules that
could split such an identity and does not infer admissibility by
checking decoded objects. This also excludes special own-field
handling other than the specified undefined projection.

### Installation and publication

A complete definition is queued in the same regular output queue
before the model containing its first reference. It is neither the
root ID nor a handle ID. No model before that first referring model
names the fresh definition. Earlier metadata, external demand and
strong-handle lookup do not create a live reader for it. FIFO flush
and delivery therefore install it before any data lookup, even if
the defining model initializes immediately on its newline. For a
zero-byte binary definition the parser may need a further nonempty
input slice after the comma. The nonempty referring model follows
the definition, possibly with other bytes intervening, so the next
byte exists before EOF and triggers dispatch before the model. An
empty callback or EOF is not used as a dispatch step. The theorem
does not cover final direct empty length rows.

An ordinary by-value path into a **different** task always points to
an earlier completed walk: the only early root reservation is the
root task and ordinary fulfillments do not reserve their object
addresses while waiting. An earlier completed walk queues its model
first. Thus the dependency is backward in regular model order, even
if its ID is numerically larger. Induct in this order: the earlier
model has arrived and is initialized or can initialize synchronously
from its own ready prerequisites. All path components are own data
slots. A strong handle is a ready identity even when its result is
not ready. No by-value model dependency waits on that settlement.

A same-row alias is not a cross-row acyclic chunk edge. During
revival it can temporarily wait on the initializing row itself.
Every such path ends at the earlier materialization (an inline shell
or a binary slot already filled by an installed definition), never
at another alias placeholder; all intermediate path components are
inline shells. At post-parse completion the handler owns that same
chunk, so the direct same-chunk test classifies these waits as local
patches. Each patch reads only the already allocated identity, writes
its own destination and pays exactly one dependency. It does not
need fields of that identity to have finished patching, and it does
not traverse any patched alias slot. The patches can share source
shells but cannot affect one another's source paths. External readers
are not granted the local partial value. The last patch permits
publication; with no patches the normal path publishes immediately.
This proves the synchronous initialization premise for the next row
and eliminates the local parse/patch sequence as a finite expansion
of an ordinary commit. It is not a cyclic authored graph argument,
nor a general rule for blocked foreign chunks or lazy paths.

Normal producer EOF drains the queued task and definition output.
With complete FIFO the model readers already waiting are woken by
model resolution rather than by EOF. Undemanded models and installed
definitions are retained for later demand. Nothing needed by late
demand is absent at close. Full transport delivery alone is not the
observation of each Promise outcome: the compared demand must be
serviced, with normal successful settlements and no hidden external
dependencies. No arbitrary scheduling fairness before those
premises is inferred from the proof.

### Composition across words

Apply LLP 0100 to each emitted word, using the preceding
installation and empty-dispatch premises. Contract each physical
model initialization to its certified reads/writes, expanding it
into logical identities and destination commits. Internally, allocate
identity shells before filling fields, and treat storing an identity
as distinct from inspecting its contents. Layout, partial input,
demand bookkeeping and timing state make no additional data writes.
If the decoder revives a child before its enclosing allocation is
published, the synchronous action still has this finite expansion.
The same-row argument ensures there is no unsupplied read in it.

In the common abstract graph allocate the authored identities and
then fill the fixed field/index destinations from scalar recipes,
leaf values and already allocated identities. Give each result
destination its own commit with the prerequisites for its value.
Handle allocation and storage have no outcome prerequisite. Include
an abstract completion marker only after all compared outcomes and
reachable data writes, not on receipt of any EOF byte. The graph of
local writes and reads is finite and acyclic: allocations and
immutable leaf inputs first, fixed data bindings and result writes
after their required inputs, completion last. A physical task that
only refers to another result's data still commits its own slot.
The simulation can leave logical allocations implicit until their
first materialization, but uses the same authored names and can
linearize each finite expansion in dependency order.

By the LLP 0100 rank certificate each logical commit has the same
recipe and arguments in all completing schedules. Equivalently the
LLP 0105 independent-site squares hold for the abstract commit rule:
different enabled sites have disjoint destinations and only
immutable shared inputs. Every completing concrete run has the
authored normal form, including a bijection of admitted identities.
Neither actual producer words nor concrete callbacks are swapped.
The proof needs no enumeration of settlement permutations, visits
or transport partitions and supplies no round-wide Q60 cutoff.

## Rulings

Q1–Q61 remain unchanged. Q62 has no qualified pass and Q63 is next.
This is coverage of an additional producer family, not a ruling
change, round-trip waiver or completed-pair counterexample. The prior
exact text-result SHA256SUMS digest is
`798283931ccc4cce3b0646b79ee80be7dd24c0ff49ce3951c25d1fdff417989c`.

## Verification and completion

Run the focused public Node fixture for each combination of
`NODE_ENV=development|production` and `pin|release`:

```sh
NODE_ENV=development pnpm exec node --conditions=react-server harness/flight-ordinary-certificate.mjs pin
```

Opposite settlements move both first addresses and definition IDs.
The raw-row checker derives expected roles from the authored graph
before public replay. Replay compares early demand with bytewise
delivery and late demand after full delivery and end. It checks
same- and cross-row aliases, nested and repeated strong handles,
scalars, outlined text, and positive and zero-length view windows.
The four profiles are controls, not schedule enumeration.

Remaining material obligations include first visits without a
stable ordinary address, other producer/result roles and final
direct empty occurrences, foreign blocked successors and lazy or
cyclic writer debt, rejection/cancellation and their terminals,
wider byte-controller and channel-close coupling, and module,
argument, ledger and debug dependencies. Full authored round-trip
and Q61 renderer correspondence remain separate.
