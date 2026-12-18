# Owed completion for the audited Ordinary Rejecting X program

**Type:** Explainer
**Status:** Draft
**Systems:** Pinned webpack Node main production Flight, React f732f2ad70f3, Node v24.12.0 writable source

## Intent and status

Join the receipt and observation boundaries of LLPs 0140 and 0141 at
the finite program of LLP 0138 B1–B6. The check follows both
source-derived late-pipe failure word orders through post-EOF delivery. Late-pipe failure's differing observation is an
expected model outcome and remains one exact counted FAIL.

## Behaviour

### B1: Derive the finite domain

Prose-only. Use the LLP 0138 B1 author: an Ordinary Rejecting repeatable X
with one string of 1360 euro signs, then `null`, then an ordinary reason
with fixed digest. The one-field root exposes the shared X handle.
The writable is plain, uncorked and byte-mode with a fixed high-water
mark in 0 through 4094 and the asynchronous successful FIFO sink of
LLP 0137 B5. The source argument in LLP 0138 B2–B5 gives these accepted
words for prompt pipe and pipe after E has been queued:

| Pipe | Accepted word | Items owed at E |
|---|---|---|
| Prompt | X, root, string, null, E | 0 |
| Late | X, root, string, E, null | 1 |

The model starts at the first-pass queues, projects flushes onto these
source-derived word prefixes and allows FIFO row dispatch as the prefix
grows. It abstracts away byte partitions, the exact prompt flush
grouping and the timings of writes and promise jobs. These
interleavings need no concrete witnesses for the check, which must
hold for the whole projection. Every model flush is a base
LLP 0136 flush.

The program makes two no-argument calls on A and one on B after normal
EOF. The per-reader order is fixed. The model allows any interleaving
with B's call. Each call uses a direct `then` with two returning
recorders, a specialization of LLP 0141 B10 that observes the same
outcomes as LLP 0138 B6. This adds source-derived observation
instrumentation to the archived demand program. The check has no
pending registrations or native assimilation jobs.

### B2: Preserve the complete observation

TLA tree/l4/flight-wire/FlightRejectingXOwed.tla#AuditedObservations

Store the observation from the chunk bound by each call. With the
post-EOF demand, every returned chunk is settled or is a successfully
initialized scalar recipe. LLP 0141 B3 and B8 give the matching
callback synchronously, so the check records it in the call action.
No source effects can interleave with these returning recorders.

| Site | Prompt | Late |
|---|---|---|
| A1 | String, done false | String, done false |
| A2 | Null, done false | Rejected with the ordinary reason |
| B1 | String, done false | String, done false |

Retain all three results by site as required by post-rejection service and R-094.
The program ends at these three calls. In the late case the null is
appended to storage after E, beyond the observed sites. Surplus-read failure's exact
surplus-call failure remains a separate counted FAIL with its full
observation. The finite late-pipe failure projection supplies no bound for the
Surplus-read failure program or for other programs.

### B3: Service and the final-empty boundary

TLA tree/l4/flight-wire/FlightRejectingXOwed.tla#DispatchBoundary
TLA tree/l4/flight-wire/FlightRejectingXOwed.tla#IssuedDelivery
TLA tree/l4/flight-wire/FlightRejectingXOwed.tla#ProgramCompletes

- The authored generator settles each step and the host runs its
  reactions. The first pass flushes in prompt mode. For late pipe,
  the authored pipe call takes place after E queues. With a
  destination attached, the host runs any scheduled flush. When the
  late pipe flush stops on the string, successful FIFO sink
  completions produce drain and a second flush. LLP 0138 B3–B5
  derives these routes from the pinned source and LLP 0137 B5.
- Under LLP 0135's host delivery premise, the bytes and normal end
  reach the client. LLP 0100 B1 supplies dispatch of complete rows:
  every row of each audited word has a nonempty payload or a later
  nonempty input. In particular the owed null is a nonempty model
  row. The boundary therefore requires every row dispatched and the
  owed null present in storage.
- The designated application program executes the finite calls it
  promised to make after EOF. That progress is an application premise.
  LLP 0140 has no reader-demand fairness. LLP 0141 supplies matching
  direct delivery on these settled scalar sites with returning
  recorders. EOF supplies neither application demand nor an outcome.

Each service action consumes a finite obligation. The source routes
above rule out perpetual stalling at each enabled milestone under
the stated host and program premises. Weak fairness expresses this
in the projection. The check separately requires receipt, delivery
of every issued site, and execution of the entire designated program.

A separate abstract control uses LLP 0140's `DispatchServed`, leaving
the final owed row undispatched at EOF. E still settles the issued
sites and all three notifications still occur. The control
demonstrates that issued-site delivery and even completion of this
program can coexist with a residual. It has no concrete
final-empty producer witness. A concrete extension needs an audited
legal author and flush schedule with an empty row owed at E, and,
for full dispatch, a source-derived nonempty successor input or
another demonstrated dispatch route. Host drain and normal EOF alone
provide neither. LLP 0140 B6 supplies the conditional receipt and
settlement result for that case.

## Sources

- LLP 0138 B1–B6, including the archived React and Node source
  citations, derives the two whole accepted words and the demand.
- LLP 0135 B6 and LLP 0137 B5 give the host and drain premises.
  LLP 0100 B1 provides FIFO row dispatch and the empty-row boundary.
- LLP 0139 B5, LLP 0140 B5–B6 and LLP 0141 B3, B8 and B10
  connect controller storage, settlement and direct notification.

## Invariants

`AuditedObservations` in B2 checks the matching delivered outcome
and the exact number of notifications for each reader's issued sites.

## Model

`FlightRejectingXOwed` extends the receipt model. Its main
configuration includes both pipe times of B1. Its alternate
configuration checks only late pipe with the abstract residual of B3.
Both use two items, two calls on A, one on B and free host results.
After the modeled end step enables calls, the first call of either
reader exercises `IssuedDelivery`. The call action records delivery
inline, so that property checks persistence of the issued delivery
within the projection. The registered faults strand the owed row,
omit delivery, remove program progress or grant final dispatch to
the empty control.

## Rulings

the surplus-read and late-pipe failures retain their exact counted FAILs. This is bounded finite verification
evidence for review, with no general cutoff or proposed waiver.

## Verification and completion

Offline Everystate 0.4.7 exhausted 68 distinct states in the main
profile and 20 in the residual control. The targeted runner caught
all five registered faults. The reference and pairing checks passed.
At archive commit `b33873e4` the model command is the same and the
reference and pairing scripts are `pnpm check:llp-refs` and
`pnpm check:pairing`.

```sh
pnpm check --only FlightRejectingXOwed --only FlightRejectingXOwed.alt --workers 1
```

Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.
