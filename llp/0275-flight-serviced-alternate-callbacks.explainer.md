# Passive callbacks and render service for the fixed mixed Flight alternates

**Type:** Explainer
**Status:** Active
**Systems:** Pinned production webpack Node Flight client and default React DOM root

## Intent and status

The two exact alternate programs of LLP 0156 B41 and LLP 0157 B23
have a bounded correspondence with passive subscriptions and a positional
render in the same successful run. The relay and proper call cuts are
those of LLP 0270.

## Behaviour

### B1: Map the two captured words to dispatch and ordered reader sites

Prose-only. Check the complete server capture against the authored word.
The [framing check](../conformance/flight/flight-demand-render/mixed-framing.mjs)
independently lists physical IDs, tags and roles. It calculates each
row's span and the first prefix at which the bounded parser can dispatch
it. For line rows the prefix includes the newline. For nonempty text it
includes the last payload byte. In the single-shot alternate the empty
item is `3:T0,`, entirely in the suffix. The length-mode loop can dispatch
it once the first byte of the following `3:C\n` is available. That byte is
the ASCII digit `3` of the close row's ID. The loop consumes zero payload
bytes and processes the same byte as part of the close row on its next
iteration. The replay checks the observed row records across the two
writes and exact normal EOF. The text definitions and return writer have
physical IDs 4, 6 and 5 respectively. In the repeatable alternate row 3
is the scalar return writer, followed by the close that refers to it.

The repeatable alternate acquires distinct long and short readers on f1
in that order, with four and one calls respectively, followed by the two
calls on f2. The single-shot alternate issues three, two and two calls
on f1, f2 and f3. LLP 0270 B1 supplies the retained and fresh cell rules.

### B2: Serve each designated passive registration once

TLA tree/l4/flight-wire/FlightServicedAlternate.tla#CallbackService

For each proper cut, run both registration schedules. In the prefix
schedule attach one passive observer per issued prefix site in the root
grant, after those calls and before the suffix write. Its callback runs
during its item or close dispatch in that write. After the stable primary sample, attach one observer
at every remaining site and check inline service. In the other schedule
attach all observers after the stable sample. Each registration must
deliver one result at its own site, with the exact chunk's initialized
value, including separate deliveries at the shared repeatable first
ordinal. Registration and service preserve every result read by React.

### B3: Submit and service the render in the same run

TLA tree/l4/flight-wire/FlightServicedAlternate.tla#JointPrimary
TLA tree/l4/flight-wire/FlightServicedAlternate.tla#JointCompletion

After EOF a host turn issues the suffix and submits the frozen list via
the production root's `render`. The replay uses the positional renderer
of LLP 0270 B3. When a chunk is still a resolved model at submission, a
temporary method wrapper records React's actual `then` call and checks
that the original method synchronously fulfills the chunk and calls
React's supplied callback once with that result. The renderer
uses the same `use(chunk)` and value reads in both schedules. Fulfilled
positions already supply a result without such registration. Check the
stable all-primary DOM and exact object identities, then complete the
late passive registrations and check the DOM remains stable.

The model lifts the seven LLP 0270 actions over the two schedules. It
adds one prefix attachment step and one post-commit attachment step and
projects callback service at suffix dispatch and inline attachment.
Assume weak fairness of all nine lifted actions over the full tuple.
The finite check requires the joint state of a complete primary commit
and every designation served. Concrete callback delivery, values and
DOM are checked in the replay.

## Boundary contract

Use the two exact successful captures, the two-write root-prefix/rest
relay and normal EOF of LLP 0270. The two passive registration schedules
and the serviced continuation bound the claim. Arbitrary attachment
interleavings, native adoption and a general cutoff remain open here.

## Sources

- LLP 0270 B1–B4 gives the exact relay, site projection and render service.
- LLP 0156 B41 and LLP 0157 B23 give the authored programs.
- `Source packages/react-reconciler/src/ReactFiberThenable.js:122@f732f2ad70f3`
  gives the `use` path for a resolved model.

## Invariants

- INV-ALTERNATECALLBACKS checks prefix and inline service by designation. TLA tree/l4/flight-wire/FlightServicedAlternate.tla#CallbackService
- INV-ALTERNATEPRIMARY checks issued site identity, complete submission and primary reads. TLA tree/l4/flight-wire/FlightServicedAlternate.tla#JointPrimary

## Model

[FlightServicedAlternate](../tree/l4/flight-wire/FlightServicedAlternate.tla)
extends the serviced immutable list projection. Its callback sequence
records cell keys in designation order, without imposing a cross-cell
order on callback delivery during the suffix write.

## Verification and completion

This section owns the `FlightServicedAlternate` model recipe and the
`serviced-list.mjs alternate-callbacks` replay recipe at `cd92d356`.
[LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md#verification-and-completion)
records separate runs at the current pin and at `9637fccc`.
[LLP 0156](0156-flight-multiple-iterator-fields.explainer.md#verification-and-completion)
also records the archived replay at `9637fccc`. Keep the checkout and
arguments with each run.

At evidence commit `cd92d356`, use the lock-matched offline worktree
and stamped artifacts from LLP 0270. Run the model check on `HEAD` or from
the evidence checkout:

```sh
pnpm check \
  --only FlightServicedAlternate --only FlightServicedAlternate.alt
```

The archived replay at `cd92d356` used
`cd92d356:docs/support/flight-demand-render/serviced-list.mjs` with
`NODE_ENV=production` and `alternate-callbacks` (archived before `docs/` was
emptied under Q81; on `HEAD` the replay script lives at
`conformance/flight/flight-demand-render/serviced-list.mjs`).

Each model exhausts 216 distinct states. Five registered controls catch
missing callbacks, missing attachment or render service, and an omitted
primary position. The replay checks 28 positive runs, covering seven cuts and two
registration schedules for each alternate. The report retains the
framing spans, actual callbacks, React registrations, projected traces
and conformance logs.
