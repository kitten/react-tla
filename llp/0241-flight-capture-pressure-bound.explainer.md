# Flight ordinary capture families under bounded Node pressure

**Type:** Explainer
**Status:** Draft
**Systems:** Flight webpack Node production, bit ledger, healthy Node writable

## Intent and status

Propose one checked bound for the producer and observed-role obligations of
LLP 0112 B13. LLP 0192 checks the accepting capture roles, LLP 0193 checks
one direct root stop. The configured model checks the abstract transport. This bound
joins the capture roles to repeated stops in either lane, including
native stops caused by staging, without treating a Node write as a row
dispatch.

## Behaviour

### B1: Offer any healthy prefix of either lane and resume

Use the pinned production public APIs, native Promises, one bit ledger,
empty maps, normal EOF, allocation and healthy FIFO premises in LLP 0112
B12–B13. Admit these two authored roots.

- One LLP 0192 layout A with the LLP 0193 padding of 400 direct aliases
  of its first Promise. There are 408 positions, two Promises and three
  captures.
- Concatenate exactly 256 groups alternating LLP 0192 layouts A and B,
  starting with A. Each group owns two fresh Promises and three fresh
  captures, constructed in group order with the same ledger. There are
  2304 positions, 512 Promises and 768 captures. There is one shared root,
  not a stream or nesting of 256 subsidiary roots. Largest ID is 2049.

Each Promise independently fulfills with the short string or with the
fresh element whose synchronous function writes the bit twice and
returns the same string. The proposed bound covers successful settlement, batching, attachment
and healthy pressure schedules with FIFO byte delivery and finite fair
service. The configured model exhausts projected local schedules.
The full native workload and byte-view transfer are separate premises. Direct root
aliases and the capture wrappers must resolve to the same handles for
the same owner. Distinct owner and total IDs must stay distinct. For
each group, the three total values in capture call order are
`(w1,w1,w2)`. Once registered, root readiness needs the root row and its
indirections but not EOF, Promise readiness needs the owner's result,
and totals need EOF.

- TLA tree/l4/flight-wire/FlightCapturePressureRoles.tla#BoundTransport
  checks exact projected production, FIFO suffixes, debt, ledger
  prerequisites, and complete close.
- TLA tree/l4/flight-wire/FlightCapturePressureRoles.tla#BoundClient
  checks graph installation and owner identity, readiness and values
  at the dispatched prefix. Demand and read availability use the
  bounded driver even while the transport is stopped.
- TLA tree/l4/flight-wire/FlightCapturePressureRoles.tla#BoundNoPostClose
  prohibits changing the offered word after close.
- TLA tree/l4/flight-wire/FlightCapturePressureRoles.tla#BoundService
  checks eventual EOF and observed-role service under fair progress.

## Sources

LLP 0112 B12 gives the deterministic allocation and row dictionary.
The large author gives the same discovery rules per group, with a
single `K`, `Q[0]`, `F0` and root model. Its 2260-unit `F0` and
17878-unit root take the direct path. Its short declarations and
reuse rows cross multiple 4096-byte views even before results. The
short results can run into the end of a view at the four-byte pear.
The small root isolates the direct stop without requiring a full view.
LLP 0112 B13 supplies the pinned staging, ledger return, model break,
drain and close correspondence. LLP 0100 gives complete-line receipt at
LF across byte partitions.

The native source oracle derives complete rows from the authored
slots, not from the emitted word. It checks produced and retained
queues and debt at batch and flush boundaries. It derives the host
chunks from UTF-8 character boundaries and the view size, and compares
actual bytes, direct versus byte-view writes and the sticky per-row
sample against the real Writable return values. It checks detach,
reattach, ignored tail writes and finish. Probe and original agree on
host writes, drains, task hook events and bytes. Both public readers
check every slot, including aliases and totals across groups. One
uses host chunks and the other uses bytewise delivery and read-only
ID stamps. Totals are registered before EOF and must remain pending.

