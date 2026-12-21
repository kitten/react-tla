# Fizz streaming

**Type:** Explainer
**Status:** Active
**Systems:** Fizz, Node server output

## Intent and status

This contract orders the server output stream for independent sibling
Suspense boundaries. The opening part of the response is called the shell
in the Node API. A library may assume this contract about the order of
server output without assuming when a write happens or when a client uses
it. This streaming leaf includes its output obligations. There is no
separate Fizz host-config LLP.

## Behaviour

### B1: Output is append-only and addressed

A logical opening chunk comes first. It includes finished regions inline
or announces a fallback and the address of a separately delivered region.
A later content or handoff chunk uses an announced address at most once.
No further publication replaces previously written bytes. Siblings may
complete out of document order. The opening itself retains document order
and DOM output carries content before the instruction to publish it, as
checked by the fixture decoder.

TLA tree/l4/fizz/FizzStreamContract.tla#Addressed
TLA tree/l4/fizz/FizzStreamContract.tla#AppendOnly

### B2: Only available content can be published

While waiting for a region, the opening can contain its fallback, not
its finished content. Waiting for the opening itself is different.
The opening cannot be sent until ready. Once a region becomes available,
it can be published to its own address independently of other regions.
Availability is an environment input, not a guarantee that React will
finish evaluating arbitrary user code. A fulfilled promise can wake a
task while its retry is still queued. A stop at that point can still
claim the task.

TLA tree/l4/fizz/FizzStreamContract.tla#AvailableContent
TLA tree/l4/fizz/FizzStreamContract.tla#ReadyOpening

### B3: A prelude can end with a continuation

Stopping a prerender with a ready opening and unfinished regions can
produce a prelude and a continuation. The prelude can contain both inline
content and fallbacks. After its end, work still belongs to the original
addresses. There is no output until the caller continues. Continuing
against the same tree preserves the opening and all outstanding addresses
and can publish newly available content at those addresses. A task that
was still pending when the prerender paused can resume with an already
available input. The caller need not announce that input again. The fixture
consumes the prelude before serializing the returned opaque continuation
and uses it to start a second server stream. It neither evaluates content
instructions nor calls hydration.

TLA tree/l4/fizz/FizzStreamContract.tla#SavedWork
Each of the nine calls is enabled at its own position with no budget
charge. The stream must pause, continue and expose readiness and content
for `b` before `a`. Each prefix records the chunks already sent.
A truncated word cannot redefine which position counts as completion.

TLA tree/l4/fizz/FizzStreamCaller.tla#Continuation

### B4: Aborting a live render is not postponing it

If the opening is still blocked, abort can fail without output. After
the opening has been sent, abort hands off both unavailable regions
and available regions whose tasks are still abortable. A completed task
keeps its content even when its bytes have yet to be written. The same
rule applies after continuation. The graded fixture aborts after
one sibling publishes and then resolves the abandoned sibling after
the stream ends. A handoff is an output disposition, not evidence
that a client rendered.

TLA tree/l4/fizz/FizzStreamContract.tla#AbortDisposition

### B5: End of output is separate from readiness

The final normal end requires an opening and no outstanding region.
Successful server completion means every region was published and no
abort was needed. A live stream that aborts after the opening can reach
normal transport EOF with handoffs, but that is not successful server
completion. Neither outcome can emit more output. A readiness callback
alone proves neither EOF nor delivery of content.

TLA tree/l4/fizz/FizzStreamContract.tla#Completion
TLA tree/l4/fizz/FizzStreamLibrary.tla#StreamOutcome

### B6: Bounds belong to the explorer

The public relation accepts caller-supplied regions and events without
consulting the standalone explorer's bounds. The zero-budget caller
checks the fixed word that opens, saves, continues, publishes in reverse
order, and ends.

TLA tree/l4/fizz/FizzStreamCaller.tla#CallerProgress

### B7: Conformance requires a whole stream word

