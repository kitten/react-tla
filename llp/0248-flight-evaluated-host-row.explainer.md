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
checks a fixed synchronous tree. The additional public evidence below
locates the first missing composition for a row-level bound.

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

This is a prose-only proof gap. In LLP 0237 the root LF makes all observed
paths readable, so one decode step can be followed by the fixed host
commit. Here the ordinary outline resolves the child-list reference
used by the root. That list can already contain a lazy wrapper whose
chunk is still pending. In the picture witness the receiver can hold the
complete row 1 and deliver the root on row 0 while row 2 is still owed.
A renderer opening that child path can suspend even though the root
callback has successfully returned. EOF and final commit are separate
events in this composition too.

The first missing relation is from the producer's contextual child-list
outline and suspended child task to the client's ordinary reference
and lazy chunk at that same ordered path. It has to track the outline's
format scope and registration, the retry's saved key path, slot and
format scope, and the lazy target's pending, resolved and read states.
In particular it must preserve the association between the lazy edge
and the eventual element, whether delivery or the first render read
initializes the target first, without charging root fulfillment as
terminal child delivery. The public probes show this separation and
observe the eventual host result. They sample cuts and do not establish
that relation and its service across the admitted lazy and contextual
work. The sync model's one-word ownership and decoder states cannot
represent it. Increasing its byte or tree bound leaves the missing
transitions absent.

[LLP 0111 B1–B4](0111-flight-quiescent-render.explainer.md#b1-every-decoded-read-factors-through-the-completed-equivalence)
takes congruent completed reads and serviced commit correspondence as
premises. The R-088 instance in
[LLP 0111 B5](0111-flight-quiescent-render.explainer.md#b5-certify-the-r-088-primary-tree-on-the-pinned-dom-path)
does not establish those premises for a lazy path under a contextual
outline. Given the missing decoder relation, the remaining requirement
would be to justify that the renderer reads the completed lazy result
and replaces the fallback with the derived ordered host subtree under
the admitted service. Equal sampled final DOMs cannot discharge those
premises.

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

## Rulings

**Proposed Q69 ruling.** Keep the evaluated elements and host observation
row open. LLP 0237 retains its existing checked scope. The eight-author
comparison is diagnostic evidence for the missing contextual
outline–lazy task–render read composition. It supplies no additional
bounded closure, cutoff, R-088 amendment or optional Q61 lift.

## Verification and completion

From the lock-matched checkout with the prebuilt pinned bundles and
Everystate 0.4.7 available:

```sh
model=l4/flight-wire/FlightEvaluatedHost
pnpm --config.verify-deps-before-run=false --offline check \
  --only "$model.cfg" --only "$model.alt.cfg" --jobs 4 --workers 1
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-evaluated-host-boundary.mjs <stamped-.react-dir>
```

Both existing configs passed and all five existing mutants failed their
designated properties. The new replay passed 16 productions and mounts,
with words of 170–231 bytes and producer row counts of one to three.
These executions are public API samples. The checker's exhaustive
result applies to the existing synchronous model.
