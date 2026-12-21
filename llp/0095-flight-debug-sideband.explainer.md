# Flight debug sideband lifecycle

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node client and server (Node webpack)

## Intent and status

This independent supplement on the debug sideband accompanies [LLP 0093](0093-flight-wire.explainer.md) and
[LLP 0094](0094-flight-ordered-terminal.explainer.md) for the webpack Node transport at pin
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. It covers normal, complete endpoints, a fixed successful
finite data dependency graph, and the eligible development debug references
described below. The observed value is the authored application projection,
excluding debug fields and diagnostic effects. The release checks are public
observations of React 19.3.1, not a claim that its internal feature set matches
the pin.

Source correspondence is proposed. Checked credit is limited to the cited
model configurations and rulings. Broader claims remain open.

## Behaviour

### B1: Count the configured clean ends, not publications

TLA tree/l4/flight-wire/FlightDebugSideband.tla#EndpointClose

In development the producer can place debug output inline or on a separate
writable. The consumer may attach the separate readable or omit it. With the
readable attached, the decoder calls `close(response)` on the second clean end of the main
and debug endpoints, in either order. The call only closes a still-retained
response. The pin can return without a state transition after GC. Without it only main
end is counted. Production neither writes nor listens to the debug endpoint
in the checked profile, even if the option is supplied. End of an endpoint
is not itself a value or diagnostic publication. The explorer must
allow each eligible end separately, then allow close as soon as all
required endpoints have ended.

### B2: Wait for eligible dependencies, not for the second end

TLA tree/l4/flight-wire/FlightDebugSideband.tla#Publication
TLA tree/l4/flight-wire/FlightDebugSideband.tla#Independent

A value publishes after its required model inputs and required development
initialization dependencies are ready. A present debug sideband can delay
that publication. With no debug readable, the eligible missing owner or
stack reference can be replaced by null, not an arbitrary unresolved data
reference. The value and the console replay effect can read common prerequisites but
each also has its own prerequisites in the abstract graph. Either can
publish while the other's exclusive prerequisite is still pending. Turning
off replay suppresses the diagnostic effect and does not drop the value's
debug wait.
Neither publication requires transport end. The driver must admit each
pending main row, each remaining debug row and each dependency resolution
whose parents are ready, alongside any eligible publication. Every
operation must advance its own field, and the main row counter cannot
skip an intermediate position. Dropping an eligible diagnostic
dependency preserves the application projection in this scope, not the
metadata, timing, or console history.

### B3: Complete delivery and service drain the finite work

TLA tree/l4/flight-wire/FlightDebugSideband.tla#CanDrain

At the configured profiles, `CanDrain` checks completion of retained required dependencies, the selected publications and close. The proposed source drain uses complete delivery and service of enabled work. This is not a fairness or promptness claim about Node, and does
not cover missing required input at close.

<a id="b4"></a>
### B4: Check separate pending counts on split endpoints

TLA tree/l4/flight-wire/TraceSplitSource.tla#EndpointDebt

Use development Node at bd1b10d8245d. Pipe a greeting immediately
with a separate write-only debug destination. Log a signal and a
native Promise. At each flush entry record both pending counts
and both attachment bits. The debug attachment sees one unit on
each side. Main attachment sees only the main unit left. The
greeting contributes five debug units at its flush and main has
two or four units depending on padding. Record end calls before
Node finalization. Main may end with a debug unit left. Debug
ends only when both accounts are clear. Ignore empty flushes after
both ends. No independent reader progress follows from producer end.

## Sources

- OBSERVED B4, `Source packages/react-server/src/ReactFlightServer.js:8051@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-server/src/ReactFlightServer.js:8429@bd1b10d8245d`.

- `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:170@f732f2ad70f3`
  selects development endpoints. The debug queue drains on the separate
  destination or ahead of model output inline
  (`Source packages/react-server/src/ReactFlightServer.js:8006@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8105@f732f2ad70f3`).
  The producer can end main while debug work remains
  (`Source packages/react-server/src/ReactFlightServer.js:8231@f732f2ad70f3`).
