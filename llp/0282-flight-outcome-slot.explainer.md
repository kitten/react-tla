# Flight writer admission and one-slot EOF service

**Type:** Explainer
**Status:** Draft
**Systems:** [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence), R-094, pinned webpack Node main Flight

## Intent and status

Integrate the historical abstract producer model at `e1b0535` with
the receiver projection in [LLP 0273](0273-flight-partial-slot.explainer.md).
[LLP 0248](0248-flight-evaluated-host-row.explainer.md) supplies separately
checked successful lazy-child runtime evidence.

## Behaviour

### B1: The marker and producer gate determine who owes a row

TLA tree/l4/flight-wire/FlightOutcomeSlot.tla#Writer

| Authored slot | Marker | Producer status |
| --- | --- | --- |
| Already fulfilled or rejected | `$@` | A task exists at dispatch. A fulfillment is ready to serialize. A rejection queues its error at dispatch. |
| Pending ordinary or custom status | `$@` | A task exists before notification. The default branch instruments a non-string status and leaves an existing custom status string in place. |
| Weak status with the matched flag off | `$@` | The ordinary pending path owns a task. |
| Weak status with the matched flag on | `$w` | A reserved ID owns no writer until an eligible notification. |
| Suspended node | `$L` | A retry task exists before wake. Either wake path pings it. The retry decides the row. |

Both weak notification handlers require an unsettled listener, a
request status at most OPEN, and an abortable task still present.
The model fixes an eligible ordinary request until its work ends,
allows at most one consistent notification, and represents the
remaining abortable work at the weak admission check by one other
task. The first notification can allocate at the reserved ID while
that task remains. Once it finishes, a later notification is dropped
even with the receiver still open. The model records gate eligibility
at notification separately from current eligibility. A weak
rejection queues its error in the notification step. The weak status
is held through marker selection. The flag is matched between
encoder and decoder.

### B2: EOF applies to the chunk at the target ID

TLA tree/l4/flight-wire/FlightOutcomeSlot.tla#Receiver

The root recipe already identifies one target. Complete receipt
makes the terminal value or error available. Under a drained normal
end, all modeled producer work is done and any queued target has
arrived. A supplied-prefix EOF can omit the target while a task is
still live or its row is queued. The receiver cut freezes the
projection of producer state at EOF.

A missing chunk halts with the partial option or an enabled weak
marker. Missing ordinary and lazy chunks get a connection error
under default EOF. Complete rows retain their outcome under both
policies. Early materialization keeps the chunk across EOF, and late
materialization gets the same disposition from the closed response.
Two probes observe the same chunk and status. For `$L`, this is the
underlying chunk that the wrapper opens. The projection concerns
chunk identity within one response. A halted probe records the
status without awaiting settlement.

### B3: Program completion can leave an obligation unpaid

TLA tree/l4/flight-wire/FlightOutcomeSlot.tla#Qualification

The program ends after its two probes. For a slot with an admitted
writer, qualification requires the terminal result from that writer.
An admitted fulfillment cut before receipt remains unpaid whether its
writer is live or the row is queued. A weak reservation qualifies in
the halted disposition when the producer gate has closed without
admission. This includes a late dropped notification and the case
with no notification. A halt while the weak gate could still admit
work supplies no qualification.

### B4: Use separate service premises for writer, receipt, and probe

TLA tree/l4/flight-wire/FlightOutcomeSlot.tla#Service
TLA tree/l4/flight-wire/FlightOutcomeSlot.tla#ExcludeWitness

Assume service of already-ready writers, full row receipt, remaining
independent work, retention, drained EOF and both probes when
continuously enabled. A ready admitted slot qualifies unless a
supplied-prefix cut wins. A weak reservation past its producer gate
without admission qualifies through the halted observation. After
either EOF, the probes finish even when an owed terminal result is
missing. Notification and prefix cutting are external choices.
An ordinary or lazy writer waiting for notification can keep a
draining response open indefinitely. The admitted-writer service
clause starts only when that writer is ready or already has an outcome
queued. A weak reservation can exercise both admission branches by
notifying while the independent task is present or by finishing that
task before notifying.

## Sources

- Producer gate and thenable dispatch in the pinned server source.
  The `hasPendingTask` helper at lines 1120–1127 checks the request's
  abortable set. The two weak handlers are within the dispatch
  beginning at line 1699.
  `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4997@f732f2ad70f3`,
  `Source packages/shared/ReactFeatureFlags.js:85@f732f2ad70f3`.
- Suspended-node task creation, ping and retry.
  `Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`.
- Chunk lookup, marker binding, full model receipt and close policy.
  `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`,
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`.

## Invariants

B1 checks marker, admission and row origin. B2 checks receipt, EOF and
chunk retention. B3 checks qualification. B4 checks temporal service.

## Model

One dependency-free terminal target and one independent producer task.
A suspended node can finish in one retry with a fixed value or an
ordinary render error. Wake kind and retry result vary independently.
The source comparison uses React `f732f2ad70f3`. The stable gate
profile and supplied-prefix schedules are source-derived
abstractions. The latter use normal receiver `end` with either
client option. They assert no corresponding producer end schedule.
The two probes project status and identity, including error status,
without comparing error payloads or React host results.

## Rulings

The [coverage matrix](0093-flight-wire.explainer.md#wire-coverage-matrix)
row remains open. This finite checker covers role, admission, EOF
disposition and conditional service for one target. LLP 0273 contributes
its retained Promise observation and LLP 0248 contributes its fixed
successful lazy runtime role, including initialization and host commit.
A producer-to-receiver correspondence for weak admission and drop,
ordinary/custom thenable outcomes, and supplied-prefix EOF remains
open. It needs exact authored occurrences, notification and delivery
schedules, and a mapping through task or reservation and row to the
observed chunk. Multi-site alias partitions, repeated suspension and
the general contextual retry correspondence remain open. The fixed
lazy runtime evidence covers the successful retry role in its existing
authors. Error and interrupted delivery projections here are abstract.

## Verification and completion

Run `pnpm check --only FlightOutcomeSlot --workers 1`.
Everystate 0.4.7 checked 56 initial states and 3,330 distinct states at
depth 9 with the adjacent config. The checker isolates the designated
property for each substitution in `outcome-slot.mutants.mjs`. Expected
exit codes are 0 for the baseline, 12 for the safety controls, and
13 for the temporal controls.

All seven controls violated their designated properties. The graph
reached 712 states with both probes complete, including 32 with weak
admission. Witnesses include early and late probes after
weak admission or drop for either notification outcome, weak drain
without notification, a weak cut with the admission gate open, the
flag-off strong fallback, lazy retry results distinct from their wake
kinds, and queued-but-unreceived values for all three markers under
both EOF policies. The existing LLP 0273 config and both configs of
each LLP 0248 abstract model passed. LLP references and property
pairing passed.

Four registered witness controls check weak admission and drop, a lazy
retry result different from its notification, and a supplied-prefix
cut that halts an admitted queued outcome without qualifying it. These
controls enable an exclusion assertion on the existing graph and
exercise each branch without changing any action. Each exclusion
failed independently. The unchanged baseline exhausted 3,330 states.