A trace is accepted only when the public relation consumes all of it and
reaches an end or an opening failure. An incomplete prefix or an EOF
with missing output is not a passing trace. The fixture decoder checks
every observed publication and handoff in wire order, including multiple
instructions in one script. Each must satisfy the address and
one-disposition rules. The decoder also requires each complete script to be
valid JavaScript without executing it. Check availability when the hidden
payload arrives, even when the publishing call comes later. Only the
prelude end with a continuation can supply the saved event. No bytes,
including helper scripts, can arrive between that end and continuation. A valid final instruction cannot hide
an invalid earlier instruction or a malformed helper definition.

TLA tree/l4/fizz/TraceFizzStream.tla#NeverAccepted

### B8: Transport and client scope

Prose-only. A region can suspend or render successfully. Render errors
and rejected dependencies are outside this contract. For example, a
rejection after the shell can send a client handoff for just one region
while a sibling continues rendering. Encoding that as an abort would
incorrectly stop the sibling too. Only caller-requested stops are modeled.

Logical chunks are not Node writes, network packets, or
browser paints. The sink can split or coalesce them. Scheduling,
backpressure mechanics, nested and partially emitted regions, changes
to the tree supplied at continuation, postponed openings, abort racing
with opening delivery, resource ordering, and client consumption are
outside this relation. There is no claim of eventual output without
availability and a consumer.

## Sources

- Read the current thenable. `Source packages/react-server/src/ReactFizzHooks.js:842@f732f2ad70f3`
- Read fulfilled, rejected or pending state. `Source packages/react-server/src/ReactFizzThenable.js:44@f732f2ad70f3`
- Order output and close after pending work drains. `Source packages/react-server/src/ReactFizzServer.js:6334@f732f2ad70f3`
- Distinguish readiness callbacks. `Source packages/react-server/src/ReactFizzServer.js:5236@f732f2ad70f3`
- Choose failure, postponed work or handoff. `Source packages/react-server/src/ReactFizzServer.js:4937@f732f2ad70f3`
- Queue a retry and claim abortable tasks on stop.
  `Source packages/react-server/src/ReactFizzServer.js:860@bd1b10d8245d`
  `Source packages/react-server/src/ReactFizzServer.js:6761@bd1b10d8245d`
- Capture postponed work for continuation. `Source packages/react-server/src/ReactFizzServer.js:6816@f732f2ad70f3`
- Start a pipeable render. `Source packages/react-dom/src/server/ReactDOMFizzServerNode.js:135@f732f2ad70f3`
- Start a continuation stream. `Source packages/react-dom/src/server/ReactDOMFizzServerNode.js:299@f732f2ad70f3`
- Return prelude and continuation. `Source packages/react-dom/src/server/ReactDOMFizzStaticNode.js:118@f732f2ad70f3`
- Write completed or waiting boundary opening. `Source packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js:4684@f732f2ad70f3`
- Write content publication instruction. `Source packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js:5007@f732f2ad70f3`
- Write handoff instruction. `Source packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js:5158@f732f2ad70f3`
- Alternate host output operations, not the DOM wire format. `Source packages/react-server/src/forks/ReactFizzConfig.noop.js:70@f732f2ad70f3`

## Invariants

- INV-HOST, stream instance addresses and one disposition per announced address. TLA tree/l4/fizz/FizzStreamContract.tla#Addressed
- INV-HOST, output is an append-only sequence. TLA tree/l4/fizz/FizzStreamContract.tla#AppendOnly

Prose-only. INV-ATOMIC is not a stream invariant. This leaf never publishes a
settled client tree. A handoff records a server obligation only.

## Model

For `fizz-stream`, declare `logicalNodeStream` only for nonthrowing renders
whose dependencies may stay pending or fulfill. Supply a Node live or
prelude stream, a fixed set of independent sibling regions, a ready
subset and shell readiness to `Initial`. Use `Event` or an empty-set
`Signal` for available, opening-ready, opening, content, pause, saved,
continue, abort, handoff, end or failure. Check `Allows` and consume
each event with `Offer` through `Terminal`. Check `Successful` separately.
The explorers allow two external actions with two regions and three
chunks or three regions and four chunks. `FizzStreamLibrary.cfg` checks
live completion, pause with continuation and abort with handoff,
including stops between availability and retry.
Counting every terminal as success fails `StreamOutcome`. This projection
assumes delivery of the supplied word and gives no service, byte timing
or arbitrary backpressure guarantee.