- `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
  creates per-readable parser state over one response. Main end in the paired
  pin path also resolves ledger totals. Errors use another callback. The
  counter argument uses Node's one clean end per endpoint and excludes errors.
- `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`
  drops a still-pending ordinary chunk reference only in the specified tuple
  slots (owner or stack) when no debug reader is available. Otherwise the
  wait records a destination, mapper and path against the handler.
  `Source packages/react-client/src/ReactFlightClient.js:5200@f732f2ad70f3`
  has a separate omission case for a blocked debug model that directly
  outlines a still-pending target. These narrow cases are not a general
  operation to erase debug rows or waiters.
- `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  fills the waiting destination.
  `Source packages/react-client/src/ReactFlightClient.js:5327@f732f2ad70f3`
  gates console replay separately and invokes the replay effect after console
  model initialization. It does not use application publication as a gate.

## Invariants

- INV-ENDS TLA tree/l4/flight-wire/FlightDebugSideband.tla#EndpointClose
- INV-SIDEBAND TLA tree/l4/flight-wire/FlightDebugSideband.tla#Publication
- INV-DRAIN TLA tree/l4/flight-wire/FlightDebugSideband.tla#CanDrain

## Model

### Correspondence and induction

Fix complete valid rows with successful local revival and acyclic demanded
dependencies. Assume that if a debug dependency is omitted, it meets one
of the cited source guards, and no authored value selection reads the
dropped metadata. Keep a per-endpoint byte/parser prefix and one shared
table of retained rows. A partial input step is private here. Complete
dispatch retains input or wakes its waiting destination. Do not equate
dispatch, private model initialization, and publishing the value.

Induct on the observed steps. Initially there are no ends and nothing has
published. Each clean end changes one endpoint bit, and the configured
counter calls close at exactly the threshold. The model splits the threshold end and call into two steps. It checks that
the call stays enabled after the threshold and cannot occur twice. In the
source they are synchronous within the callback, not a scheduling choice.
The model tracks `closeCalled`, not `response._closed`. The latter is a
conditional source conclusion for the retained nonpartial response after
`close` and `reportGlobalError` pass their GC guards. Neither a public close
notification nor GC behavior is measured by the harness
(`Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`).
For the successful case require all demanded wire IDs to have arrived
before response close, with no pending required ID for close to reject
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
This argument does not lift missing-row or partial-stream semantics into
the success model.

The proposed source extension uses dependency rank to compare initialized observations. Each local
initialization consumes the same fixed predecessor values once ready.
Under the omission guard a private debug destination uses the absent
case instead, without changing an authored slot. Completing a model makes
the fixed application projection available independent of a console
callback. Conversely a ready console entry invokes its own effect, if
enabled, without needing application commitment. The projection and the
diagnostic can share prerequisites without sharing a publication event.
Nothing here requires value publication to wait for a console effect, or
vice versa.

### Abstract graph and read/write scope

The finite model has two main-value milestones plus three disjoint sets
of debug nodes. At each rank the shared node feeds the value-only and
notice-only nodes. Each branch also depends on its own previous rank.
The value graph is the shared and value-only branches plus the main
milestones. The diagnostic graph is the shared and notice-only branches
and has no edge from main or from the value publication. The model treats
a diagnostic entry's input and its exclusive prerequisites as abstract
milestones, not separate row tags. Resolution reads retained input and
initialized parents and adds one initialized node. Publications read
readiness and their own publication flag, and write only their own flag.
They do not read each other's flag, mutate prerequisites or require EOF.
When both are enabled their two orders leave the same abstract state.
The model's diagnostic effect is a flag, not arbitrary user code. The
source argument excludes diagnostic callbacks that reenter or affect the
application, and local initializations that mutate a prerequisite observed
by the other graph. Private handler writes may complete one consumer's
destination without establishing this independence for all Flight values.

For an omitted reader, the model takes the eligible fallback and has no
debug graph. For paired replay-disabled it receives the same rows, still
requires the value graph and does not demand the notice-only branch.
An end requires receipt on the corresponding endpoint, not all local
initialization. The model does not enforce concrete row order within one
endpoint and does not model partial parser steps or the source's eager
dispatch microsteps.

For the proposed drain argument, take a demanded minimal unresolved node after complete receipt. Its ready parents supply the premises of the local resolution step. A lexicographic rank
is unnecessary here: the sum of outstanding receipts, demanded resolutions,
selected publications, configured ends and the one close call decreases
on every model step. Drain does not claim a bound on stuttering. The
source-side topological argument is conditional on successful acyclic
local revival and service, not an extraction of a graph from compiled code.

### Runtime correspondence and remaining obligations

