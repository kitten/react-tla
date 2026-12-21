# DevTools hook registration and root notifications

**Type:** Explainer
**Status:** Active
**Systems:** Optional DevTools add-on

## Intent and status

The DevTools hook owns a renderer registry and mounted-root index.
A renderer's notifications can also go to an attached backend interface.
This contract covers completed hook calls at the renderer/backend
boundary of the pinned implementation.

## Behaviour

### B1: Register renderers and retain unsupported status

Start with zero renderers, no attachments or roots, and the unsupported
flag clear. Every offered event must take its prior snapshot from the
actual current state, including all other renderers’ roots. The initial
input is the start marker with ID zero, empty item and false flag.
Every explorer step must consume exactly one turn and preserve the
offered event. At zero turns no explorer step is available. A second
successor with a forged prior or different budget fails even when the
correct successor is also available. Commits, unmounts and post-commits
require an already registered ID and a configured token. Only commits
and injections may carry a true flag.

Each admitted injection advances the renderer count by one and uses
that count as its ID. It preserves all earlier attachments and adds
the new ID to the attached set exactly when the supplied attachment
outcome is successful. A failed attachment sets the unsupported flag,
which later successful injections preserve. Other inputs preserve all
three fields. While both budgets permit registration, the driver must
accept both attachment outcomes for the next renderer ID.

TLA tree/addons/devtools/DevToolsHook.tla#Registration

### B2: Index the roots in the commit notification

The root index contains exactly the configured renderer slots, and each
slot contains only configured root tokens. In particular, registration
cannot insert an unconfigured token that the membership loop would miss.
For the notified renderer and root token, a commit sets membership to
the supplied mount bit. It preserves every other indexed pair. All
other inputs preserve membership. The rule applies to both attached
and unattached renderers. The pinned hook derives the bit from the
committed root. It clears membership when the current memoized state
or its element is nullish. With budget remaining, each registered ID
can receive both mount bits for every configured root token.

TLA tree/addons/devtools/DevToolsHook.tla#Membership

### B3: Dispatch to the corresponding backend

For commit, fiber unmount and post-commit, an attachment under the
received ID yields one dispatch record with that ID, the received kind
and payload token, and the resulting root membership for that renderer.
All other cases yield `NoDispatch`. The routing check, trace replay and
outgoing-call comparison recognize silence by its fields independently
of that constructor. The kind is `none`, the ID is zero and both the
payload and membership are empty. The model records membership after
applying the operation, including removal on a deletion commit.
With budget remaining, both unmount and post-commit are available
for each registered ID and token, including unattached renderers.

TLA tree/addons/devtools/DevToolsHook.tla#Routing

### B4: Admit a direct caller at zero exploration budget

In the caller profile, the initial state admits a successful
registration under ID 1. The resulting state admits a mount commit for
root `a`. The registration leaves the root set empty. The mount must add
exactly `a`, and the resulting commit dispatch must carry that token,
membership and renderer ID. Each step must use the actual preceding
state and preserve the zero exploration budget. A stuttering step
cannot substitute for registration or mounting. Every successor must match
the next call in the fixed word. The driver stops after the mount, even
though the underlying hook could accept another notification. An independent
turn counter starts at zero and distinguishes an empty hook from a caller
that starts with a renderer already registered.

TLA tree/addons/devtools/DevToolsHookCaller.tla#CallerAvailability

### B5: Accept the complete observed hook word

Every proper prefix of the supplied word enables the next recorded
receive. At every positive cursor, the computed renderer count,
attachment set, unsupported flag, indexed root sets and dispatch equal
the row's observations. Each possible step advances the cursor once,
preserves the zero exploration budget, records the actual pre-state
and receives exactly the supplied input. The final row still checks
input, state and dispatch and disables the next replay step.

TLA tree/addons/devtools/DevToolsHookTrace.tla#Replay

<a id="b6"></a>
### B6: Relate priority and error capture to the scheduled updates

TLA tree/addons/devtools/DevToolsHookTrace.tla#CommitMetadata

Queue a default update on root d before a discrete update on c.
The discrete commit comes first. Next update c at continuous priority,
fail d at default priority, recover it with a discrete update and remove
both roots. Each deletion, including the failed replacement on d, must
produce the expected unmount, commit and post-commit. Compare this
15-notification plan to the actual hook inputs, including renderer IDs
and root membership, independently of the captured callback list.

