# Successful Flight Error values with fixed authored metadata

**Type:** Explainer
**Status:** Draft
**Systems:** finite verification, pinned webpack Node main Flight, production and development

## Intent and status

Propose finite producer and observed-role credit for the Error-as-data
matrix row. Use the successful public server and client paths from
[LLP 0093 B8](0093-flight-wire.explainer.md#b8-production-error-data-loses-its-authored-message)
and [R-084 through R-086](0093-flight-wire.explainer.md#r-084).
The bound includes two successful controls that locate the limits of
authored identity preservation.

## Behaviour

### B1: Derive the ordered writer inventory

Prose-only for repository pairing. The standalone model checks `Inventory`.
The word oracle ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/text/fixtures/error-data-profiles.mjs`) fixes five
authors in each mode. Every Error has an explicit two-frame stack. The
server filter keeps one frame. The default environment is `Fixture`.
The AggregateError has an empty message, name `HarvestError` and authored
environment `Orchard`. All other messages are fixed nonempty strings.

| Author | Sites and order | Development model row order |
| --- | --- | --- |
| Root | One Error at the response root | 1, 0 |
| Homed | Distinct equal-metadata Errors in fields `a,b`, then array sites `[b,a,a]` | 1, 2, 0 |
| Aggregate | AggregateError, its repeat, its inner Error, then its cause record. Both aggregate entries use the inner Error | 1, 3, 2, 4, 0 |
| Cause first | Same aggregate graph with the ordinary cause field first | 1, 3, 2, 4, 0 |
| Unhomed | One Error at two colon-key sites, then at `home` and `alias` | 1, 2, 3, 0 |

Development precedes these rows with its actual `:N` time origin. Check
that prefix separately and compare the remaining bytes byte for byte.
In production every word consists of row 0 alone. Every constructor
occurrence uses bare `$Z` and allocates no outline. A registered ordinary
site still supplies later aliases via its path. In development each
constructor occurrence gets its own `$Z<id>` metadata outline. At the
aggregate site, outline cause row 1, then reserve entries row 2. The
first entry outlines inner metadata row 3 before row 2 emits. Outline
aggregate metadata row 4 last. Its escaped `$$1` and `$$2` decode to
strings for the secondary revival in the constructor. The aggregate
root recipe is written after all prerequisites. The public capture
requires ordinary sink completion and zero `onError` calls.

### B2: Observe constructor destinations and metadata on demand

Prose-only for repository pairing. The standalone model checks `Publication`.
A `$Z` occurrence owns an Error at its materialization site. Development
`$Z<id>` reads a metadata recipe and creates the Error at the consuming
site. Ordinary references target the resulting values, including the
ordinary root aliases and `$2:0` in the development aggregate graph.
The two first homes of the equal-metadata pair own distinct Errors.
Their three array aliases must resolve to the appropriate home.

Production yields an Error with the exact generic message and synthetic
stack, and no cause, entries, environment or digest. Development yields
the expected Error or AggregateError prototype, name, message or
empty-message fallback, environment, the kept frame with its coordinates
and no dropped frame. The aggregate cause has the expected content.
The new AggregateError's entries preserve both references to the one
inner Error at `$2:0`, also exposed by the root `inner` field. The
aggregate-first author shares the cause with the later ordinary root
field via `$1`.

Two successful graphs bound the identity claim:

- The server skips first path registration when the property name
  contains a colon. In both modes, the two earlier sites and the first
  ordinary home each own a separate Error, even though all four authored
  sites reference the one Error. Only the later `alias` shares `home`.
  Development spends three metadata outlines. The site partition in
  table order is `[1,2,3,3]`.
- In development, cause-first already wrote the ordinary record inline
  when Error metadata calls `outlineModel` for the cause. Task creation
  gives the record a new ID and the client constructs a second record
  from that row. The root cause field and revived `aggregate.cause` are
  distinct, with equal content. The aggregate and inner Error aliases
  still hold. Production has no revived cause site under R-084.

### B3: Demand and read under accepting FIFO service

Prose-only for repository pairing. The standalone model checks `Completes`.
Offer one complete word, pipe before or after offer, receive arbitrary
nonempty FIFO slices, and end after full delivery. Two designated root
demands and their observations can occur on either side of EOF. A
partial root cannot satisfy demand. Once the full word is available,
normal EOF preserves the recipes and any already published value.
Repeated demand observes the same root and constructor destinations.

## Sources

[LLP 0093 B8](0093-flight-wire.explainer.md#b8-production-error-data-loses-its-authored-message)
and the [error and field projection replay](0093-flight-wire.explainer.md#error-and-field-projection-replay)
supply the existing production redaction and development projection
controls. At pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`,
`ReactFlightServer.js` lines 5039–5109 place lookup and path registration
before the Error branch. Lines 3454–3512 and 4216–4250 assign and run
outline tasks. Lines 5470–5513 define the Error recipe and production
token. `ReactFlightClient.js` lines 2664–2704 initialize the referenced
model before mapping it. Lines 3201–3215 and 4259–4369 reconstruct the
Error. [LLP 0100](0100-flight-row-completion.explainer.md) gives the framing
argument for complete row dispatch.

## Invariants

`Inventory` checks the exact offered inventory, installed FIFO prefix
and complete end. `Publication` checks that demand sees a complete
inventory and the required owner partition. `Completes` requires EOF
and both observations. These properties belong to the standalone model.

## Model

The [standalone model](../tree/l4/flight-wire/FlightErrorDataBound.tla)
reduces byte receipt to dispatch frontiers, with a partial state on
the approach to each LF. A delivery can jump to any later frontier.
For these line words, there is no application recipe change within an
incomplete row. Development time origin is an ordered prefix without
an Error destination. All model prerequisites occur before root
dispatch and every row in the inventory is needed for the specified
production and diagnostic comparison.

The checker driver ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/flight/cases/text/error-data-bound.mjs`)
walks the expected ordered row recipes, registers each constructor site,
and follows only references to already materialized destinations. It
checks the secondary diagnostic dependencies and derives the symbolic
owner partition separately from the expected partition. The TLA+ model
checks transport and service around that finite inventory. It allows
service between abstract dispatch frontiers even when concrete JS would
process those frontiers within one callback. Each nonstuttering step
advances a bounded frontier or one-shot event. Weak fairness of their
union excludes stopping with a successor enabled. This is a successful
service assumption. The public replay checks actual serialization,
revival, metadata and identities. It supplies concrete evidence for
the word oracle and samples the byte partition space.

No cutoff is claimed. Moving a first occurrence can change the
ordinary home, the outline inventory and the observed identity
partition. The finite model uses the exact writer recipes and does
not model arbitrary JS execution or imply a serializer refinement.

## Rulings

**Proposed checked-bound ruling.** Accept bounded producer and observed-role
credit for the root, homed and aggregate-first authors in B1, at the
pinned webpack Node main public API in both modes, under the projection
in B2 and accepting FIFO/EOF service in B3. In development this
includes filtered diagnostics, aggregate entries and the shared cause
in the aggregate-first layout. In production it includes the generic
constructor and the aliases left visible by redaction. The cause-first
and unhomed profiles certify the exact positive output and observed
partitions of those controls. The two splits in B2 obstruct any ruling
that promises authored identity preservation at those placements.
Credit is confined to the listed graphs, writer words and demand
programs. Other graphs, diagnostic forms, pressure and parallel
channels remain outside this bound.

## Verification and completion

Run with a stamp- and lock-matched offline checkout. The public source
script launches the producer with the Node `react-server` condition
and the consumer with the ordinary Node conditions.

```sh
pnpm --config.verify-deps-before-run=false --offline flight error-data-bound -- <new-report-dir> <everystate-binary>
for mode in production development; do
  pnpm --config.verify-deps-before-run=false --offline flight error-data-source --mode $mode -- <stamped-.react-dir>
done
```

Everystate 0.4.7 explored 2,114 generated and 592 distinct states with
zero queued and checked fair completion. Controls detected reversed
inventory, premature publication, rebuilt aliases and starvation
after EOF. Witnesses reached staging before pipe, demand at a partial
root, both observations before EOF, first demand after EOF and
observation deferred until after EOF.

The stamped bundles passed 20 producer captures and 11,982 public
replays in the recorded run. Replay crosses early and late producer
pipe with observation before EOF, observation deferred until after
EOF, and first demand after EOF. Each capture is delivered coalesced,
bytewise and at every single cut, including cuts in the diagnostic
frame and UTF-8 message. Development replay counts can vary with the
printed time origin length. Every replay checks retained root identity
on a subsequent demand.

| Mode | Replays | Server bundle SHA256 | Client bundle SHA256 |
| --- | ---: | --- | --- |
| Production | 1,710 | `4efafce0e79b820c42df284119c95118f525ee57735ddfdcdd34d0b8fd2cf5dc` | `a0293199f0e02edb1d37e621518cfdad1a90bf83a6521d3c9a4b54ebb5c5b076` |
| Development | 10,272 | `9a9dd7eb4564c4c9269f6480ca6512775c752e5891e6568fc946ff05484f0b36` | `c5b2bfd8584fcaf5dba0a356ae49ae45ef0c2f747743c58a78b4fb6ec4425d3b` |
