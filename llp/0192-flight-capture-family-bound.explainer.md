# Flight dense Promise capture family at a finite bound

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node production, bit ledger, ordinary model wire
**Date:** 2026-12-11

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open under Q67–Q69.

Give Q69 model and pinned-source evidence for a finite slice of the
multi-capture producer and observed-role row of LLP 0112 B12. This is
separate from the exact one-capture B9 and B10 cases checked in B15 and from B13 pressure.

## Behaviour

### B1: Exhaust two overlapping three-capture authors

Use LLP 0112 B12's upstream pin, experimental non-profiling webpack
Node production path, one bit ledger, empty maps, native Promises, normal
close, non-reentrant FIFO service and staging condition. In both layouts
`d1` and `d2` capture `p1`, and `d3` captures `p2`. Each `ti` is the
total for `di`. The capture calls are made in order 1, 2, 3, outside
render. Each Promise fulfills successfully once with the short B12
string or a fresh keyless and refless element of a synchronous server
function that writes the same bit twice and returns that string. The
two write choices are independent. There is one root registration and
one successful fulfillment registration per root position.

| Layout | Authored dense root | Fresh capture model | Promise owners in authored order | Totals in capture order | Reuse units in discovery order |
| --- | --- | --- | --- | --- | --- |
| A | `[d1,d2,p1,p2,d3,t1,t2,t3]` | `d1 → 3` | `4,7` | `2,5,8` | `6,9` |
| B | `[t2,p2,d3,t1,d2,d1,p1,p2,t3,t2]` | `d2 → 7` | `8,3` | `6,2,4` | `5,9` |

B distinguishes capture call order from discovery of the wrapper and
declaration of its total. It also discovers the directly authored
Promise first, repeats a total and buffers two different root references.
In both layouts a total on the fresh capture reaches the first
Promise unit by a creator/child edge if it writes. The overlapping reuse
capture reaches that same Promise by an `F` edge, even if the target is
only a placeholder. The third total reaches the other Promise by a
different `F` edge. With independent bits, the total vector in capture
order is `(w1,w1,w2)`, gated on EOF. The mixed cases distinguish a lost
child, a misdirected reuse edge and a write leaking between owners.

- TLA tree/l4/flight-wire/FlightCaptureFamily.tla#Wire checks allocation
  roles, unique row keys, model reservation and payment, FIFO in both
  lanes, ledger ahead of models in each flush, and close after the final
  complete offered word.
- TLA tree/l4/flight-wire/FlightCaptureFamily.tla#Graph checks that the
  declared types, totals, units, references and bit rows at each
  dispatched prefix retain the matching ownership and prerequisites.
- TLA tree/l4/flight-wire/FlightCaptureFamily.tla#Roles checks the full
  root handle vector and the focused slot's result against the authored
  identity and write choices. Model exposure, Promise fulfillment and
  ledger EOF are distinct conditions.
- TLA tree/l4/flight-wire/FlightCaptureFamily.tla#Ready checks that a
  registered root needs no EOF or later model, a registered Promise
  slot needs just its result row, and a registered total needs EOF.
- TLA tree/l4/flight-wire/FlightCaptureFamily.tla#Service checks eventual
  clean EOF and service under the stated fair progress assumption.

<a id="b2"></a>
### B2: Follow captures sharing the second Promise across discovery orders

TLA tree/l4/flight-wire/TraceCaptureOverlap.tla#CaptureOwners
TLA tree/l4/flight-wire/TraceCaptureOverlap.tla#RetryOrder

At bd1b10d8245d, assign d1, d2 and d3 to p2, p1 and p2 in that
capture order, using one bit ledger. The two native Promises return
`v0` and `v1`. Each independently resolves directly or via a component
writing the same bit twice. Use these two dense layouts.

- `d1 d2 p1 p2 d3 t1 t2 t3` creates both Promise units under fresh
  captures. The third capture reuses p2. The two tasks have IDs
  7 and 4. The totals in capture order have IDs 2, 5 and 8.
- `p2 t3 d3 d2 d1 p1 t1 t2 t3` discovers p2 directly. Both captures
  of it use reference edges. The two tasks have IDs 7 and 1.
  Totals have IDs 8, 5 and 3. The first and last t3 share a handle.

