# End-to-end ordinary Flight results

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node (Q18), with a separate Q61 renderer implication

## Intent and status

For every root and fixed successful outcome assignment admitted by
[LLP 0107](0107-flight-ordinary-certificate.explainer.md), in its ordinary
main-only production resource profile at
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, the completed ordinary data
observation is the same for every legal completing schedule. It also
equals a specified projection of the authored graph. The first statement
compares decodes, the second compares a decode with its author. Neither
uses equality of rendered trees as evidence. This covers arbitrary finite
admitted shapes, not all finite authored Flight graphs. B5 lifts this
convergence to the audited development profiles using the same
authored instance, including opaque reference renaming.

## Behaviour

### B1: Fix the observation before selecting a schedule

Prose-only. Use the finite, immutable, addressable DAG of LLP 0107,
including edges through every fixed native Promise fulfillment. The root
is not a Promise. Its value and each distinct Promise's successful result
have their own owners. A repeated handle names its original owner even
when it has not settled. Include all designated results and their reachable
writes when comparing complete observations. A restricted set of demanded
results gives the corresponding restriction of this observation, not
license to count undemanded results as observed.

The observation records scalar values, record own fields and their order,
dense array indices and order, native binary kinds, sizes and ordered
windows, and handle outcomes. Relate object, array, binary and handle
identities across the **whole** retained graph, including different task
outcomes. An occurrence of an already named allocation reuses it, and
distinct named allocations stay distinct. Compare scalars by SameValue
and strings by code units. The binary observation uses the LLP 0097 window
interface and fixed endianness, not transport-dependent storage placement.
It does not compare arbitrary reads on .buffer, byteOffset or unused
storage. Q52 is not a general waiver of those observations.

### B2: Every covered execution implements that observation

Prose-only. Fix an admitted author and configuration, then take any legal
successful completing producer execution and its generated word. The
following proof uses the occurrence mapping for this execution, not
the word, address table or visit order from another execution.

1. **Authored roles to emitted roles.** By LLP 0107's walk invariant, a
   first container materialization owns its fields or indices. Later
   visits refer to it, even if competing fulfillments move the first
   address to another task. A native Promise reserves one strong task,
   not one per occurrence, and that task emits its own model even if its
   result is a reference. Walking the finite reachable closure cannot hide
   a handle behind deduplication because the first materialization visits
   all its slots. Count root and Promise models, native definitions and
   text definitions, not one model per assembled value. The scalar root
   and Promise paths, including binary and outlined text results, emit a
   model (LLPs 0099, 0106 and 0107), not a stream item. The named profile
   excludes ancillary emitters, rather than erasing unknown occurrences.
   Normal drain delivers the queued output to the sink under its service
   premise.
2. **Emitted roles to complete occurrences.** Use the already derived
   LLP 0107 authored resource certificate, including its per-definition
   lengths and later main input for every empty definition. This
   discharges LLP 0100 framing for *each* generated word independently.
   For any complete in-order partition with stable input, the parser
   retains the header fold and payload prefix, and dispatches each declared
   window or newline model once. At an empty comma cut it dispatches on
   later nonempty input without consuming that input's first byte. Neither
   normalization at that offset nor EOF is an actual dispatch. A larger
   slice may supply multiple occurrences, an empty callback supplies none,
   and no partition changes the occurrence roles or wire order.
3. **Occurrences to installed or retained inputs.** LLP 0107 queues the
   fresh definition before the first referencing model, with no earlier
   reader of its ID. Thus a complete native definition installs before
   use, even under immediate demand. This is not a wake-up theorem for
   native-definition listeners. A strong lookup targets a model chunk,
   gives a handle without waiting for its value, and cannot create that
   native-definition debt. Completed models resolve the correct pending
   slots or remain retained as initialization recipes.
4. **Inputs to writes and publication.** A foreign by-value path names an
   earlier materialization in regular queue order, not necessarily a
   smaller ID. Induction in that order gives an initialized value or a
   retained recipe that initializes with all its foreign inputs ready.
   In-row patches under LLP 0107 read earlier inline shells or installed
   binary slots along paths not themselves patched. They write only
   their own destinations and discharge exactly their own handler debt.
   They can store an identity without reading the unfinished fields of
   the referent. The last patch, not a partial-shell read by an external
   observer, allows publication. These concrete branches justify a finite
   expansion into allocation, fixed slot writes and a result commit.
   This is not an acyclic-rank proof through general live cyclic chunks.
5. **Publication to retained demand.** Apply the ordinary retention and
   grant boundary in LLP 0108 and the coverage ledger. A demand before
   receipt waits on the result model, during initialization cannot obtain
   a partial value, and after retained receipt can initialize or reuse the
   same answer. After full delivery normal EOF cannot turn one of these
   recipes into a missing slot or supply a missing prerequisite. Early,
   interleaved and post-EOF demands for the root and nested handles
   observe the same answers once served. Fair service is not derived
   from retention. With settlement, functioning sink and delivery,
   successful allocation/initialization, and service of demanded work,
   the remaining finite required receipts, synchronous initialization
   expansions and grants drain. No guarantee is made under starvation,
   resource exhaustion, cancellation or interrupted delivery.

Name the abstract allocations and destinations from the author before
scheduling, as in LLP 0107. Each step above either stutters or supplies
the immutable input, allocation or uniquely owned write for those
destinations. Logical bindings store allocated identities, not mutable
copies of their contents. The rank recursion of LLP 0100 therefore gives
the same value at each commit. In LLP 0105 terms, eligible abstract writes
have disjoint owners and immutable prerequisites. No square swaps concrete
callbacks or permutes bytes. After the designated closure drains, both
preservation and reflection of aliases follow from one allocation per
authored identity and no merges between different identities. This
argument works for two different legal generated words as well as two
partitions of the same word.

### B3: Identify the normal form with the author separately

Prose-only. This is stronger than two runs agreeing on some output.
At each scalar slot the inline inverse in LLP 0099 preserves JSON
scalars, the special number and undefined markers, exact BigInt and
escaped short string code units. For long text the LLP 0106 outline
supplies the authored scalar string via the UTF-8 inverse in LLP 0100.
At each native leaf LLP 0097 supplies the original kind and exact window
and uses the allocation at the installed definition. At each container
the fixed walk and revival preserve the labeled ordered fields or indices,
except that plain-record revival deletes own undefined fields (R-087).
An undefined array index remains present and an undefined result still
fulfills its own slot. Induct over the fixed authored graph and the
recipient slot recipe, using the preassigned identity for a repeated
node. This gives the authored content, presence, owners, fulfillment
values and admitted alias relation, not just agreement between decodes.

