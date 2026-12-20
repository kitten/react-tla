# Ordinary Flight with inline development warnings

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node main transport and client (Node webpack)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

At archived React pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`, derive the
diagnostic inputs to LLP 0109 for the ordinary addressable DAG of LLP
0107 in a fixed Node development profile. The result is a uniform
resource and ordinary-value certificate under the host premises below,
not a count of warning rows in observed words. Profiling off is a
source condition, not the pin’s normal Rollup development default.
[LLP 0114](0114-flight-ordinary-profiling.explainer.md) separates the
build flags from the source profiles and derives the inline timing case.

## Behaviour

### B1: Charge diagnostic work to ordinary warning visits

Prose-only. Use the public Node renderer, with default constant
environment and stack filter, no debug channel, tee, temporary references
or external request-context work. Disable profiling and ledgers. Use
ordinary Node/V8 intrinsics and console behavior without user callbacks,
console reentry, or another renderer's forwarded metadata. Fix a finite
upper bound S on the host's captured frames per warning, for example
from the fixed finite V8 capture limit. Filtering only removes frames
and clones the retained tuples. This is an environmental input, not
a bound on schedules, authored depth, or delivery partitions.

The ordinary path supplies the following seed inventory.

- Root and Promise tasks start without a component owner, component stack
  or debug task. Promise forwarding needs inherited `_debugInfo` or
  profiling. Neither is present. A fixed environment does not emit the
  retry environment-change entry.
- An ordinary array's development fragment scan only alters element
  validation state for element children. Its copying, forwarding and
  outlining branch needs `_debugInfo`. Dense plain authored arrays have
  neither. This does not prevent a *record inside an array* from warning.
- Conversion and prototype-key warnings need the excluded conversion
  methods or key. Component, lazy, collection, stream, import, hint and
  error paths are not entered by a successful ordinary walk. The
  remaining development checks are record name, simplicity and own
  symbols. For ordinary same-realm records with only enumerable string
  data and default intrinsics these checks pass. Retain their warning
  branches in the accounting so the source explanation does not have to infer
  silence from a successful render. The arguments are fixed format
  strings and at most two scalar strings (name or symbol description
  and the rendered context description, with undefined allowed).
  The context formatter reads data but passes a string, not the
  parent, child, a Promise, or a binary view, to the console serializer.

Let R count authored record identities. A record can reach the checks
at most twice, once in the preliminary destructive walk at a task root
and once at its materialization in the ordinary row walk. Nested first
visits go directly through the row walk. A later visit to a registered
identity, including a result root already owned by a different walk,
takes the existing-reference return before the checks. The check chain
calls at most one warning per visit. Thus at most 2R console entries
are captured. The count is independent of the task that wins first
materialization. It is not a count of distinct warning messages.

### B2: Account transitively for every warning reservation

Prose-only. When the console wrapper captures a warning, its synthetic
owner is fresh, with null owner and stacks, no props, an empty name,
a null key and the default environment. The owner outline consumes at
most one ID. Its serialized record contains only scalar fields. The
owner in the console payload reuses the debug reference. The remaining
payload is a fresh wrapper array containing the method, captured
stack, environment and scalar arguments. Each retained frame is a fresh
fixed tuple with two string slots and numeric or Boolean fields.

For one serialization attempt, the wrapper is the no-outline root.
The fresh stack array can reserve one outline ID. The outline installs
a debug root address before visiting its members. Its frame arrays
then have addressable numeric parent paths, so they need no additional
object outline. Deferring an over-budget object cannot spawn work.
In this configuration there is no deferred store, so the deferred
marker has no ID and reserves nothing. At most 2S+2 strings per
attempt can take the debug text-outline branch. The other strings are
short constants. The second, fallback serialization does not call
the owner-outlining entry again. It keeps the same stack and owner and
replaces the arguments with a short fixed message. Allow the same
upper bound for it without depending on reuse. Count at allocation,
including work performed before a serializer fallback, rather than
subtracting a charge when a reference disappears from the payload.

The closure is therefore one owner outline plus at most two attempts
of one stack outline and 2S+2 text outlines. There are no authored
objects, thenables, functions, symbols as values, native windows or
constructor markers in that input closure. The two main-only exits
matter for invisible allocations: there is no retained-object ID
from the deferred serializer, and the split-destination debug-entry
outline does not run. The W row uses the implicit zero header and
does not advance the counter. Pending debug *chunks*, including the
two parts of a text frame, are not ID advances. A uniform bound is

`D = 2R × (4S + 7)`.

### B3: Keep the endpoint length and successor proof separate

Prose-only. All the diagnostics in the closure drain to main. The owner
and stack model rows and W entries are newline-framed. Only debug
text outlines have length fields. They encode 1024 through 1,000,000
UTF-16 code units, inclusive. With Node UTF-8 byte counting, the
length is positive and at most 3,000,000 bytes, including replacement
of isolated surrogates. Surrogate pairs consume four bytes for two
units. No other endpoint receives an emitted word and there is no
ancillary empty length frame. General debug binary serialization is
not evidence of a reachable empty debug frame here.

The ordinary empty binary definition still has the later regular
model of its first reference on main. Adding diagnostics cannot
remove that successor. The next header after an empty comma is useful
only as actual later input on that endpoint, not as a consequence of
an empty callback or EOF. Apply LLP 0109 with T = G = 0 and a main
length bound of max(H, 3,000,000), or H alone when no warnings are
reachable. The ID bound is A + D. The LLP 0100 range check on both
bounds is sufficient, not necessary. No premise bounds a newline
payload's size by its length-field limit.

### B4: Preserve ordinary first materialization and publication

Prose-only. The warning formatter can read the ordinary graph but
hands only scalar descriptions to the debug serializer. Debug objects
and stack paths use a separate dedupe map. The owner outliner also
inserts a main dedupe entry, but its key is the fresh synthetic owner,
not any authored identity. None of these operations changes an
authored address or instruments an authored Promise. No ordinary
reference names these reserved IDs. Debug priority on main inserts
diagnostic occurrences but preserves relative regular definition and
model order. Thus it does not introduce an earlier ordinary reader of a
native definition or change which ordinary walk first materializes an
identity.

Use the matching development Node client with default console replay
off. A W row returns without initializing its payload. Standalone
diagnostic models have fresh IDs and are retained without a reader.
Diagnostic text definitions install at fresh IDs. There is no D entry
targeting an ordinary task and no diagnostic writer or reader of an
ordinary result. The installation, foreign-path induction, local
patches and publication of LLP 0107 are the cases the proposed
ordinary projection must preserve. Transfer to the LLP 0112
observation remains open beyond its checked profiles. This does not prove equivalence
of logs, stacks, counters or timing. With replay enabled, reading
diagnostic rows and calling the console needs its own noninterference
and service argument.

<a id="b5"></a>
### B5: Reach a warning without losing the ordinary alias

TLA tree/l4/flight-wire/TraceDevelopmentSource.tla#OrdinaryWarning

On [LLP 0109 B4](0109-flight-development-resources.explainer.md#b4)
add a non-enumerable symbol named hidden to reach the warning
outside the plain string-key premise. Filter all stack frames.
The warning row names a synthetic owner and stack. Those two IDs
shift the Promise ID from 1 to 3 or, inside the capture, 4 to 6.
Require the echo path to point to shared on row 0 or 3 respectively,
including in the silent runs. Compare decoded identity and value
and require one child result on its row or at post-EOF demand.
This is the current timer-enabled build.

## Boundary contract

Use LLP 0107's authored admission and stable storage, and its
successful task, sink, FIFO, allocation and demand premises. This
certificate fixes the producer, host and default reader described
above before comparing schedules. If a uniform stack capture bound
or ordinary host behavior has not been established, B1–B3 specify
the required source-level event certificate and missing host inputs.
They do not condition on successful framing. The task and warning
proofs do not redefine which schedules all-order coverage quantifies over.

## Sources

- OBSERVED B5, `Source packages/react-server/src/ReactFlightServer.js:5275@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:2656@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5200@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7394@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`
  identify the ordinary diagnostic seeds and guards.
- `Source packages/react-server/src/ReactFlightServer.js:441@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:2224@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6270@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7246@f732f2ad70f3`
  supply capture, synthetic owner, owner outlining and fallback.
- `Source packages/react-server/src/ReactFlightServer.js:4043@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4339@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6682@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7026@f732f2ad70f3`
  give omission, text allocation, debug addresses and text limits.
- `Source packages/react-server/src/ReactFlightStackConfigV8.js:58@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:308@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:306@f732f2ad70f3`
  give frame shape, filtering and byte length.
- `Source packages/react-server/src/ReactFlightServer.js:8107@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:5327@f732f2ad70f3`
  and `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:118@f732f2ad70f3`
  give main draining, model retention and default console handling.

## Invariants

No new checked property. LLP 0109 already pairs the additive
accounting and endpoint obligations. This explainer derives concrete
inputs to those obligations.

## Model

B5 checks the current warning trace. For B1–B4 charge producer events to disjoint ordinary and
diagnostic owners at reservation, then contract the initialized
ordinary graph to the authored destinations of LLP 0107.

## Rulings

The existing all-order coverage requirement still applies. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the counted
failures. This profile does not cover other roots of diagnostic work,
replay-enabled service, profiling, ledgers or split routing. The inline timing
extension in LLP 0114 does not cover general async-sequence forwarding.

## Verification and completion

At bd1b10d8245d, `pnpm flight development-source` checks early and late demand. Splitting the alias, changing an ID and moving a delivery early violate `OrdinaryWarning`. These are R-129 observations.

Use a committed snapshot for reference, pairing and ordinary abstract
resource checks. These checks do not run the producer or decoder and
do not establish the host premises. The prior ordinary end-to-end
manifest digest is
`8c41e6b7bc80eef05ee4d42455d82e8f7d68cb2918e8c0033250773d3086842d`.
The prior development additive-accounting manifest digest is
`7110cd850104b760f59d20224d182e339936b9afba970580f3705f50df904cb8`.
