# Evaluated server elements and client host observations

**Type:** Explainer
**Status:** Draft
**Systems:** Flight webpack Node production, React DOM production
**Date:** 2026-12-11

## Intent and status

Proposed Q69 disposition for the evaluated server elements/lazy
components, client host elements and fixed render inputs row in the
[coverage matrix](../docs/support/flight-wire-coverage-matrix.md).
The row remains open. [LLP 0237](0237-flight-evaluated-host.explainer.md)
checks a fixed synchronous tree. This candidate adds a finite public
correspondence for the successful suspended picture path.

## Behaviour

### B1: Compare evaluation and host context on one finite family

This is a prose-only evidence boundary. Cross four fixed child component
outcomes with two keyed host parents. Each child receives the same fixed
`label` prop, `$🍐`. The outcomes are a synchronous return, one
successful retry of `use` with a stable native Promise, one successful
async return after awaiting that Promise, and one public `lazy`
initializer that resolves to a module with a synchronous default
component. In each pending case the producer publishes its root before
the gate is released. The fixed gate result or lazy module is independent
of transport and mount timing.

The `section` parent has an evaluated keyed `b` followed by a keyed
`i`. The `picture` parent has a keyed `source` followed by the evaluated
keyed `img`. The image has a stable URL and carries the label in `alt`.
The latter parent exercises the producer's picture scope, which outlines
its children and suppresses the ordinary image preload. The eight cases
compare exact words, including the root key, the composed
`component,host` key, the independent sibling key, attribute values,
ordered children and dollar escaping. They also check the server
call count and input and compare the decoded root and immediate host
roles. The suspended child payload is checked on the wire and through
React DOM's observation of the child after reveal.

| Child outcome | Section rows | Picture rows |
| --- | --- | --- |
| Synchronous | `0` with inline children | `1,0` with root reference `$1` |
| `use`, async return, or `lazy` | `0,1` with child `$L1` | `1,0,2` with root reference `$1` and child `$L2` |

For all eight cases early demand starts before delivery and waits for
the root LF. A fresh client Suspense boundary mounts the decoded root
before EOF. The three suspended variants show the fallback before the
late row and across its incomplete prefix. Successful continuation
then commits the ordered hosts, their attributes and text. A second
run for each case sends the word bytewise, ends the stream, then first
demands and mounts. It checks the same final DOM. The fixed host
observations are the subtree's tags, attributes, text, child order and
HTML namespace. There are no retained history reads, updates or
hydration. A fallback is an intermediate observation.

### B2: Distinguish delivery of the root from completion of its lazy child

This is a prose-only distinction between observation roles. In LLP 0237 the root LF makes all observed
paths readable, so one decode step can be followed by the fixed host
commit. Here the ordinary outline resolves the child-list reference
used by the root. That list can already contain a lazy wrapper whose
chunk is still pending. In the picture witness the receiver can hold the
complete row 1 and deliver the root on row 0 while row 2 is still owed.
A renderer opening that child path can suspend even though the root
callback has successfully returned. EOF and final commit are separate
events in this composition too.

### B3: Preserve the owner and ordered child path through reveal

TLA tree/l4/flight-wire/FlightPictureLazy.tla#Owners
TLA tree/l4/flight-wire/FlightPictureLazy.tla#Reads
TLA tree/l4/flight-wire/FlightPictureLazy.tla#Observed

For the three fixed successful suspended picture outcomes, row 0 owns
the ordinary reference to row 1. Row 1 carries the source at index 0
and the lazy edge to row 2 at index 1. The producer publishes row 2
after gate release. FIFO receipt and the root LF gate demand delivery,
and full target receipt gates the completed read and host commit.

The early replay receives the outline before finishing the root row,
observes one fulfilled root callback, and mounts a fallback before
release. The fallback stays visible across an incomplete target row.
After the target LF, React DOM commits the ordered picture subtree
while the input is still open. A public `React.Children.forEach` read
of the same decoded children yields the unchanged source element and
the actual resolved image element with key `component,host` and the
fixed props. The late replay makes that read after EOF and before
mounting, so the renderer sees a child that the public read has already
opened. Both orders check the same ordered host path, attributes and
HTML namespace.

### B4: Service the producer, transport, read and render roles

TLA tree/l4/flight-wire/FlightPictureLazy.tla#Service

