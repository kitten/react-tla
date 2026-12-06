# Ordinary Flight scalar-warning replay

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node development client and server (Q18)

## Intent and status

Extend [LLP 0113](0113-flight-ordinary-development.explainer.md) by
switching only the matching Node client's `replayConsoleLogs` from false
to true. Keep profiling, ledgers and split routing off. Compare authored
values and their readiness at corresponding ordinary steps, not raw
callback times. This instantiates the diagnostic independence of
[LLP 0095](0095-flight-debug-sideband.explainer.md) for a concrete,
main-only prerequisite closure. It does not lift that explainer's
fixed-graph runtime observations to this profile.

## Behaviour

### B1: Preserve the replay input shape

Prose-only. Keep LLP 0113's warning inventory, fixed default environment
and stable host. In the strict same-realm plain-data case its record
checks may all pass. The argument covers the scalar warning branches
already charged there when reached, not a new admission of authored
values or a claim that a fixture emits these warnings.

For successful serialization the synthetic owner's outline has no
stack, props value or ancestor needing a reference. The warning's
captured stack is a fresh array of fresh frame tuples. For S bounding
retained frames, the first console serialization starts with at least
`500 + n` units for its actual n frames. Charge one each for the wrapper
and stack, one per frame, at most two text charges per frame, and at
most two text charges for warning arguments. Thus `2 + 3n + 2`
suffices. Fix `S <= 248` as a sufficient source-profile cut, not a
necessary one. The fixed method, environment and format do not
outline. The owner reference was built separately and costs no unit
here. Under ordinary intrinsics and successful serialization of these
fixed-shape inputs, the first attempt yields the array and no frame or
argument takes the deferred-marker branch. Oversize string
substitution is still scalar. The fallback is retained in LLP 0113's
reservation bound but not used as a proof of a replayable stack.

A finite capture bound by itself is not enough. An exhausted counter
can omit a frame tuple, not just a text value. A bare omission marker
requires no input, but it does not deliver a frame supporting the
client's `frame.join` and tuple reads. No drain proof for that case
follows from the allocation bound.

### B2: Resolve every warning reference before replay can wait

Prose-only. The producer queues the owner before serializing the
wrapper. The recursive serialization of the stack queues any text
definitions before queuing the stack model. Argument text definitions
are also queued before the W entry. Fresh filtered tuples are visited
once, so assigning their interior debug addresses does not add
back-references. The retained references run only from W to that
owner, stack or text and from the stack to its own text. All roots use
fresh diagnostic IDs. The W header is not a reference to root ID zero.

All these definitions and W entries use the same debug FIFO on main.
The text header and body drain as a pair, and a resumed drain keeps
the unsent debug suffix in order. FIFO delivery and complete dispatch,
even across fragmented input, preserve definition-before-use on
these edges. Receiving a text definition installs a value, whereas
receiving an owner or stack model retains a model ready to initialize.
The outlined-model reader initializes such a model synchronously.
Induction over the text, owner/stack and wrapper ranks shows that W
initialization uses no unresolved slot and attaches no waiter. It
does not need EOF, ordinary model publication or even the ordinary
root's receipt. In particular this proof does not depend on waking a
text waiter when a later row installs the text.

The response starts with no blocked-console tail. W dispatch creates
a separate unindexed console model, and on successful initialization
replays it inline. Induction over W dispatches leaves the tail null
and yields one replay call per W in their FIFO occurrence order. The
general tail chain for blocked entries is therefore unreachable here.
Repeated equal messages are separate occurrences. This conclusion is
about successfully serviced calls, not durable console output.

### B3: Keep observation, readiness and service separate

Prose-only. Replay's extra revival writes are to diagnostic chunks
and their private model state. The common chunk table is indexed by
disjoint reservations. The client saves and restores the current
model and handler around initialization. No authored slot names a
warning chunk or is named by one, and the warning entries are not
debug attachments to authored slots. Erasing diagnostic steps and
state therefore leaves the same ordinary installation, patching and
publication at matching ordinary prefixes. LLPs 0107 and 0112 apply
with their existing demand and renderer-read premises. Replay may
delay the parser's next ordinary step in elapsed time. It does not
add a value-readiness edge.

For replay itself use ordinary benign Node frame metadata and a
nonthrowing synchronous console target without `createTask`. Leave
`findSourceMapURL` unset and perform delivery outside producer capture
and other renderer contexts. The stack wrapper uses diagnostic cache
state and temporarily installs stack/owner context. It passes only
the scalar arguments with the environment badge to the console, and
restores stack context and clears the owner on return. Require no
reentry, mutation of application state, or scheduling of work that
feeds the producer, decoder or renderer. An inert target can record
the call in a disjoint observation or discard it. A real host logger,
source-map callback or console task can introduce external work even
though no value reference crosses the boundary.

With LLP 0113's successful framing, allocation, complete delivery
and service assumptions, there are at most 2R inline calls and
bounded stack traversal per call. Each returns in the dispatch
that enables it. Finite diagnostic work therefore drains alongside
ordinary work with no additional asynchronous obligation, provided
the existing producer, transport and ordinary demand work is serviced.
No latency, fairness, output flushing or service under host blocking
is implied. The producer accounting and ordinary framing witnesses
are unchanged by the reader option.

## Boundary contract

This is a static source profile at the pin, not a default development
build, a schedule restriction, an observed runtime result or a
deployment claim. Stack reconstruction and the inert host call are
assumed to complete normally with ordinary metadata and intrinsics.
Do not substitute arbitrary host hooks for that premise. The
replay-enabled composition with LLP 0114 remains separate, as do
over-budget stack shape, general blocked replay, external logging
service, ledgers, split routing and broader lifecycle behavior.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:6755@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7246@f732f2ad70f3`
  give the shared counter and the console entry.
- `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5590@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7224@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8107@f732f2ad70f3`
  give queue placement and FIFO drain.
- `Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:5327@f732f2ad70f3`
  give text installation, synchronous revival and console dispatch.
- `Source packages/react-client/src/ReactFlightClient.js:3507@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4923@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:5263@f732f2ad70f3`
  and `Source packages/react-client/src/ReactClientConsoleConfigServer.js:27@f732f2ad70f3`
  give the initial tail, stack wrapper and console binding.
- `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:118@f732f2ad70f3`
  gives the independent Node replay option.

## Invariants

No new checked property. The placement proof above establishes the
diagnostic-only prerequisite graph and rules out a waiting replay
tail in this slice.

## Model

No new model. Use LLP 0109 for resource accounting and LLP 0095 for
the distinction between diagnostic and ordinary publication. Neither
abstract model proves the concrete FIFO placement or host behavior.

## Rulings

Q1–Q62 and R-088 are unchanged. Q63 remains next, with no qualified pass.

## Verification and completion

Check references, pairing, ordinary abstract resource accounting and
the existing development resource and sideband models on an isolated
committed archive. No React or transport harness is run. Prior LLP
0114 evidence manifest SHA-256 is
`7b6a52cea8ad866653ccea0a806d032cb197d45789d6cac5f504671ffccdb504`.
