# Passive callback service on the archived rejecting X schedules

**Type:** Explainer
**Status:** Draft
**Systems:** Pinned webpack Node main production Flight, React f732f2ad70f3, Node v24.12.0

## Intent and status

Check two independently timed passive registrations on the four archived
normal-service the surplus-read and late-pipe failures schedules. Start at root grant after dispatch
of X and root. Use the remaining logical rows from LLP 0277.

## Behaviour

### B1: Bind every call to its receiver-local cell and outcome

TLA tree/l4/flight-wire/FlightRejectingXCallbacks.tla#SiteOutcomes

A and B have separate read cursors into one response's shared storage.
Each call selects its cursor position, reserving a pending cell if
necessary. At the closed boundary it returns a fresh chunk with a
done/undefined wrapper and leaves its cursor in place. E fills the
pending suffix with one decoded Error and ensures at least one rejected
cell after the items received before E. An owed item after E appends
beyond the rejection frontier.

Each numbered cell denotes one chunk within the response. Item, string,
and null denote the fulfilled wrappers with `done: false` and values
1, the archived string of 1360 euro signs, and null, respectively.
`reason` denotes the same decoded Error with digest `fixed-digest`
within a response, including when several distinct chunks carry it.
A fresh chunk and its wrapper are identified by their call site.
Each profile represents a separate response.

| Schedule | Calls in A order | Calls in B order | Storage after dispatch |
| --- | --- | --- | --- |
| surplus-read failure early | 1 item, 2 reason, 3 reason | 1 item, 2 reason | item, reason, reason |
| surplus-read failure late | 1 item, 2 reason, fresh done/undefined | 1 item, 2 reason | item, reason |
| late-pipe failure prompt | 1 string, 2 null | 1 string | string, null, reason |
| late-pipe failure late | 1 string, 2 reason | 1 string | string, reason, null |

In surplus-read failure early, A makes all three calls before the item dispatches and B
makes both calls after E. In surplus-read failure late, both readers call after both
remaining rows dispatch. In late-pipe failure both readers call after normal EOF.
The model keeps order within a reader and permits any between-reader
order consistent with these milestones. It checks storage after full
dispatch and each issued site's binding and settled outcome.

### B2: Observe a site through either registration path

TLA tree/l4/flight-wire/FlightRejectingXCallbacks.tla#RegistrationOutcomes
TLA tree/l4/flight-wire/FlightRejectingXCallbacks.tla#ErrorWakeOrder
TLA tree/l4/flight-wire/FlightRejectingXCallbacks.tla#ExcludeErrorPair

Each registration can select any issued site, including the same site
as the other registration. The check uses unordered pairs of site/kind
assignments and explores either order of the corresponding actions.
A direct registration can supply both functions, fulfillment only,
rejection only, or neither. A native registration represents a separate
adoption with its own J1 and J2. The host runs the head of the modeled
FIFO queue. J1 attaches its resolver pair according to the cell state
at J1. Native settlement stores the outcome in the J2 job. J2 delivers
that stored outcome.

A settled direct registration calls its matching function inline if
present. For a pending cell, the model retains the registration until
settlement, preserving each matching listener list's order. The
logical list also carries entries whose matching function is absent
so the model can record their silence. These entries have no callback
effect. Wake order is increasing cell index across E and FIFO within
a cell. Each registration has one final stage, delivered or silent.
Delivery carries the selected site's outcome, and silence requires a
missing matching function. Slot aliasing preserves independent
registrations and independent native promises.

### B3: Complete under normal service

TLA tree/l4/flight-wire/FlightRejectingXCallbacks.tla#NormalService

Assume the archived producer and writable schedules, successful FIFO
sink completions and drain where required, full FIFO receipt and normal
end. LLP 0277 covers framing of those complete words. The application
executes its finite calls and both designated registrations. Native
service requires LLP 0141 B7's promise semantics, inert fulfillment
wrappers and FIFO host job service.

The projection uses normally returning passive recorders and native
resolvers, admitted pending or settled chunks and successful
initialization of dependency-free scalar recipes. It folds that
initialization into settlement or the first observation that needs it.
During E, the source visits cells in order. The recorders do not
register, call `next()` or alter storage during a wake. Native resolve
and reject can enqueue reactions, whose code runs after the synchronous
stack. Thus the intermediate states of the loop cannot change a
registration or selection in this program, and the ordered wakes and
job appends can be represented by one E action.

Weak fairness supplies dispatch, normal end, the designated calls and
registrations, and each FIFO head job. Each contributes only finitely
many state changes. Completion requires normal end, every call, both
final registration states, and empty waiting and job queues. Full
receipt alone supplies neither demand nor native job service.

## Sources

- LLP 0277 B1–B3 supplies the complete archived words and their
  full-dispatch boundary. LLP 0272 B1–B3 derives the late-pipe failure normal-service
  word orders and the post-EOF call sites.
- LLP 0130 B6–B10 and LLP 0139 B4–B6 supply the surplus-read failure demand milestones,
  cursor rule, cell identity and error frontier.
- LLP 0141 B3–B10 supplies the direct and native service rules and
  their source and host premises.
- surplus-read failure archived evidence and
  late-pipe failure archived evidence
  specify the exact cases.

## Invariants

`SiteOutcomes` in B1 checks cell bindings, settled call outcomes and
complete storage. `RegistrationOutcomes` in B2 checks delivery and
silence by registration. `NormalService` in B3 requires every run
under the service premises to reach completion.

## Model

This is a forward source projection after root grant. One input slice
may dispatch several logical rows synchronously. Modeling each
remaining row as its own step allows extra placements of calls,
registrations and jobs between rows. The model's FIFO covers the
designated jobs and permits extra checkpoints. Concrete Node turn
reachability would also require slice atomicity, the host's checkpoint
rules and the surrounding application. The extra interleavings widen
the check within the designated milestones.

## Rulings

Post-rejection service retains every outcome in B1, including both A3 outcomes and the
late late-pipe failure A2 rejection. Surplus-read failure remains one exact counted FAIL at A3
(rejection versus done/undefined). Late-pipe failure remains one exact counted FAIL
at A2 (null versus rejection). A direct registration with both
functions and a native registration each expose the corresponding
difference. The bound covers the four archived normal-service
schedules and passive two-registration programs described here.

## Verification and completion

Use the checkout's lockfile to install Everystate 0.4.7 and run

```sh
pnpm check --only FlightRejectingXCallbacks --workers 1 --timings
```

Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

At archive commits `fb2cd191` (original check) and `04437cff`
(wake order and reachability follow-up), the model command is the same.
The reference and pairing scripts are `pnpm check:llp-refs` and
`pnpm check:pairing`.

The targeted model generated 98,580 states and exhausted 43,614
distinct states. The named controls collapse a reserved cell, split
the shared reason, overwrite A2 with the owed null, notify an absent
handler, silence a matching handler, drop one registration on an
aliased cell, or omit fairness for J1 or J2.

`ErrorWakeOrder` checks the E transition when both native registrations
wait on reserved cells 2 and 3. The transition appends their J2 jobs in
cell order after the existing job prefix. The order-reversal control
keeps the wake guard and changes only the ordering comparison. A
separate exclusion probe enables the otherwise disabled selector and
reaches this guard in surplus-read failure early. A2 and A3 are issued before the item,
both J1 jobs attach to their pending cells, and the item dispatch
leaves those two listeners waiting for E. The general registration
outcomes still cover the four source-derived profiles. R-156's
runtime corroboration covers the surplus-read and late-pipe call-site differences.
Concrete checkpoint placement for the two designated registrations
and reentrant E remain open.
