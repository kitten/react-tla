# Evaluated server elements and client host observations

**Type:** Explainer
**Status:** Draft
**Systems:** Flight webpack Node production, React DOM production
**Date:** 2026-12-11

## Intent and status

Proposed Q69 disposition for the evaluated server elements/lazy
components, client host elements and fixed render inputs row in the
[coverage matrix](0093-flight-wire.explainer.md#wire-coverage-matrix).
The row remains open. [LLP 0237](0237-flight-evaluated-host.explainer.md)
checks a fixed synchronous tree. This candidate adds a finite public
correspondence for the successful suspended picture path. B5–B8 extend
the correspondence to a bounded evaluated-host envelope with both
inline and outlined child owners and both implicit-slot values.
B9 checks two outstanding targets, each suspended twice.

## Behaviour

### B1: Compare evaluation and host context on one finite family

This is a prose-only evidence boundary. Cross four fixed child component
outcomes with two keyed host parents. Each child receives the same fixed
`label` prop, `$🍐`. The outcomes are a synchronous return, one
successful retry of `use` with a stable native Promise, one successful
async return after awaiting that Promise, and one public `lazy`
initializer that resolves to a module with a synchronous default
component. In each pending case the producer publishes its root before
the gate is released. The fixed gate result or lazy module is independent
of transport and mount timing.

The `section` parent has an evaluated keyed `b` followed by a keyed
`i`. The `picture` parent has a keyed `source` followed by the evaluated
keyed `img`. The image has a stable URL and carries the label in `alt`.
The latter parent exercises the producer's picture scope, which outlines
its children and suppresses the ordinary image preload. The eight cases
compare exact words, including the root key, the composed
`component,host` key, the independent sibling key, attribute values,
ordered children and dollar escaping. They also check the server
call count and input and compare the decoded root and immediate host
roles. The suspended child payload is checked on the wire and through
React DOM's observation of the child after reveal.

| Child outcome | Section rows | Picture rows |
| --- | --- | --- |
| Synchronous | `0` with inline children | `1,0` with root reference `$1` |
| `use`, async return, or `lazy` | `0,1` with child `$L1` | `1,0,2` with root reference `$1` and child `$L2` |

For all eight cases early demand starts before delivery and waits for
the root LF. A fresh client Suspense boundary mounts the decoded root
before EOF. The three suspended variants show the fallback before the
late row and across its incomplete prefix. Successful continuation
then commits the ordered hosts, their attributes and text. A second
run for each case sends the word bytewise, ends the stream, then first
demands and mounts. It checks the same final DOM. The fixed host
observations are the subtree's tags, attributes, text, child order and
HTML namespace. There are no retained history reads, updates or
hydration. A fallback is an intermediate observation.

### B2: Distinguish delivery of the root from completion of its lazy child

This is a prose-only distinction between observation roles. In LLP 0237 the root LF makes all observed
paths readable, so one decode step can be followed by the fixed host
commit. Here the ordinary outline resolves the child-list reference
used by the root. That list can already contain a lazy wrapper whose
chunk is still pending. In the picture witness the receiver can hold the
complete row 1 and deliver the root on row 0 while row 2 is still owed.
A renderer opening that child path can suspend even though the root
callback has successfully returned. EOF and final commit are separate
events in this composition too.

### B3: Preserve the owner and ordered child path through reveal

TLA tree/l4/flight-wire/FlightPictureLazy.tla#Owners
TLA tree/l4/flight-wire/FlightPictureLazy.tla#Reads
TLA tree/l4/flight-wire/FlightPictureLazy.tla#Observed

For the three fixed successful suspended picture outcomes, row 0 owns
the ordinary reference to row 1. Row 1 carries the source at index 0
and the lazy edge to row 2 at index 1. The producer publishes row 2
after gate release. FIFO receipt and the root LF gate demand delivery,
and full target receipt gates the completed read and host commit.

The early replay receives the outline before finishing the root row,
observes one fulfilled root callback, and mounts a fallback before
release. The fallback stays visible across an incomplete target row.
After the target LF, React DOM commits the ordered picture subtree
while the input is still open. A public `React.Children.forEach` read
of the same decoded children yields the unchanged source element and
the actual resolved image element with key `component,host` and the
fixed props. The late replay makes that read after EOF and before
mounting, so the renderer sees a child that the public read has already
opened. Both orders check the same ordered host path, attributes and
HTML namespace.

### B4: Service the producer, transport, read and render roles

TLA tree/l4/flight-wire/FlightPictureLazy.tla#Service

With weak fairness of producer progress (including release of the fixed
gate), FIFO transport, demand and read, and render progress, the finite
model reaches EOF, a completed child read and a completed host commit.
The fallback is a possible intermediate commit for a mount while the
child is still pending. The public runs witness both sides of EOF and
the early fallback cut. The fairness assumptions apply to the model.

### B5: Transfer the suspended task context and restore the owner

TLA tree/l4/flight-wire/FlightEvaluatedHostBridge.tla#Context

Cross the three successful suspended outcomes in B1 with the two
parent layouts and with either a direct keyed child or an unkeyed
Fragment around that same child. These are 12 fixed authors in the
pinned webpack Node production build. The Fragment makes the saved
implicit-slot bit true and yields a singleton array around the
eventual keyed host tuple. The direct child leaves the bit false.
In both cases the sibling is independently keyed. The capture owner,
slot index and target are `(0,0,1)` in the section and
`(1,1,2)` in the picture. The picture root refers to its list by
`$1` and the list carries `$L2`. The section carries `$L1` directly.

| Suspension | Saved model | Saved key path | Saved thenable state |
| --- | --- | --- | --- |
| Stable `use` | The original keyed element | Null | One entry, the authored Promise |
| Async return | The Flight lazy wrapper for the return wakeable | `component` | Empty |
| Public `lazy` type | The original keyed element | Null | Empty |

In the picture, `getChildFormatContext` sets bit 2 and
`outlineModelWithFormatContext` creates owner 1 with the new format
and a fresh null key path and false slot. The section uses owner 0
and format 0. In both layouts `renderModel` creates the target task
from the saved model, key path, implicit slot and format, registers
its ping on the suspended thenable and stores its thenable state.
The interrupted owner recovers its prior null key path and false
slot in the same format. The lazy marker encodes the new task ID.
`retryTaskWithRequest` re-enters the same task with the same model
and thenable state after release and emits at that ID. The
`use` and public lazy type paths evaluate the keyed component on
successful retry, whereas the async path opens the saved wrapper
after the original invocation returns. `renderClientElement`
prepends the key path to the terminal host key and wraps the tuple
when it consumes an implicit slot with an inner explicit key.
The picture image's saved format suppresses its ordinary preload.

### B6: Initialize and read the same target through both readiness paths

TLA tree/l4/flight-wire/FlightEvaluatedHostBridge.tla#Ready

FIFO row delivery plus demand initializes the root. For the picture,
`getOutlinedModel` initializes the child list during that lookup.
`parseModelString` binds the lazy wrapper to the chunk returned by
`getChunk` at its marker ID. This allows root delivery before target
receipt. React DOM's child reconciler opens this wrapper through its
existing initializer, `readChunk`. A pending read throws the chunk,
and React installs retry service on that same wakeable. With a
listener present, `resolveModelChunk` installs the complete model at
the target LF, initializes it, and wakes listeners. The renderer's
retry reads the initialized value. When receipt precedes demand,
the full row instead installs an uninitialized model entry with no
listener. Opening the wrapper then enters `readChunk` on that entry,
initializes it there and returns the initialized value. The targets
contain only the fixed host tuple or its singleton wrapper, with no
further unresolved dependency.

The source probes compare task, saved model and thenable-state
identity across registration and retry, and chunk identity across
marker binding, receipt, initialization and renderer read. They
observe pending reads at entry, listener presence at receipt,
successful initialization at exit and the value at the return
branch. The model projects repeated pending or fulfilled reads to
stutters after their first corresponding step. Successful
initialization and its return can be in the same concrete call.
For early demand, fallback and the partial target prefix are also
checked through the public DOM. For late demand, the root callback
and the sole mount follow EOF.

### B7: Factor the completed primary tree through the serviced child read

TLA tree/l4/flight-wire/FlightEvaluatedHostBridge.tla#Factor

For each fixed author, use the same Suspense wrapper, fixed props and
label, fresh DOM container, HTML namespace and no reacting effects or
updates. The root and sibling inputs are fixed by the early word. Once
the designated child read returns, its value supplies the leaf's host
type, text or alt, data attribute and image URL. The singleton slot
wrapper affects reconciliation but contributes no host node. Under
render service, the final primary subtree is the parent and sibling in
their fixed positions plus the host projection of this value in the
designated slot. `Factor` checks that each recorded commit has a
completed read and the fixed primary tuple for its layout. The
concrete replay checks how the child value supplies that tuple. Replays also check the full HTML attributes
and namespace, and the exact decoded element key and properties in the
probed runs. For each author both timings therefore reach the same
final host tree via the existing lazy-child read. R-088 limits this
claim to history-free fixed render inputs. The model makes no
assertion about arbitrary user render code.

### B8: Service the four roles

TLA tree/l4/flight-wire/FlightEvaluatedHostBridge.tla#Service

Assume eventual release of the fixed gate and service of the producer
ping and row publication, FIFO transport and normal end, root demand
and dependency-free target initialization, and service of the fresh
mount and any renderer retry through primary commit. The checked
weak fairness of the four action groups applies to monotone finite
progress in this envelope. Prefix states do not satisfy receipt.
The model separates receipt, initialization, renderer read and
commit, allowing the concrete callbacks to refine several steps in
one call. The finite projection permits interleavings beyond the
two replay drivers. The runtime witnesses use the same 12 authors
with early demand, fallback before release and primary commit before
EOF, and bytewise late demand with its first mount after EOF.
Model fairness is conditional on those service premises.

<a id="b9"></a>
### B9: Retry two targets twice in exchanged format scopes

TLA tree/l4/flight-wire/TraceHostTargets.tla#TaskFrames
TLA tree/l4/flight-wire/TraceHostTargets.tla#LazyTargets
TLA tree/l4/flight-wire/TraceHostTargets.tla#CommittedHosts

On the production Node and DOM pin bd1b10d8245d give main one
picture and one section. Exchange these positions. Under each put
a keyed function outer returning a keyed inner component, followed
by a fixed sibling. Only position zero uses an unkeyed Fragment
around outer. Each inner calls use on two independent gates in
order. Both targets are pending before release. Open the first gates
in either order and the second gates in reverse. Check the same
task object on both retries and its saved key, slot, format and
thenable count. The picture owner is outlined and has context 2.
The inline owner has context 0. Check both owner restorations.
Compare each physical write byte for byte with the expected rows.
Only position zero wraps its leaf in a singleton array, including
when the picture moves to position one. Require no extra rows or
preload outside the two owner and two target publications.

Compare stock bytes, component calls and final DOM with the
instrumented run. Deliver one physical write per turn. On prefix
mount the fallback remains through one target. Demand after EOF
instead sees both lazy edges already resolved as models. Check
the target IDs, early resolve order, the composed outer,inner,leaf
key, the positional label, image source, sibling and ordered host
types. Suppress no mismatch on a repeated read.

The existing B5–B8 probe now finds the saved handler variable in
initializeModelChunk and checks its matching restore instead of
assuming a particular compiler suffix. The earlier bridge still
covers 24 histories from twelve suspended authors. Other program
shapes, dependencies, unbounded nesting, updates, hydration and
other client observations remain open. Q66 and R-099 are unchanged.

## Sources

- OBSERVED B9, `Source packages/react-server/src/ReactFlightServer.js:4714@bd1b10d8245d`.
- OBSERVED B9, `Source packages/react-server/src/ReactFlightServer.js:7791@bd1b10d8245d`.
- OBSERVED B9, `Source packages/react-client/src/ReactFlightClient.js:511@bd1b10d8245d`.
- OBSERVED B9, `Source packages/react-client/src/ReactFlightClient.js:1337@bd1b10d8245d`.

- At the pinned React source, `ReactFlightServerConfigDOM.js`
  `getChildFormatContext` adds picture scope and `processImg` reads
  it. `ReactFlightServer.js` `renderElement` takes the format change
  through `outlineModelWithFormatContext`, which creates and retries
  a task for the children. `renderModel` captures the suspended
  node's key path, implicit slot, format context and thenable state
  for its new task. `processServerComponentReturnValue` also handles
  the async return through `createLazyWrapperAroundWakeable`.
- `ReactFlightClient.js` parses the ordinary outlined reference and
  the lazy marker through distinct paths in `parseModelString`.
  `createLazyChunkWrapper` supplies the initializer that reads the
  target chunk. `ReactChildFiber.js` resolves a lazy child during
  reconciliation.
- [Public production replay](../scripts/flight/host/evaluated-host-boundary.mjs)
  checks the stamped server, client and DOM path with ordinary FIFO
  delivery of the producer's words and normal end.

- Indexed anchors for the bridge are
  `Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:2782@f732f2ad70f3`.
  On the consumer the corresponding anchors are
  `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  and `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`.
  In the same pin, `ReactChildFiber.js` opens the lazy child and
  `ReactFiberCommitWork.js` attaches Suspense retry listeners.
- [Bridge probes](../scripts/flight/object-streams/fixtures/evaluated-host-probes.mjs) insert
  observation callbacks in in-memory copies of the stamped Flight
  production bundles. The public matched runs use the original bundles,
  and the DOM renderer is the original in both runs.

## Invariants

- INV-PICTURELAZY-OWNERS — TLA tree/l4/flight-wire/FlightPictureLazy.tla#Owners
- INV-PICTURELAZY-READS — TLA tree/l4/flight-wire/FlightPictureLazy.tla#Reads
- INV-PICTURELAZY-HOST — TLA tree/l4/flight-wire/FlightPictureLazy.tla#Observed

- INV-HOSTBRIDGE-SAVED — TLA tree/l4/flight-wire/FlightEvaluatedHostBridge.tla#Context
- INV-HOSTBRIDGE-READY — TLA tree/l4/flight-wire/FlightEvaluatedHostBridge.tla#Ready
- INV-HOSTBRIDGE-FACTOR — TLA tree/l4/flight-wire/FlightEvaluatedHostBridge.tla#Factor

## Model

The trace projects each captured wire row onto its owner, reference,
key and payload roles. Any proper nonempty prefix of the current row
uses the same abstract state. The replay checks complete bytes and
observes the target element and DOM independently. The model allows
abstract ordering of demand, receipt, read, mount and EOF, and the
six captured picture traces match steps of that model. The source of
the contextual relation is the producer's outlined children and the
consumer's ordinary-reference lookup followed by lazy chunk read.

The bridge model adds task capture, restoration and retry before target
publication, and initialization before the successful renderer read.
The captured traces carry the source samples, wire owner and slot, target payload and actual host
commit. Both models abstract arbitrary
proper byte prefixes of the next row to one state. The replay checks
individual incomplete prefixes at the selected early cut and uses
bytewise receipt for each late run.

## Rulings

**Proposed [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) disposition.** Record the synchronous LLP 0237 slice,
the B1–B4 suspended picture evidence and the B5–B8 bounded bridge.
The bridge covers 12 exact successful authors with one target and
one fresh mount each, with the two specified receipt and demand
regimes. B9 separately checks four two-target words, each with
early and late demand. The general row remains open. The missing correspondence
is a compositional rule for arbitrary nesting of evaluated elements
and lazy nodes, multiple outstanding targets and successive
suspensions, key paths and slot interactions beyond the direct and
single-Fragment cases, and format scopes beyond the section/picture
pair. There is also no correspondence here for client module reads,
arbitrary host types, props, namespaces or fixed renderer programs
with additional dependencies, updates or hydration. The model
checks one shared final-tree factorization for these two layouts,
with no general cutoff or optional Q61 lift under Q66. R-088 still
excludes history-retaining renderers from final-tree equality.

## Verification and completion

At bd1b10d8245d, `pnpm flight host-targets` checks four producer words and eight paired histories. Context, slot, retry length and ID controls violate `TaskFrames`. Wrong edge, resolution order and key violate `LazyTargets`. Changed child and reversed placement violate `CommittedHosts`. These are R-129 observations.

This section owns the evaluated-host boundary replay recipes for the
picture, public and bridge profiles. Each invocation keeps its own
arguments and evidence revision.

At evidence commit `ebbb815c`, use the lock-matched dependencies,
Everystate 0.4.7 and the stamped `.react` directory from LLP 0237.
Set `artifacts` and `everystate` to their absolute paths.

```sh
sync=l4/flight-wire/FlightEvaluatedHost
picture=l4/flight-wire/FlightPictureLazy
pnpm --config.verify-deps-before-run=false --offline check \
  --only "$sync.cfg" --only "$sync.alt.cfg" \
  --only "$picture.cfg" --only "$picture.alt.cfg" --jobs 4 --workers 1
pnpm exec node scripts/check-flight-evaluated-host-witnesses.mjs
NODE_ENV=production pnpm exec node scripts/check-flight-evaluated-host.mjs "$artifacts"
NODE_ENV=production pnpm exec node scripts/check-flight-evaluated-host-boundary.mjs "$artifacts" "$everystate"
```

The picture checker exercises separate safety and liveness configs.
Named controls detach the child target, deliver on the outline LF,
reverse the ordered hosts and remove each role's service fairness.
Captured trace controls detach the target, move the completed read to
root delivery and reverse the ordered hosts. Those controls edit only
the trace or model. All production inputs follow the successful path.

Everystate 0.4.7 passed both safety and liveness configs for each
model. All five synchronous controls and all seven picture model
controls failed their designated properties. The synchronous replay
passed 852 mounts and its six model reachability witnesses were
reached. The boundary replay passed 16 mounts. Six captured picture
traces conformed and all three edited trace controls were rejected.
The LLP reference and pairing checks passed.

Run the bridge checks at evidence commit `94582d7c` with the same
artifact and checker paths.

```sh
bridge=l4/flight-wire/FlightEvaluatedHostBridge
pnpm --config.verify-deps-before-run=false --offline check \
  --only "$bridge.cfg" --only "$bridge.alt.cfg" --jobs 4 --workers 1
NODE_ENV=production pnpm exec node scripts/check-flight-evaluated-host-boundary.mjs \
  "$artifacts" "$everystate" --public
NODE_ENV=production pnpm exec node scripts/check-flight-evaluated-host-boundary.mjs \
  "$artifacts" "$everystate" --bridge
```

The shared checker discovers the named controls from
`evaluated-host-bridge.mutants.mjs`. They perturb context capture,
restoration or retry, slot binding, initialization, host order, and
each service group in the model. Public replays use actual successful
producer words.

With Everystate 0.4.7, both bridge configs passed with 2,653
generated states and 1,321 distinct states per config. All 13
named controls violated their designated properties. The 24 unmodified
public mounts passed, and all 24 matched probed traces conformed.
LLP reference and property pairing checks passed.