In development the scheduler priorities are 1 for discrete, 2 for
continuous and 3 for default. In production this build passes undefined,
represented by zero after the fixture checks the raw argument. Check
both the received error bit and the root's DidCapture flag against the
one failed update. The backend receives only the root and priority.
It must receive the same priority the hook got. The four original
16-notification runs retain their independent callback checks. Check
both plans against the complete callback word. Renderer 1 owns root
`a` and the third unmounted Fiber in the original plan. Both remaining
roots and the other three unmounted Fibers belong to renderer 2.
Before each scheduled deletion the live fixture names the actual Fibers
from the committed tree. In the original schedule these are the effect
component and its host child on `b`, then the host children on `a` and
`c`. In the priority schedule they are the failed replacement's old
child on `d`, the recovered child on `d` and the current child on `c`.
The hook must receive these exact objects in order. Recording the
incoming calls separately detects a callback that the reconciler catches
before the fixture can finish writing its row.
All original commits are default priority without error capture.
Non-commit rows carry zero priorities and neither capture bit.
The profile and development flag are fixed throughout each word.
Before set conversion, reject repeated attachment IDs and root tokens
or a third root slot. Each captured commit must supply its metadata,
even when production values match the neutral non-commit record.
A raw non-commit has null metadata. Only the projection supplies the
neutral record. An absent dispatch has no recorded backend call. Reject
a fabricated no-dispatch record or a false flag, and check the numeric
renderer count before encoding it as a TLA+ value. A string or array
can otherwise print as the expected integer.

<a id="b7"></a>
### B7: Attach the real interfaces and connect after mounting

TLA tree/addons/devtools/TraceAttachment.tla#Attachment

In one development process, install the shared hook via the core
backend and mount two mutation roots. The Fiber interface queues
operations for both. Load the webpack browser Flight client. It
registers its own renderer and its inspection returns `not-found`.
Mount React DOM 15.6.2 in a separate JSDOM window with that same hook.
The legacy renderer emits an operation before the connection. A
constructed Fiber-shaped renderer reporting version 999.9.9 must be
declined at the assigned-backend threshold.

Connect the custom messaging protocol after registration. Expect
one initial batch for each mounted root in renderer and mount order.
Before projecting IDs, the B7, B8 and B18 adapters check each full
initial packet against its pinned string table, root, component and
host operations. The Fiber and legacy packet formats differ. Direct
inspection requests supply IDs independently and can succeed even
when the wall delivers an add opcode without operands. B7 and B18
also check the complete removal packets, including the table length.
The legacy interface rebuilds its earlier mount for this new connection.
The earlier hook emission and the bridge's initial batch are different
observations. Require the two Fiber labels and the legacy prop on their
respective IDs, and a matching removal for each root. Flight supplies
no initial tree. Check interface identity during registration and the
unsupported flag at its notification.

<a id="b8"></a>
### B8: Distinguish the connection disposer from agent shutdown

TLA tree/addons/devtools/TraceBackendSession.tla#Connection

Connect through core's custom protocol after mounting two development
mutation roots. Check one initial operations batch per root (1 and 4).
Unmount the first, call the returned disposer, then emit an explicit
operations event on the hook. The first connection forwards nothing
for this event. The harness still holds the receiver from `onSubscribe`
and an explicit inspection through it succeeds. Send `shutdown` on
that receiver and check that the agent clears. A further inspection
gets no reply there. Reconnect and expect only the surviving root
(now 7). The first connection stays silent through the last unmount.

<a id="b9"></a>
### B9: Inspect and edit across root removal and reconnection

TLA tree/addons/devtools/TraceBackendSession.tla#Inspections

Match each forced inspection to its request and element ID. Before
projection, B7, B9, B11, B15, B16 and B18 check the reply type and
both the envelope and payload IDs for a live component. The
deleted component in B9 returns `not-found` without a value. Adapter
controls substitute a live component labelled `not-found` for that miss,
mark a live socket reply missing or change its inner element ID. Editing
2 changes the first component only. After unmount, the same edit
request and read each warn, the read returns `not-found` and the
root remains empty. An override acknowledgement alone cannot show
that the edit reached the component.

On the second connection both the earlier ID 5 and fresh ID 8
return the surviving component's label. Sending a prop override for
5 changes the mounted Fiber's memoized label and a read through 8
returns the changed label. This refutes isolation by ID across this
reconnect. The harness deliberately sends the prior ID. Whether a UI
would send that command is outside this observation.

<a id="b10"></a>
### B10: Separate two profiling intervals

TLA tree/addons/devtools/TraceBackendSession.tla#Recording

On the first connection start and stop profiling twice. Include one
update to the first root, an update outside the recordings, then one
update to the other root in the second interval. Require alternating
status messages and exactly one commit for the corresponding root in
each response. The adapter checks renderer 1, the root updater and
the change to the component's label before counting a commit. An
empty record or a commit from another root cannot supply that count.
Timings and UI presentation remain open.

<a id="b11"></a>
### B11: Remount an embedded panel with fresh bridges

TLA tree/addons/devtools/TraceInline.tla#InlineMount
TLA tree/addons/devtools/TraceInline.tla#InlineDisposal

The pinned inline frontend and backend share a development build.
Use the built React DOM client for the panel, a mutation renderer for
the inspected component and fresh in-memory walls per mount. Read
the component ID from the frontend store. Inspect through its bridge
and check the response ID and label. Require the initial operations
batch to name renderer 1 and root 1, then 4 on remount. The second
read of App must return the updated prop.

Project preference exchange, initialization, operations, inspection
and shutdown onto their sending sides. The first activation waits
for saved preferences. The second uses the same module's resolved
promise. Its initial operations precede the second preference reply.

