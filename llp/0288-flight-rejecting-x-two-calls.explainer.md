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

Use the exact boundary and strict interior classes of LLP 0277. An offer
makes the ordered prefix of complete rows available to dispatch. The
consumer takes that prefix in order, one row at a time. This splits an
offer that crosses multiple ends into a receipt step and ordered dispatch
steps, permitting additional interleavings with consumer actions. End
requires dispatch of the whole word.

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

Use the LLP 0278 B2 observer law with targets drawn from this program's
four sites. The two registrations can share a site, target different sites
on the same cell, or target different cells. Each direct registration has
both, either, or neither handler. A matching settled direct handler runs
inline. A pending registration waits on the cell, with FIFO order within a
cell. A missing matching handler is silent. A native registration has its
own J1 attachment and J2 delivery through the FIFO job queue. J2 carries
the outcome fixed at settlement. The model checks each registration
against its designated site, including handler silence.

### B4: Complete under producer and consumer service

TLA tree/l4/flight-wire/FlightRejectingXTwoCalls.tla#NormalService

Under weak fairness of publication, offers, ordered dispatch, root grant,
normal end, calls, registrations and both native job phases, each run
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
Publication models the availability of that certified prefix. The producer
residual is correspondence from actual generator reactions, flush and sink
service to these publications and this complete receipt for the separate
program. The check adds no execution evidence for that correspondence.

On the consumer side, readers have fixed call counts and independent
cursors. Factories are represented by the two reader identities once X is
granted. The demand residual is correspondence from an actual application
and host to issuance and service of all four calls, both selected
registrations, and their jobs under real slice and checkpoint boundaries.
Passive inline callbacks must return without issuing demand, registering
new observers or reentering input. The model assumes inert wrappers,
successful scalar initialization and the native adoption semantics of
LLP 0141 B7. Its finite interleavings give no host scheduling result.

## Sources

- LLP 0130 B6–B8 gives the accepting producer certificate, shared frontier
  and archived surplus-call comparison. LLP 0134 B3–B6 gives the retained
  grant, terminal ownership, observation and service structure.
- LLP 0277 B1–B3 gives the archived accepting offsets and framing quotient.
  LLP 0278 B1–B3 gives the shared cell and passive service laws.
- [Q63, Q64 and Q65](../docs/decisions.md) govern observation membership
  and the archived outcomes.

## Invariants

B1 checks ordered dispatch availability and the EOF boundary. B2 checks
grant eligibility, storage and all four site bindings. B3 checks passive
service by registration. B4 checks eventual completion under the stated
service premises.

## Model

The model uses the LLP 0277 receipt quotient and treats dispatched rows
as a prefix ordinal. Map the LLP 0278 observer state to the same target,
waiting, job and delivery fields, with site bindings restricted by the
new two-call program. Slot initialization is folded into assignment of the
item outcome. There is no fresh done cell because no designated call
exceeds the terminal ordinal.

## Rulings

This is bounded abstract evidence for the separate two-call program on
the accepting word. Q63 includes every serviced call. Q64 and Q65 retain
their full archived programs and outcomes, including the differences at
Q64 A3 and Q65 A2, and remain counted FAILs.

## Verification and completion

Use the native Everystate 0.4.7 from an offline worktree with the same
lockfile. Set `offline_worktree` to that worktree.

```sh
NODE_PATH="$offline_worktree/node_modules" node scripts/check.mjs \
  --only FlightRejectingXTwoCalls --workers 1
NODE_PATH="$offline_worktree/node_modules" node scripts/check-llp-refs.mjs
NODE_PATH="$offline_worktree/node_modules" node scripts/check-pairing.mjs
```

The targeted check generated 356,945 states and exhausted 98,718 distinct
states. All eight named faults failed at their configured properties.
The faults cover offers beyond publication, premature dispatch and grant,
item loss at E, collapsed reason binding, notification of a missing
handler, and omission of fairness for calls or native delivery.
The LLP reference and pairing checks passed.
