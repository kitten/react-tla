# Ordinary Flight scalar-warning replay

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node development client and server (Node webpack)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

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

The synthetic owner's outline has no stack, props value or ancestor
needing a reference. The warning's captured stack is a fresh array
of fresh frame tuples. With null deferred storage, the first wrapper
serialization starts with `500 + n` units for its actual n retained
frames. Charge one each for the wrapper and stack, one per frame, at
most two text charges per frame, and at most two text charges for
warning arguments. Thus `4 + 3n` suffices. The fixed method,
environment and format do not outline. The owner reference was built
separately and costs no unit here. An **external host premise** is
that the uniform retained-frame bound S is at most 248. This makes
`4 + 3n <= 500 + n` for every n in the profile. It is neither a
shipped stack bound nor a necessary cutoff. Actual charges can be
lower, for example when frame strings do not outline.

Require successful serialization throughout the closure: the owner's
outline, the first wrapper attempt, the recursive stack outline, and
all nested replacer visits and text definitions complete normally
without exception substitution. Both serializers can catch within a
replacer, and an outlined model can substitute a string for the whole
model. A leading array in the outer JSON does not certify any of
those nested results. Under the success and budget premises the frame
tuples remain tuples with scalar fields, and neither a frame nor a
warning argument is deferred. Oversize string substitution by the
normal size guard is still scalar. LLP 0113 retains fallback
reservations for accounting, but fallback is not a replay shape proof.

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
The text, owner/stack and wrapper cases explain why the proposed W
transfer would need neither an unresolved slot nor a waiter. It
does not need EOF, ordinary model publication or even the ordinary
root's receipt. In particular this source explanation does not depend on waking a
text waiter when a later row installs the text.

The response starts with no blocked-console tail. W dispatch creates
a separate unindexed console model, and on successful initialization
replays it inline. The proposed correspondence leaves the tail null and compares one
replay call per W in FIFO occurrence order, excluding the blocked
entry chain under the stated premises.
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
that enables it. The proposed drain uses finite diagnostic work alongside the
existing producer, transport and ordinary demand service.
No latency, fairness, output flushing or service under host blocking
is implied. The producer accounting and ordinary framing witnesses
are unchanged by the reader option.

### B4: Separate replay dispatch from ordinary publication in explicit configuration

TLA tree/l4/flight-wire/FlightWarningReplay.tla#OrdinaryValue
TLA tree/l4/flight-wire/FlightWarningReplay.tla#InlineReplay

The same ordinary row and publication rules apply to replay enabled,
muted, and both negative controls. Each ordinary row and the subsequent
value publication must remain available through the driver. The same
driver must offer the next diagnostic step at every unfinished prefix,
including when replay is muted. Each row advances its cursor by exactly
one, and a publication must set the value flag. Missing frame text breaks a
transitive stack prerequisite. Dispatching W before its argument text
breaks a direct prerequisite even though the definition is still in
the input. Both controls must fail inline replay while preserving the
ordinary safety and enabledness invariant. Neither is a React input
test or a claim about recovery from blocked replay.

<a id="b5"></a>
### B5: Replay the same warning bytes with the switch off and on

TLA tree/l4/flight-wire/TraceDevelopmentSource.tla#ReplayCalls

Use each [B5 word](0113-flight-ordinary-development.explainer.md#b5)
with both replay settings. Record the producer console arguments
and compare the wire error method, stack, owner, environment and
arguments. On replay require the formatted prefix to end with the
format string, the Server badge and both trailing arguments in
order. Count calls after the warning row and again after EOF and
demand. Replay on makes one call for the warning regardless of
root demand. Replay off and the silent author make none.

## Boundary contract

This is a static source profile at the pin, not a default development
build, a schedule restriction, an observed runtime result or a
deployment claim. Stack reconstruction and the inert host call are
assumed to complete normally with ordinary metadata and intrinsics.
Do not substitute arbitrary host hooks for that premise. [LLP 0116](0116-flight-ordinary-replay-profiling.explainer.md)
covers the inline timing composition under additional premises.
Over-budget stack shape, general blocked replay, external logging
service, ledgers, split routing and broader lifecycle behavior stay open.

## Sources

- OBSERVED B5, `Source packages/react-client/src/ReactFlightClient.js:5328@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:6755@f732f2ad70f3`
  `Source packages/react-server/src/ReactFlightServer.js:7130@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7161@f732f2ad70f3`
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

- INV-WARNING-VALUE TLA tree/l4/flight-wire/FlightWarningReplay.tla#OrdinaryValue
- INV-WARNING-INLINE TLA tree/l4/flight-wire/FlightWarningReplay.tla#InlineReplay

## Model

The explicit configuration slice consumes abstract complete dispatches from a diagnostic
sequence. Receipt of owner and stack models stands for retention with
synchronous initialization if their transitive prerequisites are
present. Two ordinary steps and publication interleave independently.
The main config compares enabled and muted replay for one warning. Alt uses three
occurrences to exercise ordered replay and persistence across warnings.
Zero has no diagnostic dispatch but still exercises ordinary progress
with either setting. A blocked tail marks departure from the inline
profile. The abstraction does not model recovery, framing, parser
mechanics, host behavior or the performance timer.

## Rulings

A bounded pass does not establish all arrival orders. The
[failure summary](0486-ruling-catalogue.explainer.md#verification-on-the-pin) records the counted failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight development-source` checks both switches. Missing and duplicated calls violate `ReplayCalls`. These are R-129 observations.

Check ordinary abstract resource accounting,
the development resource and sideband models, and the replay controls on an isolated
committed archive. No React or transport harness is run. Prior LLP
0114 evidence manifest SHA-256 is
`7b6a52cea8ad866653ccea0a806d032cb197d45789d6cac5f504671ffccdb504`.

To check the ordinary profiles and registered controls in the current
tree, run `react-tla check --only FlightWarningReplay --only FlightWarningReplay.alt`.
Run the zero profile explicitly with Everystate 0.4.7:

```sh
pnpm exec everystate -workers 1 \
  -config tree/l4/flight-wire/manual-configs/FlightWarningReplay.zero.cfg \
  tree/l4/flight-wire/FlightWarningReplay.tla
```

The regular check includes the mutant in
`tree/l4/flight-wire/warning-replay.mutants.mjs`. It makes the missing text
control unconditional in alt and violates `InlineReplay`.