`Result` and `WithChunk` bypass admission. `Writing`, `Open`, `Payload`
and `External` are internal classifications. `Kinds`, `Init`, `Next`
and `Spec` define the explorer. `Addressed`, `AppendOnly`, `AvailableContent`,
`ReadyOpening`, `SavedWork`, `AbortDisposition` and `Completion` depend
on that explorer's state, alphabet or history.

`Initial` takes the mode, caller's set of regions, the subset already
available, and whether the opening is initially ready.
`Offer(before, event, after)` is the public relation. The stream keeps
its phase, readiness, abort and pause status, pending work at the stop, abandoned, shown and
outstanding regions, and ordered output history. `opening` lists
announced addresses, `content` and `handoff` each identify one region,
`saved` lists outstanding regions, and `continue` supplies the subset of
saved regions newly available since the pause. The model retains the saved obligations
and earlier availability. `available` names one newly available region.

For a live abort with the opening still blocked, use `Signal("abort")`
even if some inputs have resolved. No addresses have been announced
and only failure can follow. For abort after opening or for a pause,
supply `Event("abort", pending)` or `Event("pause", pending)`.
Include exactly the available regions whose tasks remain abortable.
An empty `Signal` assumes all available retries have completed. If the
caller only observes promise settlement, explore every possible pending
subset. Published regions cannot be pending. A live abort after opening
requires at least one outstanding task to cancel. A prelude can pause
before opening, in which case every pending region must get a fallback.
All other signals carry no region. `Terminal` and `Successful` separate
finished transport from successful server rendering.

`Boundaries`, `MaxChunks` and `MaxActions` are constants. The primary
configuration explores regions `"a"` and `"b"`, up to three logical chunks
and two external events. The alternate adds region `"c"` and explores up to four
logical chunks at the same event bound. Each opening, content and handoff
spends one chunk slot. Availability, opening readiness, pause, continuation
and abort each spend one external event. Saving work, ending and failing
spend neither. The caller configuration uses empty explorer regions and
zero budgets and supplies different regions through its own initial state.

The renderer's host contracts and LLP 0076's L0 and L3 hydration surfaces
remain assumptions for any later client. This leaf assumes no particular
client traversal, recovery or settlement and does not substitute for any
of those contracts.

## Rulings

No new rulings or gate allowances.

## Verification and completion

The named model mutants cover the checked rules by repeating content,
overwriting the opening, publishing unavailable content or an unready opening, saving completed
unwritten content, forgetting outstanding regions on continuation,
abandoning already published content, closing with work outstanding,
and charging imported events against the explorer budget.

The trace control `fizz-omit-abort-handoff` removes a required output, and
`fizz-misaddress-continuation` sends content to the wrong region or names
a missing payload. The omitted abort handoff is also planted in the pinned DOM writer,
which is entered but does not emit the handoff. The same public replay
rejects it in development and production.
`fizz-extra-misaddress-continuation` inserts a
publication naming a missing payload before the valid publication in
the same script. `fizz-malformed-helper-then-valid` inserts a helper with a comma-only parameter list before that publication.
The verifier rejects both controls on the pin and the release in both modes.

Six real stream fixtures run in each build and mode. Two additional
controls await the fulfilled input for `b` and check that its component
has yet to return. Aborting here hands off both `a` and `b`. Waiting for
the retry to publish first hands off only `a`. Pausing here saves `b`
and the continuation publishes it without a second availability input.
Dropping the pending region or naming an already published region fails replay.
The grey-box
observations compare the three boundary writers with the actual bytes.
The release observations use the public Node APIs only. The grade does
not depend on the unused client host mode. Reproduce replay controls with
`pnpm exec node tree/l4/fizz/self-test.mjs`.

LLP 0080 composes this relation with ordered receipt and client hydration.
For a server rewrite, project the initial stream state and each logical
event to this relation, preserving addresses and output order. Internal
steps can stutter on this projection. The fixtures exercise designated
words and terminal outcomes. Comparing readiness to finish or which
external input can be accepted at a given state also requires checking
availability of the corresponding actions.
