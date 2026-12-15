# Flight complete split greeting endpoints

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node development server and client (Plan 9)

## Intent and status

This is executable positive evidence for the complete main/debug producer row
of the wire coverage matrix, restricted to LLP 0119's synchronous split greeting.
It supplements the source correspondence and finite model with captured rows and
public client observations, not a closure of the whole producer row.

## Behaviour

### B1: Account for complete authored words by endpoint

Prose-only. Select the development webpack Node server with a write-only debug
destination and the matching client with both readables attached. Pipe main
synchronously. Render one unkeyed owner, one unkeyed span with short string
children, and one scalar console marker with either no other argument or a
fresh empty Uint8Array. The stack filter admits only the fixture file. The
capture checks the following words, using ID relationships rather than literal
IDs. There are no authored ledger uses.

| Fixture | Main FIFO | Debug FIFO |
| --- | --- | --- |
| Scalar | D(O), M | N, O, C, W, S |
| Empty view | D(O), M | N, O, C, B, A, W, S |

Main owns the root recipe M and its D attachment. Debug owns the origin N,
owner O, console stack C, replay recipe W and host stack S. In the empty
view profile it also owns B's zero-length frame and the alias A. The capture
has an origin but no component-time attachment pair. N is folded into the
opening debug prefix in the model. The fixture observes neither timing nor
profiling output.

Both producer destinations finalize, debug before main in this fixture.
That order does not constrain the client reader EOF order. Each fresh decoder
receives both complete captured words unchanged and in their own FIFO order.
The empty-view late-read case cuts immediately after the B comma, then resumes
with A on debug. It does not supply synthetic input.

### B2: Separate reading, replay and EOF

Prose-only. The app observation is a successful traversal of the decoded
host element to read its type, key and text. A root notification alone is
not that observation. With main alone the observation waits through main
EOF, and with debug alone it waits through debug EOF. Where W has arrived but
S has not, the replay-enabled console sink can already see the marker, while
the app observation still waits. The chosen cut after the empty-frame comma
has neither observation. On both endpoint-first schedules the app projection
is readable before the second EOF. The late-read schedule defers its read
until after both EOFs. A separate audit read the app successfully after both
complete words and before either EOF, for both arguments and replay settings.
EOF is not required for this app value to become readable.

The client source coordinates two EOFs over one response, with main's
ledger-total callback distinct from debug end. The fixture observes reader
ends and continued readability, not the internal close call or a ledger
counter. It observes exactly one marker-bearing console invocation on replay
and the revived empty view argument when supplied. Replay off gives no marker
invocation and preserves the tested app cuts. This does not specify formatting,
diagnostic equality, console UI, metadata or profiling callbacks.

## Boundary contract

The positive run selects only the paired healthy split endpoint configuration.
It excludes an omitted debug reader, inline debug, additional producers,
diagnostic Promise debt, active ledgers, backpressure, abnormal ends, and
arbitrary authored graphs. LLP 0095 covers a separate abstract eligible-graph
contract. This capture does not generalize that contract or prove joint
service across other producer families.

## Sources

- LLP 0119 B1–B5 state word ownership, value and replay prerequisites, end
  coordination and the finite milestones. LLP 0095 B1 distinguishes the
  configured end predicate from publications.
- `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
  gives per-readable parser state and end handling.
- `Source packages/react-client/src/ReactFlightClient.js:5327@f732f2ad70f3`
  gives the selected replay effect.

## Invariants

Reuse LLP 0119's paired invariants. No new checked TLA property.

## Model

The [split greeting model](../tree/l4/flight-wire/FlightSplitGreeting.tla)
exhausts its effective FIFO dispatch, reader-end and demand milestones.
The main, alternate and zero configs reached 72, 256 and 28 distinct states
respectively with everystate 0.4.7. The alternate includes both replay
settings and both argument choices of the capture, plus a modeled timing
option not claimed as a second executed build.

The registered model controls distinguish cross-suffix completion, first-end
close, skipped tail, read gated by replay, and replay gated by main. The
negated witnesses reach debug-first replay, main-first waiting, read after
close, and console before host tail. These are checks on the abstract model,
not inputs to the decoder. The source run asserts twelve positive schedules
across the two captures, with replay on and off.

## Rulings

[Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) evidence is limited to the exact split greeting and the twelve sampled
deliveries above. The complete endpoint row remains open, in particular for
joint service with active ledgers or other ordinary or sequence writers.
This is not a cutoff and does not change the producer-row tally.
[LLP 0244](0244-flight-split-joint-service.explainer.md#rulings) proposes a
bounded row ruling that adds two joint profiles with a Promise, an
iterator and a bit ledger.

## Verification and completion

This section owns the shared `complete-endpoints-source` recipe. Keep the
historical greeting and joint-service runs tied to their recorded revisions.

The twelve source deliveries are from archive `5e7a773b`, with
lock-matched dependencies and a Flight build stamped at that archive’s
React pin `f732f2ad70f3`. From that archive, run:

```sh
NODE_ENV=development pnpm exec node scripts/check-flight-complete-endpoints-source.mjs "$artifact_dir"
```

For the current abstract rerun, use the commands below. The current
source case instead requires a build stamped at the current `react.sha`.
The script reports server and client bundle hashes and byte length and digest
per endpoint. Capture digests include diagnostic source locations and time and
are not golden values.

```sh
pnpm --config.verify-deps-before-run=false --offline run check llp-refs
pnpm --config.verify-deps-before-run=false --offline run check pairing
pnpm --config.verify-deps-before-run=false --offline flight split-greeting -- "$report_dir"
pnpm --config.verify-deps-before-run=false --offline flight complete-endpoints-source --mode development -- "$artifact_dir"
```
