# Request context and the private Fizz pull adapter

**Type:** Explainer
**Status:** Active
**Systems:** React server environment forks and ReactDOMServerStreaming

## Intent and status

Track the caller context visible to a retry, and distinguish completion
from draining a private string destination.
The fixtures compare `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
and React 19.3.1 in development and production.

## Behaviour

<a id="b1"></a>
### B1: Observe the caller context when a request retries

Start A and B under distinct AsyncLocalStorage values and wake their
thenables from a third value, driver, in either order. Each first render
sees its caller. On the pin, Fizz Node, Fizz edge with global storage
and Flight Node restore the original caller on retry. Fizz browser,
Bun and edge without global storage see driver. In 19.3.1 all six see
driver. Each completed body identifies its own request in wake order.

TLA tree/l4/fizz-platforms/RequestStorage.tla#WakeContext

<a id="b2"></a>
### B2: Pull, inspect and drain a private destination

At the pin, `renderToStream` starts unfinished with one root, pending
and pinged task. `renderNextChunk` returns inline content for a ready
boundary or a fallback with the reported digest for a throw. Either
finishes and repeated pulls return empty strings. With a pending child
the first pull yields the shell. Another yields nothing with one pending
task, no root or ping and `hasFinished` false. Resolution pings that
task. The next pull publishes its segment once, clears the counts and
finishes.

TLA tree/l4/fizz-platforms/PrivateFizz.tla#PullDrain

<a id="b3"></a>
### B3: Drain buffered handoff even after finish

After pulling a pending shell, `abortStream` reports the reason once,
clears the counts and sets `hasFinished`. The next pull still returns
the client handoff with the reported digest. A further pull is empty.

TLA tree/l4/fizz-platforms/PrivateFizz.tla#AbortAfterShell

## Sources

- OBSERVED B1, `Source packages/react-server/src/ReactFizzServer.js:602@bd1b10d8245d`, `Source packages/react-server/src/ReactFizzServer.js:6577@bd1b10d8245d`, `Source packages/react-server/src/forks/ReactFizzConfig.dom-node.js:27@bd1b10d8245d`, `Source packages/react-server/src/forks/ReactFizzConfig.dom-edge.js:18@bd1b10d8245d`, `Source packages/react-server/src/forks/ReactFizzConfig.dom.js:16@bd1b10d8245d`, `Source packages/react-server/src/ReactFlightServer.js:8334@bd1b10d8245d`, `Source packages/react-server/src/forks/ReactFlightServerConfig.dom-node.js:26@bd1b10d8245d`.
- OBSERVED B2 and B3, `Source packages/react-server-dom-fb/src/ReactDOMServerFB.js:47@bd1b10d8245d`, `Source packages/react-server-dom-fb/src/ReactDOMServerFB.js:86@bd1b10d8245d`, `Source packages/react-server-dom-fb/src/ReactDOMServerFB.js:90@bd1b10d8245d`, `Source packages/react-server-dom-fb/src/ReactDOMServerFB.js:106@bd1b10d8245d`, `Source packages/react-server/src/ReactServerStreamConfigFB.js:57@bd1b10d8245d`.

## Invariants

WakeContext fixes the two store histories and completion order.
PullDrain and AbortAfterShell distinguish a finished destination from
an empty one. The host checks all six debug counters, including zero
queued boundaries at every sample, the exact callback object and
publication or handoff instructions.

## Model

RequestStorage uses manually pinged thenables and wakes immediately
after both subscriptions, without waiting for another host task. Node
runs the browser and edge adapters with edge storage installed before
module load in one case. Bun uses its own runtime. The Flight probe reads
the root string row. The observation concerns caller storage visible to
components, without inspection of private request objects.

PrivateFizz drives the pin's development or production FB bundle with
the matching development flag and four dynamic transition flags disabled.
It samples before pulling, after two pulls, after a wake, abort or no
action and after two more pulls. The release has an absence branch.

## Rulings

R-276 bounds the cases. R-277 records the private surface and R-278 the retry context change.

## Verification and completion

Run `pnpm check --only RequestStorage --only PrivateFizz`. After
`pnpm build react`, `pnpm build flight`, `pnpm build fizz` and
`pnpm build fizz-platforms`, choose the matching replay.

- B1 — `pnpm exec vitest run tree/l4/fizz-platforms/platforms.test.mjs -t 'platform'`
- B2, B3 — `pnpm exec vitest run tree/l4/fizz-platforms/platforms.test.mjs -t 'private fb'`

The platform replay includes the Bun and Flight targets. The private
FB replay uses Node and the current platform build.

<!-- Ruling records -->

## R-276

Q69 checked bound under Q4. RequestStorage reached 96 distinct states
and rejects unconditional caller restoration. Each source and mode
accepts twelve traces and rejects twelve foreign context substitutions.
PrivateFizz reached 30 distinct states. Premature completion and dropped
handoff fail their properties. Each mode accepts four pin traces and one
release control and rejects one altered drain per trace.

## R-277

INTENDED under Q4, driver ruling on B2 and B3. The FB server is a
private build. React 19.3.1 supplies no corresponding package in the
harness or pull interface on its Node server. Its public string render
succeeds. Only the pin exercises the private destination.

## R-278

INTENDED under Q4, driver ruling on B1. The pinned Node and storage
enabled edge forks explicitly capture caller context for a later ping.
The release preserves the resolver context in this experiment. The
difference concerns the visible enclosing store. Both deliver each
request's own body. The bound assumes snapshot support where enabled
and makes no claim for timers or native Promise propagation.