For each layout, writing choice and retry order, run with and without
800 more p2 slots and with writable high water marks of 65536 and 1.
Wait for root delivery, then the first result, and for the required
drain at each of those stages. Observe each unit, its creator, total
and each retry batch. Compare the full ledger rows, model order,
handle tokens, write returns and drain counts. The stock pair must
agree on bytes, physical writes, drains and decoded answers. Require
each promised value before EOF, each total at close and exactly one
answer per slot. The totals must equal the p2, p1 and p2 write bits.

Removing padding preserves units, original handle tokens, retry
owners and totals on these traces. It changes physical writes. In the
second layout the extra p2 visits also change the root reference list
from `["7"]` to `["7","1"]`. The reduction applies to the reported
projection only. Other pressures, counts, orders and general progress
remain open.

## Sources

- OBSERVED B2, `Source packages/react-server/src/ReactFlightServer.js:1261@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-server/src/ReactFlightServer.js:7967@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-client/src/ReactFlightClient.js:4467@bd1b10d8245d`.

LLP 0112 B9–B12 give the pinned staging, task discovery, creator,
declaration, ledger service and client reduction source correspondence.
LLP 0100 gives newline framing for the byte reader. The source adapter
checks actual production build stamps and checkout HEAD, and records
server and client bundle hashes. It captures both the original and
read-only probed server and compares their hooks and exact bytes. The
probe records actual created units, creator IDs and totals, queued rows,
retry jobs, next ID and debt at batch boundaries, flush samples and
close. The row dictionary uses complete line contents, not just IDs or
tags. The server write component makes two calls but produces just one
bit row per writing Promise.

On replay, the pinned client checks the exact dispatch sequence against
the captured bytes. Read-only identity hooks stamp the actual retained
model and total chunk IDs. Both the original and probed clients must
agree on the complete identity partition, dispatch, callbacks and
values. The adapter separately checks callback timing, including that
already registered Promise callbacks happen before EOF and that total
callbacks do not. Conformance checks one projected trace per focus
position, keeping the complete stamped root handle vector in each.

## Invariants

- INV-CAPFAMILY-WIRE — TLA tree/l4/flight-wire/FlightCaptureFamily.tla#Wire
- INV-CAPFAMILY-GRAPH — TLA tree/l4/flight-wire/FlightCaptureFamily.tla#Graph
- INV-CAPFAMILY-ROLES — TLA tree/l4/flight-wire/FlightCaptureFamily.tla#Roles
- INV-CAPFAMILY-READY — TLA tree/l4/flight-wire/FlightCaptureFamily.tla#Ready

## Model

The two atomic first walks are fixed by B12's source correspondence.
The model starts at one root reservation and installs the walked unit
topology, first ledger queue and two first-pass model rows on
`RootBatch`. Settlement, ping and attachment are separate. A retry batch
consumes the outstanding FIFO pings and appends its ledger and regular
rows to their respective queues. Each flush pays only regular rows.
There is no assumption that a root work batch already flushed when it
finishes, nor that a ping happens at settlement. The model may defer a
flush after attachment and admits arbitrary ordering of reactions to
pre-settled Promises. These are safe overapproximations of Node service,
not claims that every model trace is reachable on the host. Concrete
coalesced pre-settled retries follow discovery order, whereas resolving
both after discovery can reverse it.

The checked delivery state is the **dispatched row prefix** of the
offered word. Every admitted write stages complete newline-framed rows.
An incomplete UTF-8 sequence or incomplete row cannot install a graph
or expose a new model. The proposed parser transfer uses the LLP 0100 cases to compare
complete rows at LF across partitions. Erase partial-row steps and split coalesced
receipts at each dispatch in order. This maps every receipt to
successive `Dispatch` actions without moving EOF ahead of any dispatch.
The projection lets demand and reactions interleave at more points
than the synchronous scanner does, so it need not reconstruct a
concrete partition from every model execution. It checks row-order
effects, not byte-buffer states. The adapter checks concrete bytewise
receipt (including interiors of the four-byte pear) and full coalesced
receipt independently.

The observation projection keeps one arbitrary focal position, chosen in
`Init`, in addition to the full shared root vector. Independent direct
registrations do not alter received rows, reachability, retained role
identity, or anyone else's value or readiness. They may initialize a
retained recipe once, which the projection erases since subsequent
registrations receive the same settled value. Other callbacks do not
register further demand or mutate the response. Thus a violation of an
individual callback's value or readiness projects to its position
without multiplying all callback histories together. The source
replay also registers through all positions in one run, including
the repeated total in B. No claim is made about relative notification
order or arbitrary interdependent demand.