## Invariants

- INV-CAPPRESSUREROLES-TRANSPORT — TLA tree/l4/flight-wire/FlightCapturePressureRoles.tla#BoundTransport
- INV-CAPPRESSUREROLES-CLIENT — TLA tree/l4/flight-wire/FlightCapturePressureRoles.tla#BoundClient

## Model

**Transport projection.** The configured model checks row and byte conservation,
ledger priority, sticky false, no post-close output and eventual close
at its small abstract parameters. Its byte array is not a checked
4096-byte instance. For the native view, join the accepted writes in a
flush, including the final ignored write. Each completed short-row
handoff either stages the whole row or puts a whole-character prefix
in the old view and the suffix in a fresh one. A direct handoff first
offers the view, then the whole row. In both cases the accepted prefix
plus the staged tail equals the whole handed prefix. The final write
empties the tail even on a ledger early return. A false never rolls
back accepted bytes or splits the *handed* row. At exit the remaining
queues are their prior suffixes, ledger never pays debt, and only paid
models leave debt. The next flush starts with an empty view and drains
the new ledger head before any model. These source steps explain a proposed projection from actual view
writes to the abstract row-prefix model. The source oracle checks the
projection with the actual view at the six schedules below. The
correspondence for all view crossings remains open. This is not a homomorphism from actual byte lengths to explicit configuration's
3- and 4-byte view sizes.

**Role projection.** Select the group containing the observed slot.
Keep its rows and the shared type, root unit, root edge and root model.
Rename IDs by their discovery roles. Restrict the root edge to that
group's targets and the root model to that group's positions, dropping
padding. The root edge occurs after the first reuse unit's rows for
group one, and before either reuse unit's rows for every later group.
The projected declarations retain their local order. A projected
retry batch contains the selected owners in FIFO order or disappears.
No selected total reaches another group's unit. The only shared unit
is root 0, which is a creator, not a descendant or reference target
of a capture. Duplicate slot registrations don't alter reachability,
the root identity partition, or another observation. Every pair in
different groups has different allocated IDs, so cannot alias under the
pinned client's per-ID handle lookup. The source oracle also checks the
full identity partition, not just the selected group's local vector.

In any attached flush, project the handed rows to these local lanes.
The result is a prefix of their ledger-first concatenation. A sampled
false in a foreign row can end this prefix just as one in a kept row
can. If the projected prefix is empty, erase the flush and its drain
as a delay, without moving any batch, dispatch or EOF past an offered
row. An attached no-op drain after an ignored tail also erases. A
nonempty stop projects to `Offer` followed later by `Drain`, with no
restriction on how many such episodes occur. A successful complete
offer may be followed later by `BoundClose`. Local zero debt does not
force an early EOF while other groups are still running. The proposed service transfer would preserve this model's finite
progress premises under healthy host service: each sampled stop hands
over a new global row, partial byte receipts erase until LF, and close
and EOF do not move ahead of local debt or dispatch. The native schedules
below test selected cuts of that transfer.

The model checks all local schedules of that projection from 104
initial states, including both root-edge positions for layout A, the
early root edge for B, all four write vectors per layout and each
focal slot. There is no claim that every model stop can be generated
by the native view at that exact projected row. Every genuine step
advances a finite frontier (each drain follows a new offered prefix),
so weak fairness of progress suffices for service.

Both `FlightCapturePressureRoles.cfg` and
`FlightCapturePressureRoles.alt.cfg` check `BoundTransport` and
`BoundClient`. A prefix ending in the ledger lane can leave models and
ledger rows queued without paying a model. A detached retry can add
ledger and model rows after the root has paid. A stop at the final
payment can leave zero debt with close still disabled. In the last
case the next drain makes close enabled. These three states are
reachable in the positive graph. `BoundClient` reuses the capture
family's graph, full local handle vector and focused value and
enabledness tests. The alternate profile checks `BoundNoPostClose`
on all transitions out of closed states, including later dispatch,
demand and EOF, and `BoundService` under weak fairness.