For this round trip apply Q52/R-082 to the view-to-backing-buffer edge
only. Keep explicit buffer nodes and explicit aliases to a view, even
when two views have equal windows. Q53/R-083's ordinary-record identity
qualification is not needed for this addressable fragment. It neither
admits nonaddressable first visits into this proof nor weakens decoded
pair comparison. Under Q54 use R-087 only for own enumerable string-keyed
undefined fields of plain records. Error as data is absent here, so
R-084's production redaction, R-085's development stack filtering and
R-086's development empty-message diagnostic are not used. None of
these round-trip projections can erase a difference between two
completed decodes. No new loss or equivalence exception is inferred.

### B4: Pass only the certified observations to the renderer

Prose-only. Given the completed relation above, the independently
certified LLP 0111 renderer has equal selected quiescent host trees
under Q61 with the same component definitions, fixed initial state,
props, context, environment and external read results. Each declared
read must factor through that relation, including identity tests and
field presence, and subsequent operations must be congruent. Ordered
structural evaluation must be finite and total and the actual quiescent
commit must implement it with sufficient demand and render service.
Do not read back discarded backing placement or auxiliary diagnostics
through this implication. The structural certificate is sufficient,
not proved necessary or implied by every history-free renderer. R-088
is the existing application and boundary, not a broader renderer proof.
No claim is made about intermediate trees or delivery histories.

### B5: Transport opaque identities through the development convergence

Prose-only. Retain B1's author and observation. Before comparing
executions, distinguish three sorts of keys:

- Allocation keys are authored record, array and native binary
  identities, and authored Promise identities for strong handles.
- Result slots are root and one fulfillment slot per authored Promise,
  independently of the allocation returned there. Field and index
  destinations are keyed by their container identity and slot.
- Payload and presence are fixed separately by B3's authored projection.
  Observing equal contents neither creates an allocation key nor
  identifies two keys. Text outlines supply scalar contents, not
  reference identities.

For a covered execution E, maintain a partial map from allocation keys
to the actual client references allocated so far. Extend it only on
ordinary first materialization or canonical strong-slot creation, never
on another read of the same key. Maintain a separate result-slot
interpretation from owner to task/chunk. Root and a Promise returning a
reference commit to their own slots, without moving the home of the
referent. A handle is opaque here: it can be stored, compared for
reference identity and used under the existing result-demand contract.
Its identity is not the identity or content of its eventual payload.

**Why this interpretation is injective and stable.** LLP 0107's
addressability and registration invariant gives one ordinary home per
authored container or binary leaf in each schedule. Revival allocates
a fresh shell for each inline materialization, and the installed native
definition supplies a fresh native value of its defined kind. Distinct
views with equal windows still use distinct definitions. For a retained
model the synchronous initialization branch or its same-row patches
store those references, not clones. Foreign-path reads use the same
initialized home. Strong lookup instead uses the one chunk for the
reserved task ID. A lookup or early timing attachment can be first
to create that chunk without changing its identity, and subsequent
ordinary resolution fills that very slot. Distinct tasks have distinct
IDs, and chunk references are distinct from ordinary shells and native
values. None of these correspondences is inferred from payload equality
or a comparison of two decoded graphs.

**How diagnostics enter the same induction.** First discharge framing
for the *whole word* with that execution's applicable resource
certificate. Do not project the bytes or infer disjointness from a
successful parse. LLP 0113's fresh ancillary reservations may shift
ordinary IDs, but cannot shadow an ordinary slot or alter the ordinary
dedupe entries. Fresh IDs can be erased from the abstract allocation
and writer state even when their private prerequisites initialize on
replay. LLPs 0114 and 0116 require a different case for scalar timing:
it targets the very same ordinary task ID, so ID disjointness would
be false. Its synchronous debug attachment may create the pending
chunk, but installs no ordinary result, pays no ordinary patch debt,
and adds no value prerequisite. In the refinement it can establish
the slot's canonical identity early, without publishing any ordinary
destination. Ignore retained timing metadata, performance edges and
diagnostic effects only in the ordinary projection, under the
applicable host premises. Debug timing attached to a published chunk
does not become a field of its ordinary payload. At matching ordinary
steps of a fixed execution this leaves the same B2 writes and commitment
conditions. Across different schedules there need not be matching
physical allocation prefixes.

For each visible destination d with authored reference key k, its
observed reference in E is the map's value at k. The proof is by B2's
ordered installation and publication induction, including local
patches, and by stable retention after a commit. Independently each
visible destination has its B3 contents and presence. After demand
drains for the designated closure, both executions have an allocation
for every visible key. Renaming the retained references of E to those
of F by the common key is a bijection on these images: injectivity
makes it well-defined and one-to-one, and every retained reference in
scope has a key. It preserves the destination and result owner, hence
preserves **and reflects** reference equality, even when the shared
object was first materialized by different tasks or when their numeric
IDs differ. Before completion the same argument relates only keys
visible in both observations. Neither task order nor an incidental ID
is part of the observation. B4 uses this relation only for congruent
renderer reads.

Apply the induction at the pinned source, with the ordinary admission,
successful service and independent resource tests of the cited
profiles:

| Profile | Required bridge |
|---|---|
| LLP 0107 production | Ordinary resource bound and ready installation, no ancillary work in the named profile |
| LLP 0113 development, replay and profiling off | Audited main-only scalar-warning reservations and framing, disjoint diagnostic writes |
| LLP 0114 B1–B3 development timing, replay off | Same ordinary/warning bridge, both async-sequence lookups uniformly null, finite clocks and synchronous scalar attachment |
| LLP 0115 development replay, profiling off | Same warning bridge, with its external retained-frame bound, successful nested serialization, private synchronous closure and inert replay host |
| LLP 0116 development replay and timing | Both bridges under the combined profile, including inert track marks and normal host timer operations and capacity where callbacks run |

This closes the ordinary completed identity and payload observation
for the named combined development profile as well as the simpler
ones. It does not require waiting for diagnostic drain to observe an
ordinary value. It gives no correspondence for unproved default
builds, forwarded async sequences, nonaddressable or other authored
roles, split routing, ledgers, or arbitrary reentry and lifecycle.
Missing resource, ordinary writer, or diagnostic noninterference
premises cannot be recovered from the opaque renaming. Module loading,
action invocation and feature discovery are not part of the result.

### B6: Check the allocation and result-owner obligations in Q48

TLA tree/l4/flight-wire/FlightOrdinaryIdentity.tla#ContentOracle
TLA tree/l4/flight-wire/FlightOrdinaryIdentity.tla#AliasPartition
TLA tree/l4/flight-wire/FlightOrdinaryIdentity.tla#RoleBinding
TLA tree/l4/flight-wire/FlightOrdinaryIdentity.tla#OrdinaryEnabled

