# Accepting Rejecting X with two designated calls per reader

**Type:** Explainer
**Status:** Draft
**Systems:** Abstract Flight producer, framing and passive consumer service

## Intent and status

Compose the accepting producer certificate with framing and passive service
for a separate program. A and B each issue exactly two no-argument calls on
their own reader of one repeatable X. The author yields the scalar 1,
then throws with digest `fixed-digest`. The program designates all four calls and
two independently timed passive registrations. Completion includes every
call site and both registrations.

## Behaviour

### B1: Dispatch the complete accepting word

TLA tree/l4/flight-wire/FlightRejectingXTwoCalls.tla#Framing

Take the accepting certificate of LLP 0130 B6 specialized to one ordinary
scalar and one E. Its regular prefix is X, root, item. The terminal on the
same handle follows the item. LLP 0277 B1 supplies the four exclusive ends
of the archived accepting word. The model uses these offsets and logical
roles. Publication advances one complete row and each positive offer
advances a contiguous FIFO receipt frontier within what was published.

Use the exact boundary and strict interior classes of LLP 0277. One offer
advances receipt and dispatches all newly complete rows in order, with
their cell settlements and passive inline wakes. The dispatched ordinal
equals the number of complete rows at the new receipt frontier. All four
ends must have been received and dispatched before normal EOF.

### B2: Grant the root and retain both shared result cells

TLA tree/l4/flight-wire/FlightRejectingXTwoCalls.tla#Retained

| Row role | Consumer effect |
| --- | --- |
| X | Installs the one handle, represented by dispatch of the first row. |
| root | Supplies the recipe referencing X. A separate grant can now publish that handle. |
| item | Fills ordinal 1 with the retained scalar result and its done-false wrapper. |
| E | Fills ordinal 2 with one retained Error and the fixed digest. |

Once the root grants, each reader can issue its two calls independently,
before settlement, through mixed arrivals, or after EOF. Its next ordinal
is one plus its call count. A call reserves its shared cell if absent.
Before E, storage length is the maximum of the item count and the two call
counts. At E, LLP 0130 B7 gives the frontier
`max(2, calls[A], calls[B]) = 2`. A1 and B1 bind cell 1 and A2 and B2
bind cell 2. The cell identities encode the within-response alias
partition. Normal EOF makes no grant and changes neither cell.

### B3: Service both designated passive observations

TLA tree/l4/flight-wire/FlightRejectingXTwoCalls.tla#RegistrationOutcomes
TLA tree/l4/flight-wire/FlightRejectingXTwoCalls.tla#NativeOutsideOffer
TLA tree/l4/flight-wire/FlightRejectingXTwoCalls.tla#CheckpointFIFO
TLA tree/l4/flight-wire/FlightRejectingXTwoCalls.tla#ProbeExcluded
TLA tree/l4/flight-wire/FlightRejectingXTwoCalls.tla#AtomicProbeExcluded

Use the LLP 0278 B2 observer law with targets drawn from this program's
four sites. The two registrations can share a site, target different sites
on the same cell, or target different cells. Each direct registration has
both, either, or neither handler. A matching settled direct handler runs
inline. A pending registration waits on the cell, with FIFO order within a
cell. A missing matching handler is silent. A native registration has its
own J1 attachment and J2 delivery through the FIFO job queue. J2 carries
the outcome fixed at settlement. The model checks each registration
against its designated site, including handler silence.

The checkpoint transition checks its notification suffix against the
pre-step queue. Already queued J2 notifications come first in queue
order. Any J1 that attaches to an already settled cell appends its J2
behind those jobs. J1 on a pending cell adds no notification. The
two-registration notification log is exact and is never truncated.
The two negative-control probes require a mixed J1/J2 checkpoint with
two deliveries available and an atomic offer crossing both item and
E while two native registrations wait, enqueuing both J2 jobs.

### B4: Complete under producer and consumer service

TLA tree/l4/flight-wire/FlightRejectingXTwoCalls.tla#NormalService

Under weak fairness of publication, atomic offers, root grant, normal
end, calls, registrations and host checkpoints, each run
eventually reaches normal EOF with the root retaining X, both readers
having issued their two calls, both cells settled, both registrations final
and no waiting registrations or jobs. Each fair action class has finite
work. For calls and registrations, fairness of the class suffices because
each action discharges a distinct obligation. The whole observation then
equals the certificate for this program. EOF alone pays no demand or
callback debt.

## Boundary contract

The producer input is the fixed complete accepting row word, conditional on
LLP 0130 B6's authored generator, successful serialization and reporter,
and an accepting writable that submits the regular suffix before E.
To lift this premise to a concrete execution of the two-call program,
show how actual generator reactions, successful serialization and
reporting, flush/write acceptance and sink service publish the certified
complete prefixes. Grouped publications may project to consecutive
steps when the sink exposes no intermediate offer. A lift still needs
the actual grouping and progress through any drain/resumption, together
with the contiguous delivered slices and normal end that consume the
whole word. The publication frontier alone gives no such schedule.

