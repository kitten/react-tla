# Flight text result ownership at normal Node EOF

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node transport and client (Node webpack)

## Intent and status

Describe the branch classification checked by the focused replays of
plain nonempty authored text at the root and in one native Promise field. At
`f732f2ad70f3334c7631b4cf7da413b0471521ea` neither placement uses a
direct ordinary text result. The one-item object stream is a positive
control for a direct text occurrence, not another ordinary result.
React 19.3.1 is a black-box cross-check.

## Behaviour

### B1: The task's ordinary model owns the result

Prose-only. For a text root, the ordinary model at ID 0 supplies the
result. For a root record with one strong Promise, the root model
publishes the handle and the ordinary model at that handle's task ID
supplies its result. Short text is inline. Long text uses a separate
text definition, which supplies the string, not the public task result.
Neither placement needs another model after the result model.

### B2: The stream text occurrence owns the item, not the handle

Prose-only. A successful object ReadableStream with one nonempty
plain-text item has a controller before its item's text frame. That
text frame supplies the item without any following ordinary item model.
The separate terminal supplies the done observation.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:1849@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`
  establish the task and text branches.
- `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  establish emission and normal drain.
- `Source packages/react-client/src/ReactFlightClient.js:6188@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`
  separate complete framing, installation and model initialization.
- `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`
  resolves the strong handle to its task chunk.
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
  connects Node input and end to
  `Source packages/react-client/src/ReactFlightClient.js:6570@f732f2ad70f3`.
- `Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`
  give the contrasting stream emitter. The controller installation and
  effects are at
  `Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3980@f732f2ad70f3`.

## Invariants

Use the framing, acyclic readiness and retention properties of
[LLP 0100](0100-flight-row-completion.explainer.md). The branch cases explain source routing. Checked credit stays within
LLP 0100’s modeled inputs and the focused runtime replays below.

## Model

### Ordinary placements

The native Promise fulfillment places the string on the Promise task.
Both ordinary tasks run the destructive model pass. Below 1024 UTF-16
code units that pass returns an escaped string. At or above the
threshold with Node byte-length support it allocates and queues a fresh
`T` definition and returns a string reference. Both returns are
primitives. The task retry only passes the object case to `emitChunk`,
so neither return reaches its direct text branch. The primitive case
queues the model at the task's own ID. The outlined definition costs its
own pending units and precedes that model in the regular queue. Normal
producer close waits for the pending output to drain.

The result occurrence is therefore the newline-terminated task model.
For long text the complete positive-length `T` frame first installs
the decoded string at a fresh ID. No earlier row in these placements
names that definition. In particular, early demand for the Promise
targets the result model's chunk, not the definition. Initializing the
model then looks up the installed value without suspending on the
definition. This is not a claim that installing a text definition wakes
readers already attached to an arbitrary pending chunk. Inline text
needs no writer other than the result model. A pending root or strong
result reader is served by model resolution, and late demand initializes
the retained model if needed. Node end does not contribute any framing
bytes or erase the installed definition or resolved model.

### Positive control

For the stream, `R` installs the handle and controller, and the root
model refers to that handle. The item path passes the authored string
straight to `emitChunk`, which emits a positive-length `T` at the
stream ID. The owner of the item is that occurrence (stream ID and item
ordinal zero), not the root model or the handle. The proposed framing correspondence uses the final payload byte as the
dispatch point under FIFO delivery, as in LLP 0100. The replays below
exercise selected partitions. The installed controller takes the
direct enqueue branch, with no previous blocked model in this fixture.
A pending read receives the value, or the value is queued for a later
read. The distinct `C` closes the controller and a reader can drain the
queued item and then observe done after Node EOF. Neither the terminal
nor EOF supplies the text.

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records
the counted failures. The prior local-reduction SHA256SUMS digest is
`e032415457d5e3b686ed8755612abc192729dbc98c2a9750eeb5f3af9489cb4a`. This unit
adds neither a direct ordinary result instance nor a completion counterexample.

## Verification and completion

Run the focused harness for each combination of development and
production and of pin and release. It captures and consumes genuine
complete output in one process using only the public webpack Node
producer and consumer. Its evidence includes loaded bundle hashes,
complete captured byte words, row roles and public reader assertions.

```sh
NODE_ENV=development pnpm exec node --conditions=react-server harness/flight/flight-text-result.mjs pin
NODE_ENV=production pnpm exec node --conditions=react-server harness/flight/flight-text-result.mjs pin
NODE_ENV=development pnpm exec node --conditions=react-server harness/flight/flight-text-result.mjs release
NODE_ENV=production pnpm exec node --conditions=react-server harness/flight/flight-text-result.mjs release
```

Early subscription is tested before the result model's newline, or
before the direct item's last byte. The stream item is observed before
its terminal. The prefix is delivered byte by byte and the remainder
in FIFO slices. Late subscription uses an unchanged whole-word delivery
and first demands the returned value after end. The Node API itself
obtains the root chunk when the response is created in both cases.
These controls do not enumerate callback schedules, prove behavior for
a separately late-created response, or change LLP 0099's binary path.
Final empty, interrupted input and unsafe cases are excluded.

This classifies two producer placements for the fixed-word framing and
acyclic reduction in [LLP 0105](0105-schedule-reduction.explainer.md).
It does not establish common instances for other producer paths or
differing legal words, or justify swaps of real decoder callbacks.
Protocol-wide convergence is not established for producer role and
installation coverage of other legal placements, faithful common
instances or separate joins, or the remaining terminal, dependency,
identity and service cases listed in LLP 0105.