Unmount synchronously shuts down the frontend bridge and clears
the hook agent. The backend wall still has its listener. Require
silence on the previous connection through the next mount and the
target unmount. Explicitly shut down both backend bridges and require
zero listeners. This is a lifecycle check in JSDOM with inert resize
and theme observers. It excludes CSS rendering, the default window
message transport, hook-name parsing and simultaneous panels.

<a id="b12"></a>
### B12: Keep tree and profiler identities across facade attachment

TLA tree/addons/devtools/TraceToolDiscovery.tla#Facade

Check both exports of the facade entry point. After the discovery
adapter installs the minimal hook, mount a mutation root. Attach a
second facade to the same hook. Its backfilled root and renderer
allow `createTools` to read the same four nodes and the App state
hook. Record one update. Match the three changed component IDs and
names to the tree, including the profiled App. Check the exact root as
the sole member on all three handles immediately before unmount,
including the subsequent registration. All three sets then empty.

Separately, wrap a recording hook. Check receiver, arguments, extra
arguments and the returned renderer ID through injection, commit and
post-commit. A versionless injection on a new minimal hook records
the renderer, warns and leaves the internals unavailable.

<a id="b13"></a>
### B13: Discover and unregister the local React tool group

TLA tree/addons/devtools/TraceToolDiscovery.tla#Discovery

Run the pinned Rollup inputs through in-memory CommonJS output in
development. Check the side-effect entry in a local browser-like
event target and the explicit failure without a window. Through the
root entry point, discovery on a fresh target initially yields nothing.
Two registrations return one handle. Two synchronous discoveries
each return the same group of twelve named tools. A real tree request
and UID lookup agree with B12. Invalid UID and missing DOM element
requests have distinct errors.

Unregister twice. Discovery is silent, yet a retained tool can still
inspect a later update. A new registration gives a fresh group and
the old disposer cannot remove it. Disposing the new registration
leaves discovery silent again. The fixture uses direct event dispatch
and selected calls. External MCP transport, schema validation and
the other tool behaviours remain open.

<a id="b14"></a>
### B14: Route queued extension messages per tab

TLA tree/addons/devtools/TraceExtensionPorts.tla#TabDelivery

Use the pinned bridge, event emitter and connection constants. Load
the proxy transport, background port registry and forwarding pipe,
and the panel port, bridge and cleanup functions from the pin.
The host supplies paired asynchronous ports with cloned messages,
a page message listener and an inert selection callback. Operations
and inspection payloads are scalar tokens. This checks routing only.

Connect the page first for tab 11 and the panel first for tab 22.
In each case, deliver the queued page operation before the inspection
command. Close the first panel. A new operation for tab 11 waits
while tab 22 still delivers. Reopening tab 11 sends its queued
operation to the replacement panel before the new inspection command.
After closing both panels require silence for two more page events.
The host checks that each panel removes its selection listener and
that sending through the shut down bridge fails. The full extension,
browser port scheduling, navigation and service-worker restart are
outside this fixture.

<a id="b15"></a>
### B15: Inspect through the Fusebox host adapter

TLA tree/addons/devtools/TraceFusebox.tla#HostTab
TLA tree/addons/devtools/TraceFusebox.tla#HostCleanup

Call each of the three tab initializers once. Check the tab, supplied
store and bridge at render and the absence of a tab bar. Use the
Fusebox webpack flags, in-memory CommonJS output and built React
externals. The fixture supplies local walls, saved preferences and
the inline backend with a development mutation target. Match each
batch to the store's renderer and the inspected ID to the tab's
authored label. This checks host routing in JSDOM, outside a native
debugger. B11's layout limitations apply.

The entry points return no disposal handle. The harness captures
the real React DOM root during creation and unmounts it. Check one
frontend shutdown, no reply to a further inspection on the backend
wall and no listeners after explicit backend shutdown. The host
performs both cleanup steps.

<a id="b16"></a>
### B16: Inspect before and after the shell toggles the target

TLA tree/addons/devtools/TraceShell.tla#ShellSelection

Execute the shell's app DevTools entry and the shared shell connector
in JSDOM. Verify hook installation, frontend initialization and
activation order. The harness observes the requested app script
path and signals its load, supplying the mutation target and the
mount and unmount callbacks. Use the inline pair with local walls.
Send the selection event through the backend bridge. Match the UI's
inspection request to its full reply. Click the shell button to
unmount, remount, select the replacement and unmount again. Check
both labels, fresh element IDs and an empty store after each removal.

A removed-element lookup can warn for a retired ID or zero. The
fixture tolerates only those store warnings during this history.
The host retains and unmounts the panel root and shuts down the
backend bridge. The shared connector calls `connect` only. This
fixture checks a target remount. It leaves page reload, script
execution, the full test application and browser layout open.

<a id="b17"></a>
### B17: Observe the launcher handoff and an outstanding retry after close

TLA tree/addons/devtools/TraceLauncher.tla#Launcher

Exercise the executable with two project arguments and child statuses
0 and 7. Replace update notification and process creation with local
functions. Require notification before spawning, the app path and both
arguments, ignored stdio and propagation of each status. Execute the
app, preload and HTML script with a recording Electron window and
JSDOM. Check the handoff of project roots, configured server port,
client host and port, secure client setting and path. Emit the window
closure events and require the quit request.

