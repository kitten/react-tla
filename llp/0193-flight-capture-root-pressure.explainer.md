# Flight dense Promise capture at a direct-root pressure stop

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node production, bit ledger, healthy Node writable

## Intent and status

Bound the root-stop slice of the LLP 0112 B13 matrix row. LLP 0192
certifies accepting words and does not check a detached destination.
This slice makes the same producer roles run through a sampled false
and a real drain, and models the resulting separation of ledger and
model payment. It does not close the whole B13 row.

## Behaviour

### B1: One sampled root stop with outstanding Promise work

Use the authors, pin and public APIs of LLP 0192 B1, with exactly 400
additional positions. For A all 400 repeat the direct `p1`. For B they
alternate `p1,p2`, starting with `p1`. The root is still an ordinary
dense array. Every added position was already represented by an `F0`
target in that layout, so the row IDs, number of tasks, ledger rows,
owner and creator edges are unchanged. Use the same four independent
write vectors, short results and three totals, with total values
`(w1,w1,w2)` in capture order. Repeated positions refer to the same
client handle as the corresponding original position, and distinct
IDs retain distinct handles.

Use a healthy byte-mode Node Writable with high-water mark 1024.
Defer completion of its first underlying write through the root stop,
then release it and complete subsequent underlying writes synchronously.
Only the root row is long enough for a direct write. The staged write
immediately before it is below the high-water mark and returns true. The direct root write
returns false even when the complete wire word is below 4096 bytes.
The accepted root row is paid once; exactly two models are still owed.
If a Promise batch already ran, its ledger prefix can have been offered
before the root while its model remains queued. Otherwise the batch can
run while detached and append rows without writing or paying anything.
After a later drain on the same writable, all queued ledger rows
precede the resumed model rows. No subsequent call crosses the
high-water mark under this service. The normal EOF follows payment of
both outstanding models, and all totals fulfill only at or after EOF.

- TLA tree/l4/flight-wire/FlightCaptureRootPressure.tla#Transport checks
  each offered and retained lane against the exact produced FIFO word
  for that lane, debt, the stopped prefix, ledger priority, and close.
- TLA tree/l4/flight-wire/FlightCaptureRootPressure.tla#Client checks
  retained ledger ownership, the root handle partition, and the focused
  role's readiness and value on the dispatched prefix. Demand and
  read availability use the pressure driver even while detached.
- TLA tree/l4/flight-wire/FlightCaptureRootPressure.tla#PressureService
  checks completion and service under finite fair progress.

## Sources

LLP 0112 B12 gives the first walk and graph correspondence, and B13
gives the pinned direct write, payment, detach and drain rules. LLP 0192
B1 gives the row dictionary and the focused role projection. LLP 0100
gives the newline scanner's byte partition argument. Appending direct
aliases only repeats references already buffered in the root unit, so
only row 0 changes. The still-short ledger and other model rows all fit
together into less than 1024 bytes. Under the stated host service this
leaves the first direct root as the only sampled pressure point.

## Invariants

- INV-CAPROOTPRESSURE-TRANSPORT — TLA tree/l4/flight-wire/FlightCaptureRootPressure.tla#Transport
- INV-CAPROOTPRESSURE-CLIENT — TLA tree/l4/flight-wire/FlightCaptureRootPressure.tla#Client

## Model

The producer and client reductions reuse the exact row keys and graph
of `FlightCaptureFamily`, not its accepting flush or accepting-wire
invariant. At pressure, the staged ledger and capture model plus the
direct root are offered atomically. All result rows are retained, even
if their ledger has already been offered. The attached phase after drain
can offer whole remaining queued lanes without stopping again.
`PressureClose` needs attachment and zero debt. This separates accepted
bytes, paid models and clean EOF. The model permits postponing an
enabled flush and interleaving work before resumed service. The host
does not need to realize every abstract schedule.

Only complete dispatched rows are delivery states. The fixed padding
does not create new role IDs or different demand, so a failing padded
position projects to the same ID's original representative. The
native runs still check identities and successful callback values at
all positions before projecting the trace. Fairness of progress
suffices because each nonstuttering action permanently advances a
finite frontier, including the one drain. No relative callback order
is certified.

The safety profile checks `Transport` and `Client` over 72
layout, write-vector and focal-slot choices. The detached phase of
`Transport` requires two paid models and the debt equation leaves
exactly two outstanding. The ledger and model suffix equations also
cover retries while detached. `Client` reuses `Graph`, `Roles` and
`Ready` from LLP 0192, including a waiting Promise before its retained
result arrives and a waiting total after all rows but before EOF.
The alternate profile checks `PressureService` with drain in the
progress disjunction. The debt can be paid after that one drain, and
EOF still needs full receipt.

## Rulings

Bounded producer and observed-role evidence for these two widened
authors under this direct-root, single-stop service. It is independent
of the accepting-word ruling. This is an evidence slice of B13, not an
exhaustion of healthy Node writable outcomes. In particular it does not
cover a stop in a ledger row, a staging overflow, repeated sampled
stops, arbitrary high-water marks or arbitrary buffered service. Explicit configuration
still supplies abstract queue evidence for those shapes, not native
reachability. Larger ID widths, other authors, nonordinary data,
renderer demand, and abnormal or failed transports remain outside this
check.

## Verification and completion

This section owns the current `capture-family-source` recipe with the
trailing `pressure` argument.

The source adapter runs the original and read-only probed pinned
production bundles, comparing host write results, chunks, task events,
dispatched rows, handle identities and callbacks. It checks each
flush's retained suffix and debt. Both variants use actual Writable
return values and a deferred callback, not fabricated write results.
Each layout and write vector has an early pipe (both retries ran while
detached, in order `p1,p2`) and late pipe (both results were queued
when the stop occurred, in order `p2,p1`). After normal host finish
the bytewise replay uses the ordinary Node reader and signals EOF
only after the last byte. Already registered totals must remain pending
before that signal. In `00,01,10,11` order A offers 2571, 2594, 2609,
2632 bytes and B offers 2587, 2610, 2625, 2648 bytes.

Everystate 0.4.7 exhausted 184,878 distinct states, 520,075 generated
from 72 initial states, in each of the safety and temporal runs. The
four registered model mutants detect paid ledger debt, paying result
rows past the stop, a foreign bit in a total, and missing drain.
Run the safety and alternate configs explicitly.

```sh
react-tla check --only FlightCaptureRootPressure --only FlightCaptureRootPressure.alt
```
The pressure checker ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/capture/capture-pressure.sh`)
keeps all The configured model checks and reaches two exact-model witnesses.
`NoRetainedResults` fails with two results retained after their ledger
has been offered, and `NoDetachedRetry` fails with new ledger and
model rows queued while detached.
Run the pinned-source adapter with the verified `.react` directory,
a new report directory and the local Everystate 0.4.7 executable.

```sh
pnpm flight capture-family-source --mode production -- \
  <verified-.react-dir> <new-report-dir> <native-everystate> pressure
```

See [capture evidence](0188-flight-dense-promise-alias.explainer.md#historical-source-replay) for the earlier pin.
`Flight case: capture-family-source`.

The 16 native sessions give 144 focused conformance traces.
The observation controls reject paid ledger debt, a lost model suffix,
a wrong creator, a detached alias, a wrong total, total service before
EOF, and resumption without drain.