Readers have fixed call counts and independent cursors. Factories are
represented by the two reader identities once X is granted. A concrete
lift needs the placement of root grant, issuance of each of the four
calls and both selected registrations relative to the actual input
slices and EOF, and evidence that each designated J1 and resulting J2
runs at a legal host checkpoint. The abstract checkpoint drains only
the designated queue. It can be scheduled at abstract action boundaries
where there is queued work, subject to weak fairness. A host lift needs
the actual turn and checkpoint boundaries and the relative order of
the designated jobs within the host's larger queue. Passive inline
callbacks must return without issuing demand, registering new observers
or reentering input. The model assumes inert wrappers, successful scalar
initialization and the native adoption semantics of LLP 0141 B7.

## Sources

- LLP 0130 B6–B8 gives the accepting producer certificate, shared frontier
  and archived surplus-call comparison. LLP 0134 B3–B6 gives the retained
  grant, terminal ownership, observation and service structure.
- LLP 0277 B1–B3 gives the archived accepting offsets and framing quotient.
  LLP 0278 B1–B3 gives the shared cell and passive service laws.
- post-rejection service, the surplus-read and late-pipe failures govern observation membership
  and the archived outcomes.

## Invariants

B1 checks equality of the dispatched and received complete prefixes and
the EOF boundary. B2 checks grant eligibility, storage and all four site
bindings. B3 checks passive service by registration and that an offer
can only enqueue native service. B4 checks eventual completion under
the stated service premises.

## Model

Project the model to the LLP 0277 surplus-read failure framing profile by keeping
publication, receipt and end, and mapping row ordinal `k` to the
dispatch sequence `<<1, ..., k>>`. Each offer appends exactly the
ordinals with ends in the offered interval, with other consumer actions
projecting to framing stutters. Publication and end project directly.
The exact-offset lifting and within-interior stutter argument of LLP
0277 applies to this projection.

This gives stronger abstract correspondence at offer boundaries.
For example, an offer from offset 24 through 57 processes the item
and E in one action. A call, registration or checkpoint between their
settlements requires two separate offers. A checkpoint can observe
both settlements and their queued jobs after the single offer.
Direct wakes still run at their row's settlement, in row order and FIFO
within each cell. The projection observes outcomes by site and by
registration. It does not compare physical notification times.

The model uses the LLP 0278 observer state with targets, waiting
registrations, jobs and outcomes keyed to the sites of this separate
program. Slot initialization is folded into assignment of the item
outcome. No designated call exceeds the terminal ordinal.
The call count advances exactly to two per reader, after which the
call transition is disabled. Binding zero denotes an unissued call,
and bindings one and two name distinct cells. The notification log
records the service order within this response. It does not add
cross-schedule notification order to the post-rejection service observation. The two
registrations are labeled by nondecreasing target choice. Both can
register in either order, so labeling does not impose service order.

## Rulings

This is bounded abstract evidence for the separate two-call program on
the accepting word. Post-rejection service includes every serviced call. the surplus-read and late-pipe failures retain
their full archived programs and outcomes, including the differences at
Surplus-read failure A3 and late-pipe failure A2, and remain counted FAILs.

## Verification and completion

Use the checkout's lockfile to install Everystate 0.4.7 and run

```sh
pnpm check --only FlightRejectingXTwoCalls --only FlightRejectingXFraming \
  --only FlightRejectingXCallbacks --workers 1 --timings
```

Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

The atomic-offer baseline is archived at `51249dcd`. With that
archive's locked dependencies available, run its checker directly from
the archive root:

```sh
pnpm exec node scripts/check.mjs --only FlightRejectingXTwoCalls \
  --only FlightRejectingXFraming --only FlightRejectingXCallbacks --workers 1
pnpm exec node scripts/check-llp-refs.mjs
pnpm exec node scripts/check-pairing.mjs
```

The archived run generated 231,605 states and exhausted 63,330 distinct
states. All ten faults failed at their configured properties.
The named faults cover offers beyond publication, premature dispatch,
omission at a complete row boundary, premature grant, item loss at E,
collapsed reason binding, notification of a missing handler, native jobs
during an offer, and omission of fairness for calls or host checkpoints.
The archived framing and callback models passed with all fourteen of
their named faults detected. The LLP reference and pairing checks passed.

The follow-up FIFO check and probes ran at archive commit `5b1b7761`
with lock-matched dependencies using
`pnpm --config.verify-deps-before-run=false --offline check --only FlightRejectingXTwoCalls --jobs 4 --workers 1 --timings`.
Everystate generated 233,114 states, exhausting 64,140 distinct
states. All ten existing faults were detected. The LIFO checkpoint
mutant keeps the checkpoint guard and changes which queued job is
serviced first. It fails `CheckpointFIFO` with 29,554 distinct states.
The mixed-job and atomic item/error probes reached their exclusions
with 40,725 and 50,652 distinct states, respectively. In the mixed-job
state the queued J1 can attach to an already settled cell and append
its J2 behind the existing J2. For the atomic offer, both J1 jobs
first attach to pending cells at the root boundary. One offer crosses
item and E, queuing both J2 jobs before the next checkpoint. Both probe
mutants activate exclusions by changing only the witness selector.
The runtime producer and host-checkpoint correspondence for the
two-call program stays open.