Use the standalone setters, server, error and disconnect functions
from the pin, the core package's ws 7.5.13 and Node HTTP. The host
records the requested port 8999 and binds only to loopback on a
system-assigned port. Verify the returned connection settings with
a placeholder backend script. Close the successful listener. Then
attempt to bind a port held by another local server.

The conflict produces `EADDRINUSE`. The WebSocket server forwards
the HTTP error. The WebSocket and HTTP handlers each request a
one-second retry. Both store their handle in the same variable.
The fixture retains the timer callbacks in a set. Calling close
removes only the second handle. After releasing the occupied port,
manually invoking the remaining callback opens another listener
under the same loopback substitution. Close that listener as well.
This contradicts complete retry cancellation in this history. It
does not establish what survives Electron process exit. Real time,
external update checks, desktop UI and connected sockets remain open.

<a id="b18"></a>
### B18: Reconnect the standalone socket after an offline root update

TLA tree/addons/devtools/TraceSocket.tla#SocketHistory

Use the development mutation renderer with two roots. Call the
built core backend's `connectToDevTools` against ws 7.5.13 on a
loopback port. Execute the standalone `connectToSocket` and
`initialize` functions on each accepted socket. Use a recording
frontend bridge over the real JSON wall and inert Store and UI.
Capture only the selected retry delay and invoke the first retry
manually. The second remains uninvoked at teardown.

The first socket receives initialization and two root additions.
Inspect components 2 and 5 on renderer 1. Close the socket, remove
the first root and update the other while disconnected. The retry
must use the same URL and receive just the surviving root at ID 7.
A send through the first wall produces no reply. Inspect ID 8 and
require the updated label. Check the full removal batch on unmount
and the agent's absence and one retry request after each close.
This checks one connection history under controlled scheduling.
Desktop rendering, time-dependent races, remote hosts, concurrent
clients and the B17 launcher remain separate.

<a id="b19"></a>
### B19: Check every outgoing hook call from a representative of each projected state

TLA tree/addons/devtools/TraceHookSteps.tla#HookInputs
TLA tree/addons/devtools/TraceHookSteps.tla#HookStep

With two renderer IDs and two root tokens, start from an empty
installation. Use the pinned hook with a recording attachment or
an unsupported result as in B1. In breadth-first order, keep the
first input word for each observed count, attached set, unsupported
flag and pair of root membership sets. Rebuild the hook from that
word for each possible call. The longest retained word has six calls.
The renderer attachment decision is fixed at injection. Only commit
changes a root's mounted flag. Post and unmount tokens are passed
directly. These are synthetic hook inputs. They include calls a
reconciler might never generate.

The first installation has one empty projection. One renderer
gives two attachment choices times four subsets of roots. Two
renderers give four choices times sixteen pairs of subsets. Require
the 73 distinct projections and all 1,106 outgoing calls. For each
projection check the input set and cardinality against
`DevToolsHook!Inputs`. Check observed target and in-handler dispatch
including the membership visible to the receiver against `Apply`
and `Forward`. Compare sets without iteration order. The two root
slots must be present exactly once. No renderer interface ID or root
token may repeat in its list, including the dispatch snapshot. A target
must index a retained projection. Budget is
unused by these three operators. B19 does not use the budgeted Next
relation to prune the input words.

For each of the 544 commit edges also vary the final committed state.
Mounted cases use `false`, `0` and the empty string as elements. Removal
cases use a null or undefined state or an undefined element. All 1,632
variants must produce the same index and in-handler dispatch as the
corresponding edge. These are direct hook inputs under B2.

For each of these transitions append every legal second call.
Compare the reached state and second dispatch with the result of
that call from the retained representative of the intermediate
state. These 17,300 two-call continuations per build test whether
this change of prior history matters. Equal projections alone do
not establish that every longer history is interchangeable. B19
excludes renderer internals, priorities, real backend responses,
settings, exceptions, reentry and external mutation of hook state.
Package-specific histories in B7–B18 keep their own limits.

## Sources

- OBSERVED B1, `Source packages/react-devtools-shared/src/hook.js:208@bd1b10d8245d`.
  The hook writes the renderer map before emitting `renderer` and calling
  the attachment function. It writes the interface before emitting
  `renderer-attached`, or sets the flag before emitting
  `unsupported-renderer-version`. The JavaScript fixture checks these
  observations. The TLA registration step projects the completed call.
- COMMENTED B2 and OBSERVED B3, `Source packages/react-devtools-shared/src/hook.js:285@bd1b10d8245d`.
  The hook changes root membership before calling the commit handler with
  the received root and priority. The unmount handler receives the fiber
  and the post-commit handler receives the root. The JavaScript fixture
  checks reference identity and forwarding of the received priority.
  The standalone membership model keeps payload tokens. B6 checks
  priority and capture separately in the trace template.