Check equal contents independently of references, the two directions
of the authored equality partition, and references at their declared
roles. Splitting the shared result or merging it with a distinct
equal-content root child leaves the payload oracle satisfied but
breaks the partition. Swapping two distinct handles at all their
root sites preserves both contents and the partition but breaks
binding to the authored result slots. This is a binding fault
relative to the authored allocation witnesses, not evidence that a
client could recover task provenance from opaque handles alone.
Before ordinary completion an ordinary step remains enabled
independently of diagnostic steps.

### B7: Adapt the pinned R-088 production fragment with ledgers enabled

Prose-only. Fix the exact author in `harness/flight-wire.mjs` at
`9a6858806bc10dc28ca185e197a2f1d10d2f72ed`: a fresh plain record
with own fields `label: '$🍐'` and `branches`, a fresh dense two-entry
array of distinct native Promises, and fixed successful string results
`'left'` and `'$right'` at positions 0 and 1. No other author or
settlement outcome is admitted. For each legal completing schedule of
this fragment, derive its word and slot correspondence before comparing
decodes. This does not impose the archive's wait for a first reveal on
every schedule, and it does not turn a synthetic reordered replay into
a producer execution.

**Configuration and host cut.** The Q54 script selects pinned local
webpack Node server/client CJS artifacts, verifies the built, DOM and
Flight pin stamps and records the loaded hashes. At the archive commit,
`scripts/build-flight.sh` uses experimental `NODE_PROD`. The pinned
Rollup replacements give production, non-profiling and experimental,
so `enableFlightLedgers = __EXPERIMENTAL__` is **on**. The local feature
patch disables component performance tracks, not ledgers.
The public server option includes a debug Writable but both halves of
its routing are development-gated. The client gets no debug options,
an empty module map and no server module map or module loading. There
are no temporary references or tee. Do not infer the flag settings or
the absence of other work from the observed byte count.

Use unmodified built-ins, ordinary own data slots, no pre-registration
as references or tainted values, and native Promise reactions without
user thenable code. There is no server component, lazy initializer,
external hint, ledger API call, nested request, or reentrant or
adversarial host work. Node request storage is supported. Require
normal AsyncLocalStorage run/restore and context capture (snapshot or
bind), with no external async hook that acts on the request or units.
Require successful allocation and host calls, regular sink/flush
service, stable byte ownership, full FIFO input before normal end and
service of the root and both results. These are conditional host and
liveness premises, not consequences of the build flags or EOF.
The archived Flight hooks append observations of IDs, statuses,
strings and event sizes to private lists. The stage reader only looks
up a status in the existing chunk map, never calling the allocating
chunk lookup. Hooks do not change payloads or arguments, settle values,
call back into Flight or change service decisions inside a step, and
must return normally. The archive installs no DOM host observers, so
the archived DOM wrappers return the original results without observer
effects. Erase the logging and status reads as stutters, not the actual
driver operations that settle, feed, demand and end.

**Producer induction.** Initially there is one task at 0, a fresh dedupe
map except for the registered root, a null ledger state and an empty
ledger queue. Node allocates the root unit at task creation. Each
`createTask` advances the ordinary counter once, and `createTaskWithID`
owes one ordinary model and creates a unit **using that same ID**.
The fields `totals`, `dirtyDeltas` and `dirtyReferences` start null
and `declared` false. The first-pass and retry wrappers carry and
restore the unit for attribution. Capturing a Node async context is
not capturing a ledger. The two discovered tasks have the root as
creator, but allocation and links alone neither declare units nor add
wire debt.

The root consumes its own dedupe entry as `modelRoot` and emits its
contents. This is not the branch that returns another row's reference.
The array receives its first address under `branches`; its indices are
walked in authored order. Each distinct Promise is first seen at its
one position, so ordinary strong serialization reserves 1 then 2 and
registers each Promise, without taking the existing-entry reuse arm.
Returning those strong tokens is discovery, not foreign-row reuse.
No task walks a Promise again as its model: notification installs the
fixed primitive before pinging the task. In particular a native Promise
already resolved before discovery but not instrumented still supplies a
native asynchronous reaction. Neither native reaction nor the work for
its result can interrupt the root walk. Once eligible, the two tasks
can be serviced in either order allowed by the actual scheduler,
including in one work batch. Each short scalar result takes the
terminal JSON model path of `retryTaskWithRequest` at the existing ID,
not the direct text path of `emitChunk`. The completed status and
abort-set removal prevent further publication by the same task. No
fulfilled value introduces another object address, task or wait.

At every prefix the only walked objects are that root, array and two
unregistered-on-first-visit native Promises. None is an element, a
ledger data wrapper or a ledger total. Their closed inputs cannot call
`addToLedger` or forward a decoded total, and there is no tagged input
to declare a capture. In particular the root's self entry, array's
first registration and fresh Promise entries never reach
`recordUnitReference`. Thus neither write, capture/total
serialization nor foreign reuse can call `ensureRequestLedgers`.
Task context setup, settlement and flush do not change that invariant.
At every batch completion `completeLedgerWork` returns on null
request state, and the ledger-priority flush iterates an empty queue,
without a destination write, capacity check or pending-chunk payment
there. No ledger declaration, delta, reference, value prerequisite,
writer or close/drain obligation is introduced. The three ordinary
queued models pay exactly the three ordinary reservations on serviced
flush. Stalling the destination under the ordinary host rules can delay
drain but cannot create a ledger row.

**Framing and fulfillment.** This is LLP 0107's reservation method with
an independently discharged ancillary branch, not an application of
its flag-off premise. The post-root budget is exactly two, both strong
tasks. There are zero text-outline, binary, context and ancillary
advances. The largest ID is 2. The regular FIFO has root first and
then each of the two result models once, in actual publication order.
The following notation shows each full line before its LF.

| Owner | Line | JSON payload bytes |
| --- | --- | ---: |
| Root | `0:{"label":"$$🍐","branches":["$@1","$@2"]}` | 43 |
| Position 0 | `1:"left"` | 6 |
| Position 1 | `2:"$$right"` | 9 |

All IDs are single hexadecimal digits followed by colon. These are
newline JSON models, with UTF-8 scalar content and no embedded LF.
No length field or empty length window has to dispatch on later input.
LLP 0100 therefore supplies exactly these complete occurrences for
every admissible byte partition, even through the four-byte pear.
No conclusion uses logical row permutations or an inference from
successful drain to framing.

Instantiate B2 and the ordered authored destinations of LLP 0107
directly. The inline record and array each have one materialization
home, and the two strong lookups create or return distinct canonical
chunks at 1 and 2 without reading their values. The normal model row
dispatch has one writer per ID. There is no by-value path, same-row
patch, load or definition-install debt. In particular no ledger tag
or total token dispatches, so the client's null ledger state stays
null through close. Root revival fills the label and both own indices
without suspending on a result. The string inverse unescapes the
leading dollar at the label and right result. Result receipt either
services waiting clients or leaves the recipe retained for later
initialization, including after clean EOF. No demand returns a partial
root, changes result owner, or creates a replacement handle for a
retained recipe. With designated demand and successful service the
completed observation matches the root record, dense array and
distinct stable handles by their authored roles, each with its fixed
fulfilled string. B3's authored comparison needs no loss ruling here.
The proof is per schedule and includes the alias partition and
fulfillment owner, not merely equality of the unordered strings.

