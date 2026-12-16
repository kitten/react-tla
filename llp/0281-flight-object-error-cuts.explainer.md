# Completed reads at two object-stream producer error cuts

**Type:** Explainer
**Status:** Draft
**Systems:** Flight webpack Node object-stream reader and native default controller
**Date:** 2026-12-11

## Intent and status

For coverage matrix row 66, compare the two committed ordinary producer-error
cuts under one serial consumer program. The fixed authored stream enqueues
`{part: 'first'}` and `{part: 'second'}`, then errors with
`Error('Authored producer stopped')`. The server error callback returns
`ordered-terminal-application-error`. The independent root tail holds Node EOF
until its separate release. The archived comparisons fix the binding
(React `f732f2ad70f3` or release 19.3.1) and the mode within each pair.

## Behaviour

### B1: Producer error freezes the consumed cut and survives EOF

After both successful ready item effects, the Flight E effect passes the
decoded producer error to the native default controller. The controller clears
its unread queue, stores that error, and rejects any pending read with it.
Earlier fulfilled reads persist. The Flight terminal latch already guards
the controller when response close supplies the connection-end error to the
initialized stream chunk. Native storage stays associated with the errored
stream through EOF.

TLA tree/l4/flight-object-error/FlightObjectError.tla#StoredError

### B2: Read through rejection, then read once after EOF

Use one default reader. Issue the first read before the first publication.
Await each read before issuing the next. Continue after each item to the
first producer rejection. Once that rejection and Node EOF have both been
observed, issue one more read and await it. The first rejection may settle a
pending read before EOF or come from a fresh read of the already errored
stream after EOF. The designated repeat read invokes the errored-state branch
and receives the same stored native error object within that run. Compare
every result in call order, including both rejections. Across responses,
compare the producer error provenance and digest, with diagnostic assertions
appropriate to the fixed mode. Object identity is an intra-run retention fact.

TLA tree/l4/flight-object-error/FlightObjectError.tla#ReadHistory

### B3: Successful close followed by local cancel has its own program

The committed `stream-cancel` branch reads the first item, leaves the
second queued through successful close and EOF, awaits local reader cancel,
then reads done with undefined value. Native cancellation closes the stream
and clears the queue. The Flight stream supplies no underlying cancel hook.
Its serviced reads are the first item and done, alongside its separate
successful cancel operation.

prose-only

## Sources

- [LLP 0094 B1–B4 and verification](0094-flight-ordered-terminal.explainer.md)
  gives the pinned enqueue, terminal and EOF correspondence. The
  [committed driver](../harness/flight/flight-ordered-terminal.mjs) from
  `1898f5c1`, as present at `dd0c8a86`, supplies both branches and the cancel
  control. Both error scenarios take the same producer branch. The first read
  precedes producer step 0. The second read precedes step 1 in
  `stream-error`. In `stream-queued-error` it waits until step 2, tail release
  and EOF. The ready record items leave no waiting dependency at E dispatch.
- [LLP 0108 source ledger](0108-flight-lifecycle.explainer.md#sources) limits
  EOF silence to complete admitted sites. At the pin, E dispatch creates the
  mode-appropriate error and routes it to the installed controller. Flight
  close calls `reportGlobalError`, whose sweep can call the same controller
  with the end error. The closed guard in `startReadableStream` returns
  before any second native effect.
  `Source packages/react-client/src/ReactFlightClient.js:4259@f732f2ad70f3`
  `Source packages/react-client/src/ReactFlightClient.js:3980@f732f2ad70f3`
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
  `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`
- The local Node v24.22.3 implementation
  `lib/internal/webstreams/readablestream.js` supplies the native step.
  `readableStreamDefaultControllerError` resets the queue and calls
  `readableStreamError`. That operation sets state to errored, stores the
  incoming error reference and passes it to pending default read requests.
  Each later `readableStreamDefaultReaderRead` in the errored state passes
  `storedError` to its new request's error callback. The read leaves that
  reference in place, so two successive post-EOF calls on the queued-error
  branch both reject with it. The driver's rejection predicate checks
  Error type, digest and mode-dependent message, while same-object retention
  follows from the native implementation.
- [LLP 0262 B4](0262-flight-transport-envelope.explainer.md#b4-compare-runs-that-complete-the-same-consumer-program)
  supplies the completed-program comparison rule. Its envelope stops at
  the first terminal. B2 defines the additional obligation for this check.

## Invariants

The checked safety properties are B1's native storage and consumed-cut
certificate and B2's read-history certificate.

## Model

Begin with the installed reader's first read pending and collapse ready item
dispatch into publication. Each publication settles a pending read or
appends to the FIFO queue. Read consumes the queue head, waits when empty
and readable, or rejects from stored error. Error application records the
consumed count, clears the queue and services any pending read in the same
step. EOF follows the effect in this ready-item case. The model retains
EOF timing on settlements as cut evidence. The history predicate checks
the count, successful prefix, producer-error tokens, and the after-EOF
bit on the second rejection. The standalone exclusions additionally
select the pending and queued cuts. The model represents the stored
reference by its producer owner within the run. The two witness traces
start from the same initial state and use the same program transitions.

## Rulings

The model admits both cuts as schedules of B2. The table distinguishes
committed observations from the source-derived extension. Here `E` is the rejection with the certified
producer digest and `item` means a fulfilled read with `done: false`.

| Committed scenario | Schedule at the producer error effect | Every B2 read in call order |
| --- | --- | --- |
| `stream-error` | Both items have fulfilled pending reads. Read 3 is pending at E. Await its rejection, then release the tail and await EOF. | first item, second item, E before EOF, E after EOF. All four checked by the committed driver. |
| `stream-queued-error` | Only the first item has fulfilled a read. The second is queued at E and discarded. Tail release and EOF precede read 2. | first item, E after EOF, E after EOF. The first two are checked by the committed driver. The third is source-derived by B1–B2. |

The two completed read sequences differ at read 2 (second item versus
producer rejection) and in length (four versus three). The original
queued-error branch alone still owes the designated repeat read. The
source-derived extension supplies that read for the comparison.

**R-094 source and abstract disposition.** The two cuts preserve
different consumed prefixes under the same modeled serial program.
The existing queued-error archive ends before B2's final read, so
it supplies no second completed concrete run. The repeat rejection
is derived from the retained native error state. The full modeled
histories remain distinct, and this evidence adds no counted failure
or allowance. Post-close cancellation has its own program.

## Verification and completion

Run `pnpm flight object-error -- <new-report-directory>` with
Everystate 0.4.7. The main check explored all 35 reachable states.
`NoPendingRejectionCut` and `NoQueuedErrorCut` are negated reachability
goals. Each fails at its designated complete history. The named faults
replace the stored error at EOF (`StoredError`), allow the repeat before
EOF, return done on repeat, or omit the first rejection (each
`ReadHistory`). Verification uses the finite model and committed source
evidence.