- DERIVED B4 from the reusable receive action.
- OBSERVED B5 from the [pinned replay projection](0328-devtools-hook.explainer.md#hook-projection).
  The runner reads the hook with `git show` at the revision in
  [react.sha](../react.sha) and uses the matching reconciler build.
  The two revisions compared in the scope note have identical Git blobs
  for `hook.js`, `attachRenderer.js` and `ReactFiberDevToolsHook.js`.
  This comparison concerns those files at the two endpoints. Replay
  evidence below concerns the current pin.

- OBSERVED B6, `Source packages/react-reconciler/src/ReactFiberDevToolsHook.js:111@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactFiberFlags.js:18@bd1b10d8245d`.

- OBSERVED B7, `Source packages/react-devtools-shared/src/attachRenderer.js:29@bd1b10d8245d`.
- OBSERVED B7, `Source packages/react-devtools-shared/src/backend/utils/index.js:22@bd1b10d8245d`.
- OBSERVED B7, `Source packages/react-devtools-shared/src/backend/fiber/renderer.js:4965@bd1b10d8245d`.
- OBSERVED B7, `Source packages/react-devtools-shared/src/backend/flight/renderer.js:29@bd1b10d8245d`.
- OBSERVED B7, `Source packages/react-devtools-shared/src/backend/legacy/renderer.js:496@bd1b10d8245d`.
- OBSERVED B7, `Source packages/react-devtools-core/src/backend.js:346@bd1b10d8245d`.
- OBSERVED B7, `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientBrowser.js:295@bd1b10d8245d`.

- OBSERVED B8, `Source packages/react-devtools-shared/src/backend/index.js:76@bd1b10d8245d`.
- OBSERVED B8, `Source packages/react-devtools-shared/src/backend/agent.js:987@bd1b10d8245d`.
- OBSERVED B9, `Source packages/react-devtools-shared/src/backend/agent.js:577@bd1b10d8245d`.
- OBSERVED B9, `Source packages/react-devtools-shared/src/backend/agent.js:798@bd1b10d8245d`.
- OBSERVED B9, `Source packages/react-devtools-shared/src/backend/fiber/renderer.js:6710@bd1b10d8245d`.
- OBSERVED B9, `Source packages/react-devtools-shared/src/backend/fiber/renderer.js:7162@bd1b10d8245d`.
- OBSERVED B10, `Source packages/react-devtools-shared/src/backend/agent.js:995@bd1b10d8245d`.
- OBSERVED B10, `Source packages/react-devtools-shared/src/backend/fiber/renderer.js:7365@bd1b10d8245d`.

- OBSERVED B11, `Source packages/react-devtools-inline/src/backend.js:29@bd1b10d8245d`.
- OBSERVED B11, `Source packages/react-devtools-inline/src/frontend.js:52@bd1b10d8245d`.
- OBSERVED B11, `Source packages/react-devtools-shared/src/devtools/views/DevTools.js:278@bd1b10d8245d`.
- OBSERVED B11, `Source packages/react-devtools-shared/src/bridge.js:404@bd1b10d8245d`.

- OBSERVED B12, `Source packages/react-devtools-facade/src/DevToolsFacade.js:125@bd1b10d8245d`.
- OBSERVED B12, `Source packages/react-devtools-facade/src/DevToolsFacade.js:216@bd1b10d8245d`.
- OBSERVED B12, `Source packages/react-devtools-facade/src/DevToolsFacadeTools.js:96@bd1b10d8245d`.
- OBSERVED B13, `Source packages/react-devtools-cdt-mcp/src/DevToolsCdtMcp.js:330@bd1b10d8245d`.
- OBSERVED B13, `Source packages/react-devtools-cdt-mcp/src/DevToolsCdtMcp.js:365@bd1b10d8245d`.
- OBSERVED B13, `Source packages/react-devtools-cdt-mcp/src/register.js:14@bd1b10d8245d`.

- OBSERVED B14, `Source packages/react-devtools-extensions/src/contentScripts/proxy.js:98@bd1b10d8245d`.
- OBSERVED B14, `Source packages/react-devtools-extensions/src/background/index.js:80@bd1b10d8245d`.
- OBSERVED B14, `Source packages/react-devtools-extensions/src/background/index.js:145@bd1b10d8245d`.
- OBSERVED B14, `Source packages/react-devtools-extensions/src/main/index.js:140@bd1b10d8245d`.
- OBSERVED B14, `Source packages/react-devtools-extensions/src/main/index.js:619@bd1b10d8245d`.
- OBSERVED B14, `Source packages/react-devtools-extensions/src/main/index.js:648@bd1b10d8245d`.

- OBSERVED B15, `Source packages/react-devtools-fusebox/src/frontend.js:32@bd1b10d8245d`.
- OBSERVED B15, `Source packages/react-devtools-fusebox/src/frontend.js:60@bd1b10d8245d`.

- OBSERVED B16, `Source packages/react-devtools-shell/src/app/devtools.js:24@bd1b10d8245d`.
- OBSERVED B16, `Source packages/react-devtools-shell/src/app/devtools.js:41@bd1b10d8245d`.
- OBSERVED B16, `Source packages/react-devtools-shared/src/devtools/index.js:17@bd1b10d8245d`.

- OBSERVED B17, `Source packages/react-devtools/bin.js:36@bd1b10d8245d`.
- OBSERVED B17, `Source packages/react-devtools/app.js:21@bd1b10d8245d`.
- OBSERVED B17, `Source packages/react-devtools/preload.js:21@bd1b10d8245d`.
- OBSERVED B17, `Source packages/react-devtools-core/src/standalone.js:328@bd1b10d8245d`.
- OBSERVED B17, `Source packages/react-devtools-core/src/standalone.js:366@bd1b10d8245d`.
- OBSERVED B17, `Source packages/react-devtools-core/src/standalone.js:412@bd1b10d8245d`.
- OBSERVED B17, `Source packages/react-devtools-core/src/standalone.js:440@bd1b10d8245d`.

- OBSERVED B18, `Source packages/react-devtools-core/src/standalone.js:231@bd1b10d8245d`.
- OBSERVED B18, `Source packages/react-devtools-core/src/standalone.js:295@bd1b10d8245d`.
- OBSERVED B18, `Source packages/react-devtools-core/src/backend.js:88@bd1b10d8245d`.
- OBSERVED B18, `Source packages/react-devtools-core/src/backend.js:281@bd1b10d8245d`.

- OBSERVED B19, `Source packages/react-devtools-shared/src/hook.js:210@bd1b10d8245d`.
- OBSERVED B19, `Source packages/react-devtools-shared/src/hook.js:285@bd1b10d8245d`.
- OBSERVED B19, `Source packages/react-devtools-shared/src/hook.js:292@bd1b10d8245d`.
- OBSERVED B19, `Source packages/react-devtools-shared/src/hook.js:315@bd1b10d8245d`.

## Invariants

- INV-DEVTOOLSREGISTRATION covers ID allocation, attachments and the sticky flag. TLA tree/addons/devtools/DevToolsHook.tla#Registration
- INV-DEVTOOLSMEMBERSHIP covers each configured renderer/token pair. TLA tree/addons/devtools/DevToolsHook.tla#Membership
- INV-DEVTOOLSROUTING checks the projected dispatch. TLA tree/addons/devtools/DevToolsHook.tla#Routing
- INV-DEVTOOLSCALLER checks step availability and mount dispatch membership. TLA tree/addons/devtools/DevToolsHookCaller.tla#CallerAvailability
- INV-DEVTOOLSREPLAY checks the next recorded input and the current row. TLA tree/addons/devtools/DevToolsHookTrace.tla#Replay

## Boundary contract

`Receive` admits fresh sequential injections within renderer capacity
and notifications addressed to registered IDs with configured payload
tokens. Each input describes a single completed operation. It assumes
stable identities, a supplied attachment result, a supplied commit bit
and calls without throwing, reentry or external changes to the
registries. It treats React's callback schedule as input. The hook
source can lazily create a root set for an arbitrary ID. The model
checks registered callers and projects an absent root set to the empty
set. It uses one token set for roots and fibers. It neither establishes
token provenance or root ownership nor requires a mount before an
unmount or post-commit.

## Model

Initialization gives equal empty prior and current state and
`NoDispatch`. Every receive records the pre-state and input.
`Register` updates only count, attachment and unsupported status.
`Commit` takes the union or difference with one token under one ID.
An unmount or post-commit preserves the state. This case split gives
B1 and B2, including repeated mounts and deletions, which are
idempotent at the membership level. `Forward` reads the post-state.
Notifications preserve the attachment set, so B3 can use the prior
attachment as its guard while requiring the post-state membership.
A repeated notification may still dispatch each time.

B4 checks availability for one caller. `CallerNext` selects a fresh,
in-capacity injection, then a commit with an admitted ID and token.
The commit inserts `a` and the attached ID dispatches that membership.
The caller checks the registration, membership and dispatch rules from
B1–B3 on both received records.

From cursor zero, each enabled, non-stuttering `TraceNext` applies the
fixed next input and advances one row. B5's proper-prefix enabledness
therefore gives a path through the whole word, with comparison at every
positive cursor. All three specifications admit stuttering without
fairness, and all configurations disable deadlock checking. Enabledness
does not establish eventual delivery.

## Rulings

R-159 records the finite configuration accounting beyond the checked profiles. R-129
gives finite-word credit to the trace template as instantiated by its
runner. R-160 records a model error in the original callback
expectation. At roots `a` and `c`, deletion of a single host child
without a user passive effect yields unmount, commit and post-commit.
`ChildDeletion` is included in `PassiveMask`
(`ReactFiberFlags.js:122`), and the passive flush calls the DevTools
post-commit callback (`ReactFiberWorkLoop.js:4874`). The attached root
`c` forwards the post-commit even though the root index is empty.

## Verification and completion

With the [pinned React build](0485-reading-evidence.guide.md#build-provenance),
the source suite `pnpm check devtools` runs three hook profiles and
24 hook controls, plus the [debug labels](0400-debug-values.explainer.md#b3)
profile and 14 controls before replay. The [DevTools evidence archive](../conformance/devtools-bound-evidence.ndjson)
records the three hook passes under R-159 and the label pass under R-200.

| Profile | Bound and distinct states | Reachable cases |
| --- | --- | --- |
| `DevToolsHook.cfg` | Four receives, two renderer IDs, tokens `a` and `b`, 547 states | A failed injection followed by a successful injection tests stickiness. Two successful injections followed by a mount under each ID exercise recipient selection and independent indices. |
| `DevToolsHook.alt.cfg` | Three receives, one renderer ID, tokens `a`, `b`, `c`, 123 states | Inject an attached ID, then mount and delete the same token to exercise addition, removal and both resulting dispatch snapshots. Replace the deletion with unmount or post-commit to exercise membership preservation. Both profiles also allow an unattached injection followed by any notification and a deletion of an absent token. |
| `DevToolsHookCaller.cfg` | Zero exploration budget, one renderer ID, token `a`, three states | Initial, registered and mounted states witness both enabled checks and the final dispatch membership test. |
| `DevToolsHookTrace.trace.cfg` | Zero exploration budget, two renderer IDs, two words per build/host pair | The original word has 16 rows and seven distinct payload tokens. The priority word has 15 rows and five distinct payload tokens. The trace reaches both attached and unattached notification paths, including a post-commit after removal. |

The expected model counterexamples include clearing the unsupported flag
on successful attachment (primary, B1), retaining a removed root
(primary, B2), forwarding pre-update membership (alternate, B3), and
requiring positive exploration budget in the caller (caller, B4).
The expected replay counterexamples remove an observed dispatch or
change the first injection to ID 2 (B5). The latter fails availability
at cursor zero. Four additional controls keep the captured input fixed
and alter the staged receiver or driver. They forge a prior root set,
change a received commit token, change the budget or add a possible
cursor stall. Each must violate `Replay`.

To inspect a raw observation word, run
`pnpm exec node tree/addons/devtools/replay.mjs development mutation`.
Use `development` or `production` as the first argument and
`mutation` or `persistence` as the second. The full replay step,
`pnpm exec node tree/addons/devtools/check-traces.mjs`, runs each pair
in a fresh process and fills the template's `Word` and `Roots`
from the capture. Each process installs the pinned hook with settings
pending and a recording attachment function. In the original profile renderer 1 declines
attachment and owns root `a`. Renderer 2 attaches and owns roots
`b` and `c`. Root `b` uses Strict Mode and a passive effect.
The fixture asserts the callback sequence per render, observes the
commit bit and checks install-once, descriptor, advertised capabilities,
registration events and mode-specific Strict Mode calls separately
from the projected word.

Append `priorities` to the raw observation command for the second
profile. Each of the four mode and host pairs runs both profiles in
fresh processes. The additional controls change priority at both ends,
change forwarding only, remove the capture bit, retain a stale flag,
skip a post-commit, change the renderer or add a stale root. The first
five fail CommitMetadata. The last two fail Replay. In the original
profile, reusing a Fiber ID on the unsupported path or changing a post
payload together with its dispatch must fail CommitMetadata even if
the root index still agrees. The adapter rejects a capture bit on a
post before building the word. Two controls change the production mutation
reconciler in scratch. One swaps the deleted parent and child, which
would preserve every token assigned in first-seen order. The other
adds a callback with an unknown object after a legitimate deletion.
Both fail in the live fixture. R-129 covers these eight concrete words
only.

The B7 checkout suite `pnpm check devtools-backend` uses a browser
Flight entry built separately from the Node transport. The [fixture](../tree/addons/devtools/backend-fixture.mjs)
uses the pinned core OSS webpack configuration in memory with CommonJS
output and no source maps. It resolves React from the local build and
the inspector and react-is from pinned Flow sources. Legacy uses the
pin's Yarn-installed React 15 and React DOM 15 distributions. No Flight
module reference is resolved. The modeled word contains 14 events.
Duplicating one initial operation, routing the legacy operation to
Flight, accepting the unsupported version and removing a different
root all fail Attachment. R-129 credits this word only.

The separate B8–B10 process in `pnpm check devtools-backend`
checks one two-connection history, nine reads and two recordings
under R-129. Eight controls add an old initial batch, forward a
disposed event, deliver on the shut down connection, contaminate a
sibling, revive a removed label, hide the observed prior-ID edit,
retain the first root in the second recording or lose the final
status. Each fails its named invariant. WebSocket transport, other
renderer combinations, UI commands and general histories remain open.

The checkout suite is `pnpm check devtools-inline`.
The B11 trace checks two mounted sessions under R-129. Six controls
lose the first preference reply, reuse the first owner or label,
retain either wall listener after its shutdown or deliver a late
event. Each fails its named invariant.

The checkout suite is `pnpm check devtools-discovery`.
B12 and B13 check one local session under R-129. Nine controls drop
a forwarded argument, drop a profiled component, reuse stale props,
miss a mounted root, retain an unmounted root, duplicate a reply,
reply after unregister,
omit a tool or change the error.

The checkout suite is `pnpm check devtools-extension`.
B14 checks seven deliveries under R-129. Five controls retarget a
command, route to the retired panel, drop a live operation, reverse
delivery or send to a closed panel.

The checkout suite is `pnpm check devtools-fusebox`.
Three B15 observations under R-129 reject five controls changing
the selected tab, renderer, label, shutdown count or late delivery.

For B16–B18 the paired observations must have exactly two entries.
Controls truncate and extend the shell removal counts, launcher retry
counts, socket operations and socket event histories. Each change must
violate the corresponding named invariant, including a missing entry.

The checkout suite is `pnpm check devtools-shell`.
The two B16 selections under R-129 reject reversed setup, stale
selection, retained elements, duplicate shutdown and a leaked
frontend listener.

The checkout suite is `pnpm check devtools-launcher`.
The B17 profile under R-129 rejects loss of the nonzero exit code,
missing quit, ignoring the selected port, counting one scheduled
retry, clearing both handles or omitting the observed restart.

The checkout suite is `pnpm check devtools-socket`.
B18 checks two sessions under R-129. Seven more controls lose or replay
an initial batch, double a retry, keep the agent, reuse a stale
label, deliver to a retired wall or lose the final operation.

Separate packet controls truncate a B7 legacy addition just after its
root tag and a B8 addition after the header on each connection. The
B18 controls cut an addition at its first opcode, substitute an old
root ID in the body or truncate the removal list. These fail in the
adapter before the TLA+ replay.

Run `pnpm check devtools-steps` with the pinned source installed.
In development and production separately, B19 checks 73 states,
1,106 transitions and 17,300 continuations. Seven controls drop or
duplicate an input, change an attachment, lose a membership update,
hide a member during dispatch, lose an attached unmount or forward
an unsupported one. Six further controls add a redundant projection
or root slot, repeat an interface ID, root or dispatched member, or
supply target zero. Each violates `HookInputs` or `HookStep`. This
is a finite R-129 comparison.

## Open proof obligations

- Library consumers can use the checked routing and membership
  contract under the admitted-call assumptions. A safety claim across
  extension code or arbitrary backends needs an ownership argument
  for the mutable maps and sets, and explicit behavior for throwing
  and reentrant listeners, attachments and handlers. A claim that
  instrumentation leaves React behavior unaffected needs a comparison
  of equivalent runs with and without the hook.
- The fixture can detect missing, extra or reordered callbacks in its
  render sequence, and the replay can detect wrong projected state or
  forwarding for a delivered callback. An unexpected result needs
  localization to the capture, hook, model or reconciler before a
  React bug claim. The profile supplies no general oracle for React's
  callback schedule or priority computation. Other root schedules, errors, backend versions and connection histories remain open.
- A hook rewrite needs a refinement argument with an identity mapping
  and a matching observation at each externally visible point,
  including registration events and the root index during dispatch.
  Equal final sets or acceptance of the eight words alone would leave
  those observations and other reachable inputs open.
- A formal verification of a consuming library needs its own
  specification, proof that all its calls meet these premises and
  proofs of its guarantees from the hook relation. An unbounded safety
  claim needs a parameterized inductive argument and a refinement from
  JavaScript calls beyond the finite fixtures. A progress claim needs
  an explicit scheduler and justified fairness assumptions.

<!-- Ruling records -->

## R-159

DevTools, finite verification. The DevTools hook primary profile permits two renderer
IDs, two payload tokens and four receives. Everystate exhausted 547
distinct states. The alternate permits one renderer, three tokens and
three receives and exhausted 123. The zero-budget caller checks the
enabled registration and mount through three states. The hook profiles reject
12 primary, four alternate and eight caller controls. Examples include
clearing the unsupported flag, retaining a removed root, dispatching
before membership updates and requiring exploration budget of a caller.
Under R-129 the replay checks both the 16-notification original and
the 15-notification priority word in each configured mode and host.
The [replay controls](#verification-and-completion) test changes to
the driver, payloads, registration and dispatch. These profiles
provide finite credit for LLP 0328. They establish no cutoff over
renderer counts, root counts or callback histories.

## R-160

DevTools, MODEL-CORRECTION in the initial replay expectation. The single-host
child at root a mounted with a commit alone. Removing it produced
unmount, commit and post-commit in both pinned modes and host
configurations, even without a user passive effect. The same sequence
occurred at root c with an attached backend. The reconciler includes
ChildDeletion in PassiveMask (ReactFiberFlags.js:122), and calls
onPostCommitRootDevTools at the end of the passive flush
(ReactFiberWorkLoop.js:4874). Both roots retain the corrected replay
expectation. The hook transition still accepts the callback schedule as
input.

## Hook projection

The nine deferred DevTools workspaces remain separate from the
[package inventory](../tree/l5/api-coverage/react-package-coverage.md).
Run `pnpm check devtools` outside the strict gate. With the pinned shared
hook and recording backend, compare install-once, descriptor, capabilities,
per-renderer attachment and membership, sticky unsupported state and
the recipients and payloads of all three dispatches. Attachment success
is supplied. This grants no backend tree, profiler, console, general
listener, bridge, Flight integration or frontend coverage.
