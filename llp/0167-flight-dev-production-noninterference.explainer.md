# Ordinary Flight results under development and production

**Type:** Explainer
**Status:** Draft
**Systems:** Pinned Flight webpack Node main transport and client (Node webpack, explicit configuration)

## Intent and status

This draft records finite regression evidence (F) for an abstract
DEV/production comparison. It models fixed registrations and explicitly
matched ordinary steps. It does not establish React callback-order
equality, source correspondence, or a justified bound.

## Behaviour

### B1: Fix the profiles and the instance before comparing

Prose-only. Production is the ordinary main-only production resource
profile of [LLP 0107](0107-flight-ordinary-certificate.explainer.md),
with profiling and Flight ledgers disabled and no debug destination,
tee or temporary references. Development is one of these:

- the main-only profile of
  [LLP 0113](0113-flight-ordinary-development.explainer.md): profiling
  off, ledgers off, default console replay off, ordinary warnings only;
- the timing profile of
  [LLP 0114](0114-flight-ordinary-profiling.explainer.md) B1–B3: replay
  off, ledgers off, and both async-sequence lookups null in every
  compared execution.

Fix one authored instance admitted by LLP 0107 and its successful
outcomes, and the host, sink, FIFO, allocation and demand premises of
LLPs 0107, 0112 and the chosen development LLP. Compare successful
completing executions. No authored value uses a ledger, and no lookup
forwards an async sequence. Replay on (LLPs 0115 and 0116), non-null
forwarding (LLP 0114 B4–B5 and LLP 0118), the ledger-enabled fragment of
LLP 0112 B7, split or debug routing, abort, halt, error paths and
release builds are outside this LLP.

### B2: A matched schedule keeps the readiness order

TLA tree/l4/flight-wire/FlightDevProdNoninterference.tla#ReadinessOrder

A matched pair is a production execution and a development execution
whose ordinary steps correspond one to one, in the same order, under the
opaque key renaming of LLP 0112 B5. Diagnostic steps are interleaved
freely in the development execution. `ReadinessOrder` checks equality of slot-readiness order in the configured abstract matched pair. The source explanations below motivate that equality for a proposed wider transfer. LLP 0113 B4 gives the reason
for warnings: a W row returns without initializing its payload,
standalone diagnostic models use fresh IDs with no reader, and no D
entry targets an ordinary task. LLP 0114 B3 gives the reason for timing:
an attachment can create the pending slot, but it does not resolve the
slot or run its listeners, and it is not a readiness prerequisite.

### B3: A matched schedule keeps the callback order, not its times

TLA tree/l4/flight-wire/FlightDevProdNoninterference.tla#CallbackOrder

The abstract model starts with fixed registrations, queues one call
per ready slot and does not allow callbacks to register other callbacks.
Its checked matched profiles preserve callback order, not job times.

At archived React revision `f732f2ad70f3`, DEV wraps ordinary `then` resolve
callbacks in a native Promise. Production calls them synchronously.
For example, deliver A, C and D in one event, with callbacks x on A
and u on D. If x registers z on C, production calls x, z, u. DEV can
call x, u, z even with the same row delivery order. This follows from
`reactPromiseThen` (ReactFlightClient.js lines 344–363),
`wakeChunk` (723) and `resolveModelChunk` (1034–1040).
The model cannot represent those registrations or what a reentrant
callback observes. No claim transfers callback order to those runs.

### B4: The normalized user outcome is equal

TLA tree/l4/flight-wire/FlightDevProdNoninterference.tla#MatchedOutcome
TLA tree/l4/flight-wire/FlightDevProdNoninterference.tla#CompletedOutcome

The normalized outcome of a slot is pending, or ready with the content
at its reference and the set of slots that share that reference. The
normalization erases concrete IDs, diagnostic rows and IDs, timing
metadata and clocks. It keeps content, readiness and the identity
partition, which it preserves and reflects as in LLP 0112 B5. `MatchedOutcome` checks normalized equality in the configured matched profile. `CompletedOutcome` checks equality at completion in the configured free profile. A wider correspondence would relate both completed outcomes to the authored projection of LLP 0112 B3. This does not
claim equal readiness or callback order for executions that are not
matched. The model shows that such pairs can differ there.

### B5: Diagnostics never block an ordinary step

TLA tree/l4/flight-wire/FlightDevProdNoninterference.tla#OrdinaryEnabled

`OrdinaryEnabled` checks for an enabled ordinary action before completion in the configured profiles. The proposed extension would retain this property, whether the action resolves a ready slot or runs a pending callback job. LLP 0114 B3 and LLP 0113 B4 exclude diagnostic
prerequisites for ordinary readiness. This is enabledness, not a
fairness or service theorem. Service still needs the premises of B1.

### B6: Finite induction check and open size argument

TLA tree/l4/flight-wire/FlightDevProdNoninterferenceInduction.tla#Inductive
TLA tree/l4/flight-wire/FlightDevProdNoninterferenceInduction.tla#Implied

`Inductive` says that each run is well formed and that, in matched mode,
the readiness logs, callback logs and pending jobs are equal. A run is
well formed when:

- its readiness order respects the readiness edges;
- its callback log followed by its pending jobs equals its readiness
  log;
- each ready slot holds the reference of the first materialization of
  its key, and distinct keys have distinct references with their
  authored content;
- diagnostic IDs are disjoint from ordinary references;
- the counter equals one plus the number of ordinary and diagnostic
  IDs.