**Render handoff.** Supply this completed relation to
[LLP 0111 B5](0111-flight-quiescent-render.explainer.md#b5-certify-the-r-088-primary-tree-on-the-pinned-dom-path)
only for the pinned history-free non-hydrating root, with B5's fixed
inputs, successful primary render and mutation service, and its tree
projection (including inline display, not serialized style bookkeeping).
The resulting visible `main` contains `h1($🍐)`, `span(left)` and
`span($right)` in that order, with no fallback left. Flight service
alone does not imply that commit. There is no implication for the
history root, active ledgers, other producers or builds, arbitrary
logical reordering, or the remaining Q62 domain.

The predecessor and R-088 seals and the Q54 live pair are provenance
and controls, not enumeration of the proof domain. The R-088
certificate manifest digest is
`fd807fa0347aac24b3a9a9f5694dea5dff024bde6e9bcf4c8fc841576d8d4edb`.
No new model, runtime probe, replay or stopped-lane check is needed.

### B8: Reusing one ordinary Promise records an undeclared ledger edge

Prose-only. Use B7's exact React pin and experimental webpack Node
`NODE_PROD` profile (production, non-profiling, ledgers enabled and Node
request storage supported). Use the ordinary public pipe/reader pair,
an empty server manifest and client module map, no server module map or
module loading, and no temporary references, tee,
debug route or partial-response option. No probes are needed. If using
the instrumented build recipe, leave both optional observation globals
unset. The authored root is the fresh, dense, ordinary array `[p, p]`.
Both own positions hold the same fresh native Promise with no initial
Flight status or other custom properties. It fulfills once with the
fixed short string `'$🍐'`, possibly before discovery. The array and
built-ins are unmodified throughout. There are no other model inputs,
elements, custom hooks, ledger API calls, captures, writes or forwarded
totals. Use B7's successful host, async-context and FIFO service premises.
In particular use a non-reentrant host, no foreign hints or taint
activity and no cache-signal listener. Only ordinary successful
delivery and normal end are in scope.

**Discovery and reuse.** The root starts at 0, with its own by-value
dedupe entry, `keyPath = null` and `implicitSlot = false`. It owns
unit 0. First pass and retry install that unit, and
`resolveRunningUnit` prefers the synchronous current unit to storage.
When resolving the root array the ordinary object self-entry clears
`modelRoot` and falls through to the array fragment path. That path
returns the array without a contextual wrapper. The JSON model walk
then resolves its two indices in order.

At index 0, the thenable branch has no entry for `p`.
`serializeThenable` creates one ordinary strong task at 1 with a unit
at that same ID and creator unit 0. Task creation initially registers
the object by value, and the outer thenable branch overwrites that
entry with ID 1 and the strong reference `$@1`. The default native
path installs a status-bookkeeping reaction and a task-notification
reaction. Neither runs during the synchronous walk, even for an
already-fulfilled native Promise. At index 1 the entry is now present,
the context is still ordinary, and `modelRoot` is not `p`. This is
the actual reuse arm, not another discovery or a root self-reference.
It calls `recordUnitReference(unit0, 1)`, then returns the same
`$@1`. Neither the null-unit nor same-ID guard applies.

**Buffered edge, no output debt.** The call allocates request ledgers
with null declarations and null forwarded totals. It appends unit 0
to `dirtyUnits` once and stores the number 1 in
`unit0.dirtyReferences`. Both units remain undeclared with null totals
and null dirty deltas. Unit 1 stays clean. This is a non-null server
ledger state, unlike B7. Neither unit allocation nor edge recording
advances a ledger ID, reserves a chunk or enqueues a row. The closed
walk contains no capture wrapper, raw or decoded total, component
execution or ledger write. Settlement replaces the task's model with a
primitive, so later work does not revisit the Promise or discover
another object. Thus nothing can initialize declarations or forward
totals. Both batch completion and the last-task readiness path call
`completeLedgerWork`. Its null-declarations return leaves the edge
buffered even at the last batch. It does not declare units, clear the
dirty list or emit an F row. There is no later declaration or flush of
this edge in this request. This is a wire and completion result, not a
claim that the retained bookkeeping takes no memory.

The status reaction updates the original Promise only. The one
notification reaction installs the string and pings the existing task.
The opening-phase microtask, scheduled OPEN transition, and subsequent
work or flush scheduling may change batching and delivery timing but
do not add model owners. The thenable debug forwarding branch has no
development or profiler body here, and the async-sequence root marker
is development-only. No imports, hints, errors or profiling output
are reachable. On final service, the ordinary readiness callback is a
no-op, cache-controller abort has no listener work, and experimental
taint cleanup unregisters the initially empty cleanup queue. None of
these steps declares a ledger or adds a writer. In particular the
ledger-priority flush always sees an empty queue and cannot write,
expend a pending chunk or stop regular output there.

**Regular word and ownership.** Root serialization appends its row
before the Promise reaction can run. The retry emits the already
escaped short scalar by the terminal JSON model branch, at ID 1, not
through a text outline. It marks the task completed and removes it
from the abort set. No other path writes that ID. The only reservation
advances are for tasks 0 and 1, each owing one regular chunk. Whether
pipe attaches before or after either publication, the regular FIFO
offers root then result and pays each reservation once, leaving
`nextChunkId = 2` and `pendingChunks = 0` after service. There is no
ledger payment or ledger condition on drain or close. The 27 bytes fit
in a Node write view even if both rows flush together. The regular
host offers the buffered prefix in order at completion of writing.
The proof assumes ordinary writable acceptance and flush service and
does not certify a capacity-stopped lane.

| Owner | Complete line before LF | JSON payload bytes |
| --- | --- | ---: |
| Root array | `0:["$@1","$@1"]` | 13 |
| Shared result | `1:"$$🍐"` | 8 |

These are ordinary untagged newline JSON models with single-digit hex
IDs. There is no length row, trailing empty window or later-input
obligation. LLP 0100 gives these same two complete occurrences under
every admissible FIFO byte partition, including splits inside the
pear. No swapped row replay is part of the proof.

**Canonical identity and complete service.** The reader obtains chunk
0 and dispatches the untagged rows as models. Root initialization
revives one dense array in index order. Each `$@1` performs the same
retained-map lookup without initializing or waiting for the result.
If receipt has not installed chunk 1, the first lookup creates the
pending chunk and the second finds it. If the result arrived before
root initialization, its receipt already put the resolved recipe in
that same map. Both positions then find the existing chunk. Only the
one model receipt at 1 can supply its value. It installs the recipe
in place if pending, or creates it if absent. There is no by-value
patch, ledger prerequisite, cycle or second fulfillment writer.
Parsing `"$$🍐"` yields `'$🍐'` with no dependency.

For either root or result, a successful early subscription with a
fulfillment handler is queued and initialization on receipt wakes
the saved handlers. A subscription after receipt initializes a
retained recipe if needed or reads the initialized value, in that
same object. In particular subscriptions through both positions,
and repeated finite subscriptions through either, share one
initialization and all receive the fixed string with normal
nonthrowing, nonmutating consumer service. Promise assimilation can
schedule its own demand and callback work, but does not replace the
Flight handle in either array position. After full receipt, normal
EOF has neither a missing required slot nor a stream controller to
fail. It leaves the resolved recipes and initialized slots intact,
so even first root demand after EOF finds the already installed
result recipe and can service it. No ledger tag or total token ever
enters the client, and its close-time ledger resolution sees null.
Once native notification, retry and FIFO service are supplied, there
are only two recipes to initialize and no initialization debt beyond
them. Normal service of each designated demand completes the
observation. EOF alone does not serve demand.

Across all completing schedules of this fixed author the observation
is one dense two-position array, both positions aliasing one retained
strong handle with the same single fulfilled string. This is an
authored round trip under B3's handle comparison, not preservation
of server object identity across processes. There is no iterator
service or renderer assertion. Captured reuse, declared-ledger output
and any ledger-dependent client or close behavior remain unproved.
B9 and B10 discharge these for two separate fixed authors.

### B9: Capturing an already discovered Promise declares one empty total

Prose-only. Use B8's exact pin, `NODE_PROD` profile, public pipe/reader
pair, empty maps, absent options, host, async-context and FIFO service
premises. The author imports `createBitLedger` and `captureLedgers` from
the experimental `react` server entry, which this production build
selects. It makes one fresh bit ledger `L` and calls
`captureLedgers(p, [L])` once, outside any render, giving a fresh
wrapper `d` and one fresh total handle `t`. The root is the fresh dense
ordinary array `[p, d, t]`. `p` is B8's fresh native Promise with the
fixed string `'$🍐'`, possibly settled before discovery. No other
ledger, capture, write, cache, element, server component or forwarded
total exists. Nothing calls `t.then` on the server. The wrapper, the
total, the array and built-ins are unmodified. Only ordinary successful
delivery and normal end are in scope.

**Capture eligibility and ownership.** Index 0 is B8's discovery of
`p`: strong task 1, unit 1 with creator unit 0, and the dedupe entry
`$@1`. At index 1 the object branch dispatches on the wrapper tag before
any dedupe or thenable test, so `outlineLedgerData` runs. It first
declares the total. The request ledgers are created and the type `L` is
new, so `ensureLedgerDeclared` takes ID 2 and queues `K`. Then
`declareLedgerTotal` takes ID 3 and queues `Y`. Node request storage
is supported, so the declaration guard does not throw. The input `p` is
a non-null object, the root task has `keyPath = null` and
`implicitSlot = false`, and the dedupe map has the entry for `p`. This
is the actual captured-reuse arm, not the fresh-input arm that creates a
task. It creates a rowless reuse unit at ID 4 with creator unit 0 and
totals `[3]`. It calls `recordUnitReference(unit4, 1)`, which appends
unit 4 to `dirtyUnits` and stores 1 as its dirty reference. Then it
returns the existing `$@1`. The wrapper gets no dedupe entry. The capture
does not create a task, reserve a model chunk or add an abort-set
member. Thus task 1 stays the only writer of ID 1, with B8's terminal
string retry. At index 2 the total tag is handled before the generic
thenable path. The empty taint registry does not throw. The handle has
no decoded record, and its declaration exists, so `$y3` is returned
without a second `Y` row. Unit 0 makes no reuse edge at either index.

**Declaration, edge and priority.** The root batch ends in
`completeWork`. Declarations are now non-null and no total is
forwarded. The one dirty unit is unit 4. `declareUnit` declares its
undeclared creator first, then the unit, then the `F` edge, and clears
the dirty state. Task 1 completes in a later batch, because its native
reaction cannot run inside the first pass. There, both the readiness
call and the batch completion find no dirty unit. Unit 1 has no write
and is never declared. Ledger rows are not reservations: neither ledger
ID allocation nor queuing changes `pendingChunks`. Every flush writes
the whole ledger queue before the regular queue. If the ledger queue
were stopped, the flush would return before model rows and before the
close test. For this author the source excludes a stop; it does not
rest on B7's acceptance. Each flush calls `beginWriting`, which makes a
fresh 4096-byte view and sets the capacity flag to true. Every row here
has at most 22 UTF-16 units, so it is encoded into that view. The host
`write` is called inside the queue loops only when the view would
overflow or becomes exactly full. One flush stages at most the 80 bytes
of this response, so neither occurs. The flag stays true and each
`writeChunkAndReturn` returns true. The single host `write` is in
`completeWriting`, after all queues, which ignores its result and
resets the flag. A host `false` therefore cannot be sampled before the
final write of a flush. This is a property of sub-4096 staged flushes
only. A flush that fills a view, or one row longer than 1365 UTF-16
units, calls the host `write` inside a loop. There a `false` stops the
ledger queue before model rows or ends the regular queue early, and
only a later `startFlowing` resumes it. That broader pressure behaviour
is not covered. Each ledger row of a batch is therefore ahead of that
batch's model rows on the wire. The final close test runs after the last completion, so no
ledger row follows close. The pending count goes from 2 to 0 when the
root and result models are written. `nextChunkId` ends at 5. With an
early pipe the order is `K Y Q0 Q4 F4 R0 R1`. With a late pipe it is
the same, because both batches put rows in the queues in that order.

| Row | Complete line before LF | Bytes with LF |
| --- | --- | ---: |
| Type | `2:K0` | 5 |
| Total | `3:Y2` | 5 |
| Root unit | `0:Q[null,[]]` | 13 |
| Capture unit | `4:Q["0",["3"]]` | 15 |
| Reuse edge | `4:F["1"]` | 9 |
| Root model | `0:["$@1","$@1","$y3"]` | 22 |
| Shared result | `1:"$$🍐"` | 11 |

The 80 bytes are less than one 4096-byte Node write view. All IDs are
single hexadecimal digits. Every tag is in `A`–`Z`, so the binary client
scanner splits the ledger rows by newline. No row has a length field.
LLP 0100 framing gives these complete occurrences for every admissible
byte partition.

**Client graph installation.** Dispatch is in wire order. `K` installs
type 2 as a bit ledger. `Y` finds that type and creates total record 3
with a pending chunk. This chunk is outside the model chunk map and has
the total tag. `Q0` creates unit 0. `Q4` creates unit 4, links it as a
child of unit 0, marks it as capturing type 2, and queues it in
`pendingCaptureUnits` of record 3. `F4` gives unit 4 a reference to a
placeholder unit 1. Tracking is off, so no dirty queue forms. No ledger
row creates, resolves or errors a model chunk. Root revival is B8's
revival with a third position. The two `$@1` positions share chunk 1,
and `$y3` returns the existing total chunk without waiting. The
declaration always precedes the root row, so the lookup cannot miss.

**Total demand and EOF separation.** The root and result complete as in
B8 and do not depend on EOF. The total chunk stays pending until the
end. A fulfillment handler added before EOF is queued. The Node `end`
callback calls `close`. The ordinary non-partial path then calls
`reportGlobalError`, which resolves totals **before** the model chunk
settlement loop. For record 3 it reduces the closed graph once: the
queue starts at unit 4, which has no cells, and follows its one
reference to unit 1, which has no cells, references or children. The bit
cell stays `false`. The graph is closed, so the record releases its
graph. The chunk is initialized to `false` and queued handlers are
called. Without a handler the chunk stays a resolved ledger recipe.
Later `then` or read initializes it to the same `false`. Model chunks 0
and 1 are complete, and IDs 2–4 have no model chunk, so the settlement
loop errors nothing. No total value is available before EOF, and EOF
alone does not serve root or result demand.

The canonical ordinary result is `[h, h, T]`. `h` is the one retained
strong handle at chunk 1, fulfilled with `'$🍐'`. `T` is the decoded
total handle, which fulfills with `false` only after normal EOF. This
holds for every completing schedule and byte partition of this author.

### B10: One write in the reused Promise task reaches the capture

Prose-only. Change only B9's Promise outcome. The author also imports
`addToLedger` from the same entry. There is one `react` instance, so the
server installs the shared async dispatcher that the export calls. `p`
fulfills once with a fresh keyless and refless element of a plain
synchronous server function `W`. `W` calls no hooks, calls
`addToLedger(L)` once with the same `L`, and returns `'$🍐'`. No other
code calls `addToLedger` or `W`.

**One attributed write.** The root batch is exactly B9's, because the
root walk does not visit the fulfilled value. The native notification
puts the element in task 1 and pings it. The retry installs unit 1 as the
current unit. The element is not in the dedupe map and the row is small,
so `renderElement` calls `W` once through the production
function-component path. The write normalizes to `true`. The current
unit is unit 1, and task 1 is still in the abort set, so the write is
not ignored. `writeLedgerEntry` puts unit 1 in `dirtyUnits` with a bit
cell. `W` returns a string, so the retry takes B8's terminal path and
writes `1:"$$🍐"` at ID 1. Task 1 completes, and the readiness call runs
`completeLedgerWork` before the batch completion. It declares unit 1
with its already declared creator, then emits the delta for type 2. The
batch completion has nothing left.

| Row | Complete line before LF | Bytes with LF |
| --- | --- | ---: |
| Write unit | `1:Q["0",[]]` | 12 |
| Delta | `1:Z["2",1]` | 11 |

These two rows are appended to the B9 ledger queue after `F4`. Thus the
ledger order is `K Y Q0 Q4 F4 Q1 Z1` for any pipe time. On the wire both
rows always come before `R1`. They come after `R0` only when the first
batch has already flushed. The total is 103 bytes, so every flush
stays below one view and B9's no-stop derivation applies. Reservations,
`nextChunkId`, close and framing are as in B9.

**Reachability and result.** `Q1` fills the placeholder unit 1 that
`F4` made, and links it as a child of unit 0. `Z1` sets
its bit cell to `true`. At EOF the reduction for record 3 starts at
unit 4 and reaches unit 1 only through the `F` reference. Unit 4 has no
children, and no capture unit reaches unit 0. Without that reference
the total would stay `false`, as in B9. The total therefore fulfills with
`true` after normal EOF. The canonical ordinary result is `[h, h, T]`
with `h` as in B9 and `T` fulfilled with `true`.

**Remaining obligations.** B9 and B10 cover only these two authors: a
bit ledger, one capture after discovery, one exposed total, and at most
one synchronous write from a server component that the reused task
renders. B11 adds one capture before discovery. Still unproved are:
mask, min, max and set ledgers; multiple or nested captures; other
captures before discovery; keyed or implicit-slot captures; writes
after `await` through storage; cache units; forwarded decoded totals;
taint on entries; backpressure that stops the ledger queue; abort, error and partial-response close; development and
profiling profiles; and renderer demand such as `use(T)`.

### B11: A capture before discovery owns the Promise task through a child edge

Prose-only. Use B10's pin, `NODE_PROD` profile, public pipe/reader
pair, empty maps, absent options, host, async-context and FIFO service
premises, and B10's imports. The author makes one fresh bit ledger `L`
and calls `captureLedgers(p, [L])` once, outside any render, giving the
wrapper `d` and the one total handle `t`. The call only stores `p` in
`d` and does not touch it. The root is the fresh dense ordinary array
`[d, p, t]`, so the capture is walked before `p` is discovered. `p` is
a fresh native Promise with no `status` or other custom property. It
fulfills once with B10's element of `W`, possibly before the render.
`W` calls `addToLedger(L)` once and returns `'$🍐'`. Nothing else
writes, captures, caches, forwards a total or calls `t.then`.

**Fresh capture task.** At index 0 the wrapper tag dispatches to
`outlineLedgerData` before any dedupe or thenable test. The total is
declared first: type `L` takes ID 1 with `K`, and the total takes ID 2
with `Y`. The dedupe map has no entry for `p`, so the reuse arm is
skipped. `createTask` takes ID 3 for `p` with the root's `null` key
path and no implicit slot. It counts one pending chunk, adds the task to
the abort set and writes the dedupe entry `$3` for `p`. Its unit 3 has
creator unit 0, because the first pass runs with the root unit current.
Unit 3 receives totals `[2]` before `retryTask` runs. This retry is
nested in the root walk, with unit 3 current. `modelRoot` is `p`, so the
entry `$3` is passed over, and the thenable path calls
`serializeThenable`. A native Promise has no string status, so the
default arm runs.

**Child Promise task.** That arm creates task 4 with key path `null`,
the second extra pending chunk and the dedupe entry `$4`. Its unit 4
has creator unit 3, the current unit. Flight then sets `p.status` to
`pending` and attaches the notification that, at line 1849, puts the
fulfilled value into task 4 and pings it. The thenable path rewrites
the dedupe entry to `$@4` and returns that reference. The retry stores
the terminal string row `3:"$@4"` in the regular queue, completes
task 3 and removes it from the abort set. Tasks 0 and 4 remain, so no
readiness completion runs. `outlineLedgerData` sees task 3 completed
and returns `$3`. The wrapper gets no dedupe entry. Nothing records a
reuse reference here, so no unit is dirty after index 0.

**Subsequent reuse.** The nested retry left `modelRoot` as the string
`$@4` and restored unit 0 as current. At index 1 the dedupe entry for
`p` is `$@4` and `modelRoot` is not `p`. The walk calls
`recordUnitReference(unit0, 4)`, which queues unit 0 with reference 4,
and returns `$@4`. No task, reservation or abort-set member is added.
At index 2 the total is serialized as `$y2` without a second `Y` row,
as in B9. Thus task 3 is the only writer of ID 3 and task 4 the only
writer of ID 4. The root row `0:["$3","$@4","$y2"]` is queued after
row 3, because the walk ends before the root row is pushed.

**First batch.** Completion finds declarations and the one dirty unit
0. It declares unit 0 and emits its `F` edge to row 4, although unit 4
is not yet declared. Unit 3 has no write and no reference, so it is not
declared in this batch. The native reaction cannot run inside the first
pass, so task 4 cannot complete there.

**Write batch.** The retry of task 4 runs with unit 4 current. As in
B10, `W` is called once and its write normalizes to `true`. Task 4 is
still in the abort set, so the write goes to unit 4. The retry queues
`4:"$$🍐"`, completes task 4 and empties the abort set. The readiness
call then completes ledger work. `declareUnit(unit4)` collects the
undeclared ancestor unit 3 and stops at the declared unit 0. It emits
unit 3, with its totals, and then unit 4. The delta for type 1
follows.

| Row | Complete line before LF | Bytes with LF |
| --- | --- | ---: |
| Type | `1:K0` | 5 |
| Total | `2:Y1` | 5 |
| Root unit | `0:Q[null,[]]` | 13 |
| Root reuse edge | `0:F["4"]` | 9 |
| Capture model | `3:"$@4"` | 8 |
| Root model | `0:["$3","$@4","$y2"]` | 21 |
| Capture unit | `3:Q["0",["2"]]` | 15 |
| Promise unit | `4:Q["3",[]]` | 12 |
| Delta | `4:Z["1",1]` | 11 |
| Result | `4:"$$🍐"` | 11 |

**Counters, priority and framing.** `nextChunkId` ends at 5. Ledger
IDs and queuing do not change `pendingChunks`, which is 3 and reaches 0
only after `R3`, `R0` and `R4` are written. With an early pipe the wire
is `K Y Q0 F0 R3 R0`, then `Q3 Q4 Z4 R4`. With a late pipe it is
`K Y Q0 F0 Q3 Q4 Z4 R3 R0 R4`. A pipe between the batches gives the
early order. In every case the ledger order is `K Y Q0 F0 Q3 Q4 Z4`,
the model order is `R3 R0 R4`, and `Q3 Q4 Z4` precede `R4`. The 110
bytes are below one view, so B9's no-stop derivation applies. The close
test runs after the flush that writes `R4`, so no row follows close.
IDs, tags and LLP 0100 framing are as in B9 for every admissible byte
partition.

**Client handle and value.** `K` and `Y` install type 1 and total
record 2. `Q0` creates unit 0. `F0` gives it a reference to a
placeholder unit 4. `R3` arrives before `R0`, so at root revival chunk
3 holds a resolved model. `$3` initializes it: its value `$@4` is chunk
4, and the outlined-model map returns that value unchanged. `$@4` at
index 1 returns the same chunk 4. `$y2` returns the total chunk. So the
canonical ordinary result is `[h, h, T]`, where `h` is the one retained
chunk 4. `R4` fulfills `h` with `'$🍐'`, without EOF. Chunk 3 is
internal and not exposed.

**Reachability through the child edge.** `Q3` finds unit 0 and record
2. It adds unit 3 to the children of unit 0, gives it the captured type
and appends it to the pending capture units of record 2. `Q4` fills
the placeholder unit 4 and adds it to the children of unit 3. `Z4`
sets its bit cell to `true`. The reduction for record 2 starts at
unit 3, which has no cells and no references. Its only path is the
child edge to unit 4, which captures no ledger and is not filtered,
and which holds the `true` cell. The `F0` reference belongs to unit 0,
which is not a capture unit and is not reached from unit 3. If `Q4`
lacked creator 3, the total would stay `false`.

**EOF separation.** The graph is final once `Z4` is dispatched, which
is before `R4`. No later row changes it, so the reduction reads `true`
whenever normal EOF is served. The proof does not depend on when the
client sees EOF, or whether it does. Normal EOF is only the premise for
fulfilling `T`, as in B9; without it `T` stays pending. Neither `h` nor
the root depends on EOF. With normal EOF, `T` fulfills with `true`.

If `W` did not write, unit 3 would never be dirty or an ancestor of a
dirty unit. `Q3` would not be sent and record 2 would have no capture
unit. `T` would then fulfill with `false` after normal EOF. This
variant is a source note only.

## Boundary contract

The concrete profile, authored admission, field-range test and stable
storage conditions are those of LLPs 0097, 0100 and 0107. In particular
production alone is insufficient. Profiling and ledgers are disabled,
and there is no debug destination, tee, temporary reference configuration
or external render-context work. This requires successful ordinary
output and native allocation in the fixed environment, complete FIFO
delivery and serviced demand. A framing certificate is not a bound on
engine resources or a proof that every legal execution completes.

The same decoder argument applies outside that configuration **if**
every generated word independently satisfies framing and its ordinary
roles, first materialization, installation, revival and retention are
preserved. [LLP 0113](0113-flight-ordinary-development.explainer.md)
derives that correspondence for a fixed main-only development profile
with profiling, ledgers and client console replay off.
[LLP 0114](0114-flight-ordinary-profiling.explainer.md) adds scalar task
timing under a fixed host cut for Node async-sequence forwarding.
LLP 0109 remains conditional outside configurations with an independent diagnostic
certificate. B7 separately discharges the configuration and ordinary correspondence
for just the pinned R-088 production author. B8 proves a separate
repeated-Promise author with undeclared ledger state. B9 and B10 prove
two captured-reuse authors with one declared bit total. No release parity follows.
Nor does matching the overlap
of two locally proved producer shapes establish their mixed composition.

## Sources

[LLP 0107](0107-flight-ordinary-certificate.explainer.md) supplies the
authored roles and source-level publication correspondence.
[LLP 0100](0100-flight-row-completion.explainer.md) supplies fixed-word
framing and the rank lemma. [LLP 0105](0105-schedule-reduction.explainer.md)
supplies the schedule reduction. The local native and scalar inverses,
ordinary demand rules and existing evidence are indexed in the
[coverage ledger](../docs/support/flight-wire-coverage-matrix.md).
[LLP 0109](0109-flight-development-resources.explainer.md) and
[LLP 0111](0111-flight-quiescent-render.explainer.md) state the independent
environmental and renderer premises.

- `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:5200@f732f2ad70f3`
  tie slot lookup, the returned strong handle and timing attachment to
  the same retained chunk.
- `Source packages/react-client/src/ReactFlightClient.js:5484@f732f2ad70f3`
  separates fresh native view identity from reuse of backing storage.

Pinned B7 source correspondence:

- Build and routing: `Source packages/shared/ReactFeatureFlags.js:99@f732f2ad70f3`,
  `Source scripts/rollup/build.js:434@f732f2ad70f3`,
  `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:171@f732f2ad70f3`,
  `Source packages/react-server/src/forks/ReactFlightServerConfig.dom-node.js:18@f732f2ad70f3`.
- Capture, task units and producer reuse: `Source packages/react/src/ReactLedgers.js:121@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1261@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`.
- Ledger drain and client state: `Source packages/react-server/src/ReactFlightServer.js:6098@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8078@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4466@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6088@f732f2ad70f3`.

Pinned B8 source correspondence (also uses B7’s profile, queue and
strong-handle citations):

- Discovery and undeclared ledger state: `Source packages/react-server/src/ReactFlightServer.js:1175@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1275@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1351@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3659@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5022@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6098@f732f2ad70f3`.
- Publication and side work: `Source packages/react-server/src/ReactFlightServer.js:783@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8348@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServerConfigDebugNode.js:343@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`.
- Receipt, alias and service: `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:94@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`.

Pinned B9 and B10 source correspondence (also uses the B7 and B8
citations):

- Entry and capture: `Source scripts/rollup/build.js:624@f732f2ad70f3`,
  `Source packages/react/src/ReactServer.experimental.js:90@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4942@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1361@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6154@f732f2ad70f3`.
- Declaration, edge and priority: `Source packages/react-server/src/ReactFlightServer.js:4099@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5864@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5883@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5897@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5954@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5976@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6034@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7917@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:51@f732f2ad70f3`.
- B10 write: `Source packages/react/src/ReactLedgers.js:111@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:833@f732f2ad70f3`,
  `Source packages/react-server/src/flight/ReactFlightAsyncDispatcher.js:47@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1849@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2928@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2398@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1336@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1306@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5991@f732f2ad70f3`.
- Client graph and total: `Source packages/react-client/src/ReactFlightClient.js:6242@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4519@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4543@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4572@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4602@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4641@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4716@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3117@f732f2ad70f3`.
- EOF and reduction: `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:144@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4504@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightLedgers.js:134@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightLedgers.js:175@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightLedgers.js:271@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightLedgers.js:71@f732f2ad70f3`.

Pinned B11 source correspondence and B9 flush derivation (also uses
the B7 to B10 citations):

- Capture task and child Promise task: `Source packages/react/src/ReactLedgers.js:121@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8294@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1394@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3482@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3490@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1849@f732f2ad70f3`.
- Reuse, rows and completion: `Source packages/react-server/src/ReactFlightServer.js:5022@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1275@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8348@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6098@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5976@f732f2ad70f3`.
- Sub-4096 flushes: `Source packages/react-server/src/ReactServerStreamConfigNode.js:56@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:62@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:203@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:211@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8078@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`.
- Client handle and child edge: `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightLedgers.js:285@f732f2ad70f3`.

## Invariants

- INV-ORDINARY-OPAQUE-CONTENT TLA tree/l4/flight-wire/FlightOrdinaryIdentity.tla#ContentOracle
- INV-ORDINARY-OPAQUE-PARTITION TLA tree/l4/flight-wire/FlightOrdinaryIdentity.tla#AliasPartition
- INV-ORDINARY-OPAQUE-BINDING TLA tree/l4/flight-wire/FlightOrdinaryIdentity.tla#RoleBinding
- INV-ORDINARY-OPAQUE-READY TLA tree/l4/flight-wire/FlightOrdinaryIdentity.tla#OrdinaryEnabled

## Model

The Q48 control abstracts the B2 commit expansions. One root publishes
repeated handles for two tasks and two sites for a local identity.
Either task can first materialize the shared result. Its physical
inline site is keyed by that task's reserved ID. The local and
shared identities have equal contents. Main and alt interleave up
to one and two fresh private reservations, respectively, and allow
timing to attach before either result publishes, including before
root receipt, where timing can create the canonical handle before
the root binds it. Zero still permits both orders without those effects.
Every checked run factors through the fixed authored role assignment,
so their completed observations agree modulo allocation renaming.
The finite counted steps and enabledness are not a fairness theorem.
This model does not execute framing, initialization, the Node async
hook, or the diagnostic host. Those correspondences remain source
arguments in the cited LLPs.

## Rulings

Q1–Q64 and R-088 are unchanged. Q64 remains a counted FAIL with its
exact allowance. Q62 remains open without a qualified pass or round-wide
cutoff. Q65 is next. Proof priorities and possible observation
decisions are tracked in the coverage ledger.

## Verification and completion

For B8, use committed React blobs, the verified B7 seal, and
LLP reference and pairing checks on the exact candidate tree. B8 adds
no model or runtime replay.

For B9 and B10, use committed React blobs, the verified B8 seal
(SHA256SUMS digest
`efb0885c5672114d58ce022691b7d5949b31fd1e111f3f6087f8dd5ac3169d50`),
and LLP reference and pairing checks on the exact candidate tree. They
add no model, runtime, wire or boundary probe, and no stopped-lane check.

For B11 and the B9–B10 corrections, use committed React blobs, the
verified B9–B10 seal (SHA256SUMS digest
`83f9b1c8c154f9ecbc4ea20989974a3ea6f4e20ad2b4585f3f7374a6d12440be`),
and LLP reference and pairing checks on the exact candidate tree. They
add no model, runtime, wire or boundary probe. The corrections move the
B10 notification citation from line 1807, the default thenable arm, to
line 1849, which assigns the task model. They also replace B9's appeal
to acceptance with the sub-4096 flush derivation.

For the preceding rules, use isolated files from the committed snapshot for LLP references,
pairing, the ordinary and development resource checks, the sideband
and replay checks, and the opaque identity checks with alt, zero and
the three controls. No runtime or wire probes are run. Prior combined
development evidence manifest SHA-256
`9d4297b178c2f778928f36d7fd381f3ccd9cee2a1115ce96161eae82c1bdd05d`. Prior production resource SHA256SUMS
digest `47dad144e3ba60c9a21ab0723bce312482859c348ac4fe4e6094a483b53c23ba`.
Prior renderer SHA256SUMS digest
`bc43466c93ea9448a2f96e9a006e4c017c130ba53fe257cfecda052df066e137`.
