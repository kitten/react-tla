# Conditional decoder service for a strong reservation

**Type:** Explainer
**Status:** Draft
**Systems:** Flight wire coverage row 59, historical LLP 0093 B13 certificate

## Intent and status

Extend the historical [LLP 0093 B13 certificate](0093-flight-wire.explainer.md#b13-a-nested-strong-reservation-can-forward-after-suspension)
from registration and forwarding to abstract decoder service. The input
premise supplies one original strong reference to a reserved ID and a
winning ordinary definition of the same array. The winner's registered
address is fixed before successful retry. A later occurrence supplies the
same address, and a separate occurrence supplies a distinct array with the
same abstract contents.

## Behaviour

### B1: Publication preserves both reference IDs through FIFO receipt

TLA tree/l4/flight-wire/FlightReservationService.tla#PublicationAndReceipt

The original row names the reserved ID. Successful retry publishes a
forward at that ID to the winning definition. The later reuse publishes
after the forward and still names the winning definition. Publication
and receipt have separate cuts. Receipt takes the head of the published
suffix. The historical FIFO has the definition before the forward.
The reverse order is a separate abstract schedule.

### B2: The two strong lookups wait at different cuts

TLA tree/l4/flight-wire/FlightReservationService.tla#Readiness

Early demand is issued before any receipt. It can issue the outer lookup
after the original row arrives and wait for the reserved row. Once the
reserved row arrives, the inner lookup names the definition and can wait
for it to be received and initialized. Late demand is issued after
complete receipt and can still encounter an uninitialized definition.
The initialized definition settles the forward, which releases the
original. Each lookup has one retained result or target ID.

### B3: Reuse and the separate copy preserve the identity partition

TLA tree/l4/flight-wire/FlightReservationService.tla#Identity
TLA tree/l4/flight-wire/FlightReservationService.tla#StableObservations

The completed original and later reuse both return the allocation at
the winning definition. The separate copy returns its own allocation.
Observation records abstract allocation IDs. Equal contents are an input
premise.

Within the checked profiles, a recorded observation is write-once. The
transition property checks the original, reuse and copy slots separately.
It detects loss of an observation even if the current identity partition
still admits every value in the slots.

### B4: Fair service completes both demand profiles

TLA tree/l4/flight-wire/FlightReservationService.tla#Service
TLA tree/l4/flight-wire/FlightReservationService.tla#ExcludeWitness

Weak fairness applies to each continuously enabled publication,
receipt, initialization, lookup, release and observation, and to demand
at the selected cut. The two demand profiles are separate schedules.
The early profile orders the demand before the first receipt. The late
profile leaves receipt independent of demand. Once the predecessors of
a step have run, the step stays enabled until serviced. Fair service
therefore delivers all five rows and completes the original, later
reuse and copy observations.

## Sources

- [LLP 0093 B13](0093-flight-wire.explainer.md#b13-a-nested-strong-reservation-can-forward-after-suspension) supplies the historical
  reservation, winner and forwarding premises.
- [Flight wire coverage matrix](0093-flight-wire.explainer.md#wire-coverage-matrix)
  records row 59.

## Invariants

B1 checks publication and FIFO order. B2 checks the demand, receipt and
initialization gates. B3 checks identity. B4 checks eventual service.

## Model

One successful acyclic projection uses row IDs 1 through 5 for the
original, reservation, definition, later reuse and copy. The definition
and copy IDs also serve as distinct allocation tokens. Publication
stands for release of a complete abstract row into the FIFO. Receipt
consumes one row per step. Initialization and observation are separate
service steps. Registration, successful retry and the same-array
relation enter as certificate premises.

## Rulings

Row 59 remains open for public-author reachability. The missing
correspondence is a supported public author and schedule whose original
reservation, winning address and successful retry produce this
certificate. The checked result is conditional on the supplied
certificate and the service assumptions in B4.

## Verification and completion

Run `react-tla check --only FlightReservationService --workers 1`.
Everystate 0.4.7 with one worker checked two initial states and 3,962
distinct states at depth 20. The adjacent
`reservation-service.mutants.mjs` specifies individual named substitutions.
Each safety control exits 12 on its designated invariant and each
temporal control exits 13 on its designated property.

Reachability probes found the early outer lookup waiting for the reserved
row, the early inner lookup waiting for definition receipt, and the late
inner lookup waiting for initialization. Both demand profiles reached all
three observations on the captured definition-first order and on the
abstract reverse order. The early wait for definition receipt occurs
only in the reverse order. In the captured order the definition can be
received and still await initialization. LLP references and property
pairing passed.

The committed reachability controls now require an early outer wait,
an early inner wait for receipt, a late inner wait for initialization,
and copy observation after original observation. A separate shape
control keeps the copy guard and identity and clears the original
observation in the copy transition. Everystate still passes the
original four properties on its 3,962-state graph, but
`StableObservations` fails. All 13 registered controls reach their
designated failures, including the four witness exclusions. The new
checks add abstract evidence within the same bound, and the
public-author correspondence remains open.