The proposed lift uses `Inductive` to target B2–B5 (`Implied`) beyond the checked profiles. In B4, completion means every
slot is installed with its key's reference and content and the callback
queue is empty. The installed outcomes give the authored projection.

**Initial states.** `IndInit` generates the well-typed states that satisfy
`Inductive` with all clocks and callback times 0. Readiness logs come
from all edge-respecting orders. The split point fixes the callback log
and the jobs. The counter equation makes ordinary and diagnostic IDs a
bijection onto 1 to next − 1, so the allocation choice fixes the
references, diagnostic IDs and heap. The `OneStep` constraint also allows a step in each copy in free
mode. TLC checks the invariants on the retained states.

**Clocks and times.** The transition guards and checked predicates
ignore clock and callback-time values. Well-formedness checks the
length of the time sequence. Initializing those values to zero retains
the same immediate transitions and predicate evaluations. The
`OneStep` exploration constraint itself reads the clocks.

**Open size reduction.** A proposed reduction keeps the affected slot
and one witness slot, and renumbers the relevant keys and IDs. It has
not been shown to preserve both slots’ readiness edges, diagnostic
allocations and attachment metadata, or the projected logs and queues
under D = 2. The all-size implication to `Implied` also needs
justification. The checked induction profile does not certify an
arbitrary-size bound.

## Boundary contract

Only the configured abstract profiles are checked. Source refinement
and existence of matched pairs remain open. Even the same concrete
row delivery order does not ensure matched callback order, as B3
shows.

## Sources

- [LLP 0107](0107-flight-ordinary-certificate.explainer.md) gives the
  production profile and the authored result roles.
- [LLP 0112](0112-flight-ordinary-end-to-end.explainer.md) B3 and B5
  give the authored projection, the opaque renaming and the
  development bridge table.
- [LLP 0113](0113-flight-ordinary-development.explainer.md) B4 and
  [LLP 0114](0114-flight-ordinary-profiling.explainer.md) B1–B3 give
  the diagnostic and timing isolation with replay off.
- `Source packages/react-server/src/ReactFlightServer.js:8107@f732f2ad70f3`
  and `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:118@f732f2ad70f3`
  give main draining and the default console handling that LLP 0113
  cites.
- `Source packages/react-client/src/ReactFlightClient.js:5200@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:5845@f732f2ad70f3`
  give the attachment and replay gating that LLP 0114 cites.

## Invariants

No INV entry. Adding one requires a separate decision.

## Model

`FlightDevProdNoninterference` has a rigid instance: N slots, readiness
edges to higher slots (a topological numbering of any finite DAG), a key
per slot and content per key. Distinct keys may share content. Each run
has a readiness log, FIFO callback jobs with one registration per slot,
a callback log with then-job times, a clock, references per key and
slot, a heap and an ID counter. Only the development run has diagnostic
reservations and timing attachments, at most D in total. In matched
mode the ordinary steps are joint. In free mode each run steps alone.

The faults are benign abstract mutations of the diagnostic path. None
is a claimed React behaviour, failure or vulnerability:

| Fault | Changes | Caught by |
|---|---|---|
| `shadow id` | A reservation reuses the last ID | `MatchedOutcome`, `Inductive` |
| `timing field` | An attachment writes into the ordinary payload | `MatchedOutcome`, `CompletedOutcome` |
| `clone shared` | An attachment gives a slot a copy with the same content | `MatchedOutcome` (identity only) |
| `attach resolves` | An attachment makes the slot ready | `ReadinessOrder` |
| `attach wakes` | An attachment queues a callback | `CallbackOrder` |
| `lifo job` | Development runs the newest job first | `CallbackOrder` |
| `attach gates` | Readiness waits for an attachment | `OrdinaryEnabled` |

Observation mutants show that the normalization is needed and erases
only the named data:

- comparing raw references violates `MatchedOutcome`;
- comparing then-job times violates `CallbackOrder`;
- observing diagnostic IDs or metadata violates `MatchedOutcome`;
- in free mode, adding the readiness log or the callback log to the
  completed comparison violates `CompletedOutcome`. Completed pairs
  with equal outcomes can therefore have different orders, and B4 does
  not hide that.

## Rulings

All-order coverage has no qualified pass, and this LLP
gives no cutoff for it. the surplus-read and late-pipe failures each remain one exact counted
FAIL. The model bounds and profiles are in the configs only (explicit configuration).

## Verification and completion

Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

```sh
pnpm check --only FlightDevProdNoninterference --only FlightDevProdNoninterference.alt --only FlightDevProdNoninterferenceInduction
```

The main config checks matched mode at N = 3, K = 2, D = 2. The alternate
config checks free mode at N = 2, K = 2, D = 1. The induction config
checks both modes at N = 2, K = 2, D = 2 from the generated
`Inductive` states with clocks and times initially zero.
The main and induction profiles reach matched comparisons with
pending and ready slots. Free mode reaches completion with different
readiness or callback orders, as the observation controls demonstrate.
`CompletedOutcome` also requires equality to the authored projection
in both modes. The ordinary enabledness check has a nonempty obligation
already in the initial incomplete runs.
The 21 mutants are in `tree/l4/flight-wire/dev-prod-noninterference.mutants.mjs`.
The configured mutant checks target named properties. All three
profiles are finite regression evidence. B6 records open obligations
for the proposed size reduction.

Not covered: replay on, non-null forwarding, ledgers, split routing,
error and abort paths, the producer correspondence that yields a matched
pair, the host premises, and release builds. No machine-checked proof
of the B6 reduction exists. TLAPS is not available in this workspace.