The accepted-byte argument specifies what a transport rewrite would
need to preserve. The offered bytes, removed rows, debt and attachment
must agree at every flush exit, including ignored tail writes and the
drain after the final sampled false. A rewrite can agree on the
eventual word while retaining an already handed row or paying it
twice. The explicit configuration controls exercise such errors at their own abstract
bounds. A native rewrite equivalence claim needs a relation that also
preserves the actual view, sticky sample and resume events for every
admitted run.

## Rulings

**Proposed checked-bound ruling.** Accept this one B13 bounded pressure row for
the two authors above, all independent bit assignments and successful
schedules projected as specified. The native cases supplement rather
than replace the exhaustive role check, the explicit configuration transport checks, and
the source correspondence. This is not a cutoff for other capture
counts or root shapes. It does not extend B13 to other trust, error,
allocation, environment, ledger or demand profiles.

The adapter does not exhibit a false-then-true pair inside a single
direct row. On the tested Node 24.22.3 Writable, a synchronous callback
reduces buffered length to zero before the return test, which expressly
returns true at zero. With a held callback, the next same-stack write
only increases the buffered byte length. The adapter never releases it
from a host write or fabricates a return. The sticky-first-false
obligation is checked by explicit configuration and its last-result mutant. The observed
native direct calls include true/false and false/false, and the role
model takes the resulting sampled stop without assuming which host
call failed.

## Verification and completion

Everystate 0.4.7 generated 6,887,894 states and exhausted 1,401,240
distinct states in each of the joined safety and temporal runs. The
controls for bypassing the retained ledger, paying ledger debt,
exposing totals before EOF, appending a row after close and suppressing
drain fail the corresponding checks. The existing explicit configuration main and alternate checks and their seven
controls also pass their declared expectations. Explicit configuration main generated
534 states (412 distinct), and alternate generated 4991 (3385 distinct).

| Native case | Bytes | Rows | Writes | Drains | Ledger stops | Model stops |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Small early | 2571 | 14 | 3 | 1 | 0 | 1 |
| Serial early | 60625 | 3204 | 18 | 10 | 8 | 2 |
| Serial late | 60631 | 3204 | 18 | 10 | 8 | 2 |
| Partial view | 60627 | 3204 | 18 | 9 | 7 | 2 |
| Last payment | 51144 | 2564 | 13 | 9 | 5 | 3 |
| Accepting | 60625 | 3204 | 13 | 0 | 0 | 0 |

Serial early settles in two batches while stopped. Serial late has
results queued before pipe and stops repeatedly in the ledger lane,
including at the direct `F0`. Partial view samples false on a
4094-byte view rather than splitting the pear. Last payment observes
both an ignored-tail false with an attached no-op drain and a later
sampled stop that pays the final model. An empty flush on the next
drain closes. No return or drain was injected. The runs used Node 24.22.3, React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, and these production bundle
SHA-256 hashes.

- Server `4efafce0e79b820c42df284119c95118f525ee57735ddfdcdd34d0b8fd2cf5dc`
- Client `a0293199f0e02edb1d37e621518cfdad1a90bf83a6521d3c9a4b54ebb5c5b076`

Run the native source adapter with the verified `.react` directory and
a new report directory.

```sh
pnpm flight capture-pressure-source --mode production -- \
  <verified-.react-dir> <new-report-dir>
```

The adapter records the Node version, source pin, bundle hashes,
per-session writes and complete words. See [capture evidence](0188-flight-dense-promise-alias.explainer.md#historical-source-replay) for the earlier pin.

`Flight case: capture-pressure-source`. The role profiles and explicit configuration checker run separately.

```sh
react-tla check --only FlightCapturePressureRoles --only FlightCapturePressureRoles.alt
```

Source checkout only.

```sh
pnpm flight capture-pressure -- <new-transport-report-dir>
```