The pin's handler write and console initialization paths justify separate
destinations and the absence of an application-publication gate for replay.
They do not establish a producer placement theorem for those destinations.
The greeting fixture demonstrates a delayed value wait, an effect with
main withheld, and an unchanged value wait after muting replay. It does
not identify the runtime row IDs or prove shared versus exclusive graph
membership. In particular, the public fixture does not isolate a blocked
diagnostic prerequisite while the value publishes. That order is a model
witness only. The missing source/runtime step is a mapping from ordinary
authored inputs to both prerequisite sets, with legal endpoint prefixes
that deliver all value prerequisites but not the diagnostic-only ones.
Do not infer that mapping from the released bundle or from its matching
public observations.

This supplement does not close INV-WIRE. Remaining obligations include:

- A producer/decoder correspondence for concrete debug graph placement,
  including inline ordering, multiple console entries, more general graphs,
  eligible fallback beyond this greeting, and bidirectional debug requests.
- Parser and lifecycle composition across incomplete input, transport
  errors, abort, partial streams, weak references, retained-response
  lifetime and ledger settlement. LLP 0094's ordered terminal slice is
  unchanged and is not rerun here.
- The broader LLP 0093 inventory, including general constructor projection
  and identity, selection and placement through suspension, cyclic waits,
  and the order-independent decoder normal form over the full grammar.
- Other transports and implementation parity across releases. Final-tree
  correspondence is conditional under decoded convergence.

## Rulings

No changes to Earlier assumptions, R-089, the decoded convergence render domain or transport acceptance. Explicit configuration bounds and profiles are in the configs.
The primary uses depth one, the alternate depth three and a different
profile set, and the zero config has no diagnostic work budget. All three
exhaust the state space without an explorer cutoff.

## Verification and completion

At bd1b10d8245d, `pnpm flight split-source` checks ten captures. Wrong attachment and lost debug work violate `EndpointDebt`. These are R-129 observations.

Run the current abstract profiles and controls with Everystate 0.4.7:

```sh
pnpm flight debug-sideband -- "$report_dir"
```

The recorded build uses `186abb7d`, `f732f2ad70f3`. The harness’s `pin` argument resolves the adjacent
build, so verify its provenance before running it. The `release`
argument uses the archive’s locked React 19.3.1 packages.

```sh
NODE_ENV=development pnpm exec node harness/flight/flight-debug-sideband.mjs pin
NODE_ENV=production pnpm exec node harness/flight/flight-debug-sideband.mjs pin
NODE_ENV=development pnpm exec node harness/flight/flight-debug-sideband.mjs release
NODE_ENV=production pnpm exec node harness/flight/flight-debug-sideband.mjs release
```

The recorded build uses `16536c73`. The profile and control counts apply to that revision.

`Flight case: debug-sideband`.

Main checks all five profiles at depth 1. Alternate increases depth
to 3 and skips inline. Zero retains all five profiles at depth 0,
where replay is inactive and the dependency graphs are empty.
Depth counts each of the shared, value-only and notice-only chains,
so the largest wired input has nine dependency nodes plus two main
milestones. The publication witnesses use the depth-1 profile.

The current standalone model rejects early close, either skipped prerequisite,
coupling the publications in either direction, requiring unwired input,
listening in production, and replaying when muted. Separate witness
runs reach both publication orders before either end with the other graph
still unready, and reach paired-muted completion without a diagnostic.
The checker runs from exact copies of the positive configs and saves the
generated configs and logs next to them.
The model checker runs main and alt and the mutant in
`tree/l4/flight-wire/debug-sideband.mutants.mjs`. It makes the value
coupling control unconditional in alt and violates `Independent`.

The harness replays unmodified bytes captured from ordinary authored
greeting output via the public webpack Node APIs and uses the public
Children API for the element projection. Both development builds publish
the diagnostic while main is withheld in the debug-first case. With main
first, the greeting is blocked through main end and publishes on debug
data before debug end. With no reader the same split capture delivers the
greeting without replay. Inline output and disabled replay are independent
controls. Production has neither debug bytes nor a debug data listener
and delivers the greeting on main data. Each report includes SHA-256s
of the resolved, loaded React and Flight JavaScript modules in the capture
and replay processes. The evidence requires a single SHA-256 manifest
covering the reports, exit statuses, copied configs and models, checker
digest and logs. These are public observations of the resolved pin build
and React 19.3.1 release,
not implementation parity or a public observation of the close transition.