With weak fairness of producer progress (including release of the fixed
gate), FIFO transport, demand and read, and render progress, the finite
model reaches EOF, a completed child read and a completed host commit.
The fallback is a possible intermediate commit for a mount while the
child is still pending. The public runs witness both sides of EOF and
the early fallback cut. The fairness assumptions apply to the model.

## Sources

- At the pinned React source, `ReactFlightServerConfigDOM.js`
  `getChildFormatContext` adds picture scope and `processImg` reads
  it. `ReactFlightServer.js` `renderElement` takes the format change
  through `outlineModelWithFormatContext`, which creates and retries
  a task for the children. `renderModel` captures the suspended
  node's key path, implicit slot, format context and thenable state
  for its new task. `processServerComponentReturnValue` also handles
  the async return through `createLazyWrapperAroundWakeable`.
- `ReactFlightClient.js` parses the ordinary outlined reference and
  the lazy marker through distinct paths in `parseModelString`.
  `createLazyChunkWrapper` supplies the initializer that reads the
  target chunk. `ReactChildFiber.js` resolves a lazy child during
  reconciliation.
- [Public production replay](../scripts/check-flight-evaluated-host-boundary.mjs)
  checks the stamped server, client and DOM path with ordinary FIFO
  delivery of the producer's words and normal end.

## Invariants

- INV-PICTURELAZY-OWNERS — TLA tree/l4/flight-wire/FlightPictureLazy.tla#Owners
- INV-PICTURELAZY-READS — TLA tree/l4/flight-wire/FlightPictureLazy.tla#Reads
- INV-PICTURELAZY-HOST — TLA tree/l4/flight-wire/FlightPictureLazy.tla#Observed

## Model

The trace projects each captured wire row onto its owner, reference,
key and payload roles. Any proper nonempty prefix of the current row
uses the same abstract state. The replay checks complete bytes and
observes the target element and DOM independently. The model allows
abstract ordering of demand, receipt, read, mount and EOF, and the
six captured picture traces match steps of that model. The source of
the contextual relation is the producer's outlined children and the
consumer's ordinary-reference lookup followed by lazy chunk read.

The public checkpoint for a pending target is the renderer's fallback.
The completed public read exposes the resolved element, with the late
run also exercising lookup after earlier receipt. Neither checkpoint
exposes the producer task's saved slot, key path, format context or
thenable state, or the consumer's intermediate chunk initialization
and retry transitions. A correspondence for those internal states
would need an additional source-level relation tracking task
registration and restoration, lazy target identity through
initialization and retries, and the renderer's serviced read at that
path. The finite public projection also leaves arbitrary trees,
contexts, inputs, multiple outstanding children and render histories
outside the checked bound.

## Rulings

**Proposed Q69 ruling.** Record the synchronous LLP 0237 slice and the
successful suspended picture slice. The added bound is one fixed
picture, one outlined two-child list, one lazy target, one successful
gate resolution and one fresh mount for each of the three stipulated
author outcomes. The broader matrix row stays open. This proposal
preserves R-088 and supplies no optional Q61 lift or cutoff.

## Verification and completion

With lock-matched dependencies, prebuilt pinned bundles and
Everystate 0.4.7:

```sh
sync=l4/flight-wire/FlightEvaluatedHost
picture=l4/flight-wire/FlightPictureLazy
pnpm --config.verify-deps-before-run=false --offline check \
  --only "$sync.cfg" --only "$sync.alt.cfg" \
  --only "$picture.cfg" --only "$picture.alt.cfg" --jobs 4 --workers 1
node scripts/check-flight-evaluated-host-witnesses.mjs
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-evaluated-host.mjs <stamped-.react-dir>
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-evaluated-host-boundary.mjs <stamped-.react-dir> <everystate>
```

The picture checker exercises separate safety and liveness configs.
Named controls detach the child target, deliver on the outline LF,
reverse the ordered hosts and remove each role's service fairness.
Captured trace controls detach the target, move the completed read to
root delivery and reverse the ordered hosts. Those controls edit only
the trace or model. All production inputs follow the successful path.

Everystate 0.4.7 passed both safety and liveness configs for each
model. All five synchronous controls and all seven picture model
controls failed their designated properties. The synchronous replay
passed 852 mounts and its six model reachability witnesses were
reached. The boundary replay passed 16 mounts. Six captured picture
traces conformed and all three edited trace controls were rejected.
The LLP reference and pairing checks passed.
