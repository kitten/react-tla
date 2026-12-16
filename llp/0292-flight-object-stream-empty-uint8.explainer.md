# Direct empty Uint8Array items in a successful Flight object stream

**Type:** Explainer
**Status:** Draft
**Systems:** Pinned Flight webpack Node object-stream framing and default reader
**Date:** 2026-12-12

## Intent and status

Bounded evidence for one already installed object-stream handle, one
Blob-dependent head, and one direct empty Uint8Array. A nonfinal empty
item has one ready direct nonempty same-handle successor before local C.
A final empty item has local C as its successor. Both cases assume complete
input and a reader that drains in order. Live demand starts with the head
read pending. Retained demand starts after normal transport EOF.

## Behaviour

### B1: Successor input dispatches one direct item and stays available to its own row

TLA tree/l4/flight-wire/FlightObjectStreamEmptyUint8.tla#RegistrationAndCursor

The successful object-stream producer uses the stream task ID for
`emitChunk`. Its Uint8Array case emits tag `o`. The length header for an
empty view is `id:o0,`. The installed handle supplies the role: `resolveBuffer`
calls its controller's `enqueueValue` once. The separate buffer-chunk
publication branch serves ordinary IDs. Owned definitions are outside this
check, even when the definition uses the same binary tag.

At a slice ending at the comma, `ROW_LENGTH` selects
`ROW_CHUNK_BY_LENGTH` and the loop exits. With successor input available,
the length branch computes `lastIdx = i`, makes a zero-length Uint8Array,
and dispatches through the `o` case. It resets to `ROW_ID` with
`i = lastIdx`. The byte that made progress possible is still the first
byte of the successor row. The successor effect is a further item or the
local C, according to the placement.

### B2: FIFO enqueue and local close determine the drained read sequence

TLA tree/l4/flight-wire/FlightObjectStreamEmptyUint8.tla#FifoDrain
TLA tree/l4/flight-wire/FlightObjectStreamEmptyUint8.tla#Drains

When the head has already cleared the tail, direct values enqueue in
dispatch order. With the head still waiting, `enqueueValue` attaches each
direct enqueue to that tail in dispatch order. Neither direct item
replaces the tail. C latches close and either closes immediately or
attaches close after the enqueues on the same tail. This slice has no
later same-handle item after C. The head enqueues first, then the empty
Uint8Array and the nonempty item if present. The next read after those
values reports done with undefined. Transport EOF is separate from local
C and reads can drain queued values after EOF.

### B3: Each modeled placement and demand regime completes

TLA tree/l4/flight-wire/FlightObjectStreamEmptyUint8.tla#ExcludeWitness

Completion includes normal EOF and the full drain through done.
Excluding completion in any one of the four placement and demand
combinations yields a reachable counterexample in the model.

## Sources

- Archived React object at `f732f2ad70f3`. On the producer side,
  `serializeReadableStream` uses the same task for the object items and C.
  See `Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6518@f732f2ad70f3`.
- On the consumer side, R installs the object handle. The checked chain
  is `Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:5880@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6084@f732f2ad70f3`.
  The enqueue and close branches are
  `Source packages/react-client/src/ReactFlightClient.js:3996@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4044@f732f2ad70f3`.
- [LLP 0101](0101-flight-ordered-completion.explainer.md#verification-and-completion)
  names the sealed historical report. Its
  [driver](../harness/flight/flight-ordered-completion.mjs#L191) checks the head,
  an empty Uint8Array with `done: false`, and then `done: true` with
  undefined. The stream driver issues one live read before EOF. Its
  subsequent reads run after EOF in both demand profiles.

## Invariants

`RegistrationAndCursor` checks the comma, the one empty registration,
and the successor cursor. `FifoDrain` checks effect and read prefixes
and the retained-demand gate. Its EOF implication checks C
receipt. The separate `End` action also requires head readiness.

## Model

Start with the head registered and its wake outstanding. The cursor is
relative to the successor row. Dispatch uses the availability of its
first byte, and the next parser action consumes it and projects the rest
of that row into a single registration. The split between these actions
is an abstract parser boundary within the same input service. It does
not designate a JavaScript callback or a yield between parser iterations.
The model varies head readiness, effect service and serial reader calls.
EOF requires local C receipt and head input readiness. Effect service
can drain after EOF. Weak fairness on finite forward progress supplies
completion under these premises.

## Rulings

The source comparison is conditional on the successful handle and
successor premises. The historical capture supports the C-followed
drain with the Blob outline arriving after C. Its live checkpoints
measure settlement of the head read. The nonfinal placement, additional
wake cuts and second read already pending at the comma are model cases.
Concrete reachability and service at those cuts remain open.

## Verification and completion

At local base `0d0878c7`, the read-only archive check matched the
`SHA256SUMS` digest in LLP 0101 and verified its entries. The archived
driver at provenance commit `139ec0ce8` matched `INPUT-SHA256SUMS`.
The pinned production and development JSON and exit records show 24
successful C-followed replays across two capacities, three partitions
and both demand regimes. The same-handle projection is R, head model,
zero-size `o`, C. Across both capacities, C starts at the empty row's
end, offset 4367 in production and 4387 in development. The later Blob
outline wakes the live head read. The live head is unsettled at both
the comma and C checkpoints. These are archived observations.

Run `pnpm check --only FlightObjectStreamEmptyUint8 --workers 1`
with lock-matched Everystate 0.4.7. The model explored 221 reachable
states. The named controls detected comma dispatch, trigger consumption,
duplicate registration, head overtaking, done before drain and removal of
fair progress. Four exclusion controls witnessed completed runs. Run
`pnpm check llp-refs` and `pnpm check pairing`
for the references.