For service, every nonstuttering action advances a finite frontier
permanently. The premise is that continuously available progress
eventually runs, including successful settlement, FIFO work, offered
delivery, normal EOF and serviced demand for the selected role. Weak
fairness of the union of progress actions suffices because enabled
work cannot be postponed by infinitely many other genuine advances.
The safety run imposes no fairness.

The safety profile is `FlightCaptureFamily.cfg`. `Wire` checks
allocation roles, debt, the transmitted lane projections and each
recorded flush boundary. `Graph` compares the dispatched prefix to
the installed type, totals, units and bits, and checks the reached
owner sets and root-reference targets. In a write-vector `10` run,
the reuse edge can be dispatched before the fresh Promise unit.
After the writing retry reaches `QP(1)` and `ZP(1)`, both first-owner
totals can reach the bit and the other total stays false. `Roles`
checks the retained handle vector and the value of the selected slot
when granted. `Ready` checks enabledness for the waiting root and the
selected pending slot. A root-first flush reaches a demanded Promise
slot before its result and a demanded total after full dispatch but
before EOF. The result-row dispatch enables the Promise grant in the
first case and EOF enables the total grant in the second.
`FlightCaptureFamily.alt.cfg` checks `Service` with the same initial
choices and the fair progress premise.

## Rulings

[Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) finite ruling for the B12 producer and observed roles at **these two
authors and four write vectors each**. In `00,01,10,11` order, A emits
171, 194, 209, 232 bytes and B emits 187, 210, 225, 248 bytes.
The root rows are 51 and 63 ASCII units including LF. The row-prefix graph checks the abstract settlement and service
schedules for these profiles. Native coverage consists of the sampled
whole and bytewise delivery runs described above. The general transfer
for concrete partitions remains open. This is eligibility for one bounded producer/observed-role
row, not two rows for two layouts and not a cutoff for all B12 authors.

Other author shapes, capture counts, ID widths, environments, write
patterns, ledger types, nesting, forwarding, renderer demand, abnormal
close and B13 backpressure are not certified by this ruling. The B12
family argument outside the explicit bound stays source-only.

## Verification and completion

`pnpm flight capture-overlap` checks 64 B2 observations under R-129.
Eight controls change a creator, split a handle, lose the third
capture's contribution on both compact and padded roots, change a
retry owner, duplicate a delta, erase the extra root edge or lose a
drain. Each fails the named invariant.

This section owns the current `capture-family-source` recipe for the
ordinary capture family.

Everystate 0.4.7, exhaustive split safety and temporal checks, each
generated 345,676 states and exhausted 139,144 distinct states. There
were 72 initial states covering layout, write vector and focal position.
Every named progress action has nonzero coverage in both checks. The
shared mutants detect paid ledger rows, model before same-flush ledger
rows, wrong reuse ownership, loss of the fresh child, split alias,
foreign-bit leakage, Promise readiness gated on EOF, and missing fair
service, each against its named property. The alternate configuration
is used for the temporal mutant.

Five producer timings per layout/write vector give 40 captured and
replayed sessions: two staggered early-pipe retry orders, pipe after the
first retry, pre-settled late pipe, and both reactions in a batch after
discovery with late pipe. Native `everystate conform` accepts 360
focused projections, comprising all eight positions of each A session
and ten of each B session. It rejects four individually changed
observations at the changed step: detached alias, extra reuse debt,
wrong creator and total served before EOF. Finite conformance is
source correspondence. Temporal service is established at the checked profiles.

Run both checks from a workspace with the same lockfile. Give each check
a separate new report directory and the existing native checker.

```sh
pnpm flight capture-family -- <new-model-report-dir> <native-everystate>
pnpm flight capture-family-source --mode production -- \
  <pinned-.react-dir> <new-source-report-dir> <native-everystate>
```

Use [the historical launcher recipe](0188-flight-dense-promise-alias.explainer.md#historical-source-replay)
with `check-flight-capture-family-source.mjs` for the original pin.
Check LLP refs and pairing using the project scripts.
