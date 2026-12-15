# Flight metadata, ledger data and configured dependencies in one response

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, pinned experimental Flight webpack Node development
**Date:** 2026-12-11

## Intent and status

The ancillary-role row of the [wire coverage matrix](0093-flight-wire.explainer.md#wire-coverage-matrix)
needs a joint writer and completion account. This family puts active
in-band metadata, a captured ledger and real argument and model references
in one successful author. It uses the capture graph of LLP 0112 B9–B10
and the separate parser and reader lifetimes of LLP 0239.

## Behaviour

### B1: Produce both phases with stable owners

Prose-only for repository pairing. Use the matching development bundles,
accepting Node writables, normal ends, empty module maps, a non-reentrant
console sink and a stack filter that keeps no frames. The single root
has ordered fields `ui, p, data, total`. The unkeyed owner at `ui`
logs a marker with one fresh Uint8Array and returns a span with short
text. Capture the pending native Promise `p` in one bit ledger. The
capture exposes `data` and `total`. After the initial root is offered,
settle `p` with a synchronous component that returns a short string.
Independently choose whether that component writes the bit, whether the
view is empty or contains bytes 65 and 66, whether the paired endpoints
are inline or split, and whether the reader replays the log. The server
is piped immediately. The author makes one Promise retry runnable only
after the root write, so there is one fixed phase order per choice.

| Phase or role | Inline FIFO | Split FIFO |
| --- | --- | --- |
| Origin | Main N | Debug N |
| Root phase on main | K Y Q-root Q-host F-host Q-capture F-capture, then diagnostic prefix, then D-host host root | K Y Q-root Q-host F-host Q-capture F-capture D-host host root |
| Diagnostic prefix | Owner, console stack, view definition, alias recipe, W, host stack | Same prefix on debug after N |
| Promise phase | Optional Q-result Z, result owner, D-result, result | Optional Q-result Z followed by D-result and result on main. Result owner on debug |
| Producer finalization | Main | Debug then main |

The root recipe names the same task ID at `p` and `data`. The total
has a distinct ID. Its capture unit has an F edge to the Promise unit.
With a write, Q-result establishes that unit and Z records the entry,
which reaches the capture through F. Without a write there is no entry
and the bit has its identity value, false. The host F edge records
diagnostic references. Its targets supply recipes and add no entry
reachable from the capture. The W recipe consumes the console stack,
the owner and the alias to the view. The host model consumes the same
owner and its own stack. The two D rows attach at their own model IDs
and reference distinct owners. Each allocatable writer has one ID, and
an attachment and model sharing an ID have distinct occurrence roles.

Flush priority applies to a phase. In the writing author Z follows the
root model on main and precedes the Promise result. The split debug
queue is handed over ahead of the main queue at a flush. Each reader
can receive its accepted bytes at an independent pace. The binary
header and payload are adjacent in the offered word, with the alias
supplying the next byte after a zero-byte frame.

### B2: Observe the application, ledger and argument at their own frontiers

Prose-only for repository pairing. The standalone model's `Inventory`
checks installed prefixes and ledger prerequisites. `Publication`
checks the gates and values of observations already served. The
application observation traverses the host and sees its type, null
key, text and owner name, as well as the root's handle partition.
The replay subscribes through `p` and reads through `data` after EOF.
It checks handle identity and the result obtained by each read. The split case can hold the app
projection at the host dependency even after main EOF. Host readiness
requires the root and host models, the host D attachment, host owner and
host stack. The Promise result additionally needs its result model,
D attachment and result owner. In either layout, the whole ledger
declaration and any bit entry are in the main FIFO before main end.

Main end makes the total available, with a split response closing only
on both ends. A consumer may first get the total handle after main end
because the app still waits on debug. Once debug reaches the host stack,
the main-first reader observes the total without waiting for the
remaining result owner. The Promise result still waits for that owner.
Debug end alone cannot satisfy the total gate.

W can replay the marker and its revived typed view before host readiness.
Replay consumes its prior definitions, including the binary alias, once.
With replay disabled the host, result and total requirements are the
same. The configuration exercises both the argument's outline reference
and actual cross-endpoint model and attachment dependencies.

### B3: Serve finite FIFO delivery, ends and demand

Prose-only for repository pairing. The standalone model checks
`Completes`. The row quotient admits interleavings of the two reader prefixes and
ends with eventual demand for the root and specified children. The
proposed concrete transfer starts with nonempty Buffer partitions of
the offered FIFO words. Runtime checks sample partitions.
Subscriptions may be established early or after both ends. Demand and
service observe only the designated roles, with synchronous metadata
and replay callbacks that leave the response alone.

The row quotient erases bytes that do not dispatch a row. It retains
the empty-frame comma frontier and the first following byte as separate
milestones. All remaining dispatches are at LF or at the last nonempty
view byte. A callback that dispatches multiple rows maps to their
successive ordered steps. The abstraction allows independent service
between steps even when a concrete callback performs them together.
Complete FIFO consumption, ordered end after the complete word,
eventual demand and fair delivery and continuation service give
completion. The conjunction of the latter progress premises supports
weak fairness of the model's union: every step advances a bounded
frontier or a one-shot obligation, with a successor until all designated
work has been served.

## Sources

- LLP 0112 B9–B10 give the reuse-unit graph and the one-bit reduction.
  LLP 0241 gives the separate pressure result for production capture.
- LLP 0239 gives the split ownership baseline. LLP 0100 gives line and
  length dispatch, including the next input required at the empty comma.
- Console emission and the debug, ledger and model flush lanes are at
  Source packages/react-server/src/ReactFlightServer.js:7246@f732f2ad70f3
  and Source packages/react-server/src/ReactFlightServer.js:8001@f732f2ad70f3.
- Retained total settlement, debug attachment and replay use
  Source packages/react-client/src/ReactFlightClient.js:4466@f732f2ad70f3,
  Source packages/react-client/src/ReactFlightClient.js:5200@f732f2ad70f3
  and Source packages/react-client/src/ReactFlightClient.js:5327@f732f2ad70f3.
  The configured close gate is at
  Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:144@f732f2ad70f3.

## Invariants

`Inventory` checks prefix installation, ledger prerequisites and
configured close. `Publication` checks the designated role gates and
values, including the root handle partition. `Completes` checks
configured close and eventual observation of every enabled role.

## Model

The [standalone checker](../tree/l4/flight-wire/FlightMetadataLedgerBound.tla)
starts from the two-phase offered-word certificate in B1. The role
sequences follow the inventory asserted byte for byte by the public
source adapter, with N's numeric time origin validated separately.
The model does not execute serialization or revive JavaScript objects.
The source adapter checks the concrete role correspondence, including
identity, both-endpoint waits, the main-end/late-total cut and recovery
of the Promise result when the final owner arrives. The model abstracts
the host observation to a readiness gate and the root's three handle
IDs. Its result is a single projected service role. Concurrent
registrations through both aliases remain an open observation. The
native replay supplies the host field observations for the designated
early and late demand programs.

## Rulings

[Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) closes one bounded ancillary-role matrix row
for the joint B1 family and B2 observations under B3 service. The bound
covers eight authored words and both replay settings. Its role identity
and ledger value apply across the admitted FIFO schedules. The pin and
the patched build fix the metadata producers, with an origin, D
attachments and no component-performance timing pair. The bound uses
ordinary outlined reference resolution for the configured dependencies.
A temporary-reference lookup would require a different client boundary:
the public webpack Node client passes `undefined` as the temporary
reference set in `ReactFlightDOMClientNode.js:111`, even though the
Node server accepts a set at lines 157 and 195. Q18's module-loading
exclusion and the round-4 boundary for server actions still apply.
Other ledgers, configurations, producer work orders and metadata
projections would require their own writer and service correspondence.

## Verification and completion

Use the lock-matched checkout with stamped bundles, Node 24.22.3 and
everystate 0.4.7. Run from this checkout.

```sh
pnpm --config.verify-deps-before-run=false --offline flight metadata-ledger-source --mode development -- <stamped-.react-dir>
pnpm --config.verify-deps-before-run=false --offline flight metadata-ledger-bound -- <new-report-dir> <everystate-binary>
```

Use [the historical launcher recipe](0188-flight-dense-promise-alias.explainer.md#historical-source-replay)
with `check-flight-metadata-ledger-source.mjs` and
`NODE_ENV=development` to reproduce the historical captures.

Eight captures passed 128 public replays with row and bytewise delivery,
both replay settings and early and late demand. Split cases include
each endpoint ending first and both words delivered before either end.
Server and client development bundle SHA-256 hashes were
`9a9dd7eb4564c4c9269f6480ca6512775c752e5891e6568fc946ff05484f0b36`
and `c5b2bfd8584fcaf5dba0a356ae49ae45ef0c2f747743c58a78b4fb6ec4425d3b`
at React `f732f2ad70f3334c7631b4cf7da413b0471521ea`.

The standalone check exhausts the 16 initial configurations with
9,980 generated states, 4,392 distinct states and zero remaining.
The launcher writes the passing config with `Fault = "none"` and invokes
`Inventory`, `Publication` and `Completes` under `Spec`. Its controls
test first-end close, an inline ledger entry moved after the result,
early total, split Promise identity and skipped replay. Witnesses reach
the empty comma, log before root, main end before metadata, total
before result after main end and demand delayed through close. The
controls and witnesses are checker runs only.
