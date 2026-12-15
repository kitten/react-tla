# Bounded joint ordinary Flight production and observation

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, pinned experimental webpack Node main production Flight
**Date:** 2026-12-11

## Intent and status

Propose bounded Q69 eligibility for the successful joint main-only
production row of the [coverage matrix](0093-flight-wire.explainer.md#wire-coverage-matrix).
The bound crosses registered homes, scalar placements and iterator
roles in complete responses. It builds on
[Joint Root 9](0238-flight-joint-root-bound.explainer.md) and tests the
producer and observed roles from
[LLP 0134 B1–B6](0134-flight-producer-word-certificate.explainer.md#b1-classify-every-occurrence-before-scheduling)
together.

## Behaviour

### B1: Cross two registration homes with two scalar placements

TLA tree/l4/flight-wire/FlightJointProduction.tla#Owners.
Use distinct arrays X and Y, each `[7]`. A Set contains
X then Y. A Map maps Y to `'right'` and X to `'left'` in that order.
The root has `dag: [X, X]`, two fields `p, again` for one native
Promise, and `q` for a distinct native Promise. The first Promise
fulfills with a record containing the Set, Map, X and the same
`q` handle. After that record is published, `q` fulfills with the
Set itself.

- **Root-field home.** Root registers the Set and Map in that
  order before the DAG. X and Y first appear in the Set outline.
  The Map keys read that outline. Both results read the constructor
  destinations in the closed root.
- **Result-field home.** Root registers X in the first DAG slot.
  The first Promise's result record registers the Set and Map.
  The Set outline reads X from the closed root and defines Y.
  The Map outline reads X from the closed root and Y from the
  completed Set outline. The second result reads the Set
  destination in the first result record.

In each home, the root and the first result have separate Dates at
`2001-02-03T04:05:06.000Z` and share `Symbol.for('q69.joint.family')`.
The field placement uses ordered `symbol, date` fields first in each
record. The index placement uses one initial `slots: [date, symbol]`
field. Symbol registration is shared. Both Date slots serialize as
inline values and revive as distinct allocations with equal epochs.

### B2: Cross the homes and placements with three sequence roles

TLA tree/l4/flight-wire/FlightJointProduction.tla#FIFO.
Each of the four combinations in B1 has a variant with
no sequence, one with a native single-shot async generator (`x`),
and one with a repeatable async iterable (`X`). The sequence, if
present, is the final root field. In both sequence variants the
producer yields one fresh `{value: '$🍐'}` record and returns
`'done'`. Iterator outcomes have fresh object identities disjoint
from the ordinary graph.

Release the two settlements in order and, when present, the item
before the return. Enumerate all six order-preserving merges of the
settlement and sequence pairs. A separate production turn services
each release. Use both pipe before the gated releases and pipe after
all releases. This gives 12 authors, 52 distinct complete words
and 104 captures. The independent row recipes specify the prefix,
owner IDs, the outline contents and lookup paths, both Promise model
rows, and the iterator start, item, return outline and referencing
close. Every word has one import-first symbol definition. Each
sequence reuses its start ID for the item and close, with a separate
return outline immediately before the close. The capture must
match every byte and reach normal producer end.

### B3: Observe retained identities and service through clean EOF

TLA tree/l4/flight-wire/FlightJointProduction.tla#ServiceRoles and
TLA tree/l4/flight-wire/FlightJointProduction.tla#Observed.
Each replay subscribes to the root once, through both
sites of the first Promise and through the second Promise. It
compares field order, scalar values and native brands, the ordered
Set and Map entries, the distinct equal arrays and their aliases
through the DAG and result, both Date allocations, the registry
symbol, both distinct strong handles and their repeated sites,
the first result's shared allocation, and the bare result's
identity with the registered Set.

The single-shot program calls the one self cursor three times.
The repeatable program gets two distinct self cursors from the
factory and calls each three times. Within each group the calls
are consecutive, zero-argument and issued without waiting. Each
reader grants in call order: the item, the explicit return and a
surplus `done: true` with undefined value. The repeatable readers
observe the same retained item allocation. The surplus check
projects `done` and `value`.

For each word, exercise every partition at complete-row boundaries
and one bytewise partition. Drain with root and result demand issued
early and calls after EOF, root and calls issued early and result
demand after EOF, or everything after EOF. The no-sequence variant
uses early result demand and all-late demand. Early groups start
in the root grant. After each delivery step the driver verifies
which early grants have occurred, including absence of a root
before its complete row, absence of each result before its row,
and absence of the terminal and surplus before the close. Every
run completes the designated demand.

### B4: Complete the designated demand under fair service

TLA tree/l4/flight-wire/FlightJointProduction.tla#Finishes.
With weak fairness of transport, demand and service, every selected
word and program reaches EOF and grants each designated site. Transport
publishes and receives the complete FIFO word, attaches the late pipe
after publication, and delivers EOF after full receipt. Service
initializes received dependency-ready rows and grants requested sites.
Each group performs finitely many steps. For the B1–B3 words and the
B5 extension, each initialization dependency points to an earlier
row, so full receipt permits
initialization in row order. The pressure words in LLP 0276 use a
different topological order. Their independent later symbols can
initialize before the first result that refers to them. Each
remaining demand or grant then has a finite chain of prerequisites.

### B5: Charge a shared binary identity and outlined text slot to the first result visitor

TLA tree/l4/flight-wire/FlightJointProduction.tla#SharedDefinitions.
Extend the B1 root-field home with field scalars and the B2 successful
repeatable sequence. Keep `q` as the bare Set result. Add a third
distinct Promise, `other`, just before the sequence field. Its result
has one `shared` field. The first Promise's result appends a field with
the same name and the same authored record. That record holds one
`Uint8Array` with bytes `[0, 10, 44, 58, 255]` and one text slot holding
1,024 copies of `梨`.

Release `p` and `other` in separate turns in both orders, then release
`q`, the item and the return. The first visit registers the record
under its result field and walks the two leaves. The `o5,` and `Tc00,`
definitions take IDs 8 and 9 and immediately precede that result.
The later visit reuses the registered path, `$4:shared` or `$6:shared`.
It reserves neither definition again. The equal text observations
come from one authored slot on the shared record.

The independent recipes match both pipe schedules for each order.
Replay all B3 observations and the added result on the same schedule
as the existing result group. Check its separate handle, grant after
its row, record alias, binary brand and exact contents, and decoded
text. Exercise all complete-row partitions and bytewise delivery
with the three B3 programs and with both groups early.

## Boundary contract

Use the pinned production server and public Node main client,
same-realm native values, a healthy accepting writable, independent
gates, unchanged bytes, successful transport and normal EOF. The
pinned build enables Flight ledgers and the authors emit no ledger,
hint or diagnostic rows. Each replay waits one event-loop turn
between offers. Row partitions enumerate the ways to batch the
fixed complete rows, and the bytewise run checks cuts inside their
headers and bodies, including the UTF-8 item. The producer schedules
isolate the releases and the consumer schedules fix the demand sites.

## Sources

[LLP 0238 B1–B3](0238-flight-joint-root-bound.explainer.md#b1-produce-three-fifo-words-for-a-fixed-author)
gives the exact predecessor with one result and one `x` handle.
[LLP 0134 B8–B9](0134-flight-producer-word-certificate.explainer.md#b8-close-the-joint-domain-by-two-inductions)
gives the reservation and rank arguments and their family premises.
[LLP 0157 B8](0157-flight-repeatable-x-readers-mixed-root.explainer.md#b8-the-ledger-flag-bridge-extends-to-mx)
covers the mixed repeatable source bridge.
The [closed-outline admission audit](0096-flight-wire-collections.explainer.md#collection-row-boundary)
identifies when successful publication fails to create an actual
retained registration. Here the exact backward paths through
`$0:set` and the first result's `:set` field establish the two
registered destinations before the bare result reads them.

For B5, the ordinary path lookup and registration in
`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`
determine which visit reaches the leaves. The native binary reservation
is at `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`.
The string threshold and reservation are at
`Source packages/react-server/src/ReactFlightServer.js:5265@f732f2ad70f3`
and `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`.

## Invariants

The source checker asserts the complete word, release prefixes on
the early pipe, delivery-boundary grants, ordered observations,
alias identities and drain described in B1–B3.

- INV-JOINT-PRODUCTION-OWNERS TLA tree/l4/flight-wire/FlightJointProduction.tla#Owners checks backward dependencies, fresh reservations and sequence owner reuse.
- INV-JOINT-PRODUCTION-FIFO TLA tree/l4/flight-wire/FlightJointProduction.tla#FIFO checks publication, attachment, receipt, initialization and EOF order.
- INV-JOINT-PRODUCTION-SERVICE TLA tree/l4/flight-wire/FlightJointProduction.tla#ServiceRoles checks demand phases and call readiness and order.
- INV-JOINT-PRODUCTION-IDENTITY TLA tree/l4/flight-wire/FlightJointProduction.tla#Observed checks shared result, Set and retained item owners and the three projected call outcomes.

- INV-JOINT-PRODUCTION-SHARED TLA tree/l4/flight-wire/FlightJointProduction.tla#SharedDefinitions checks the first visitor's fresh adjacent definition IDs and the later result's dependency on that visitor.

## Model

The [word table](../tree/l4/flight-wire/JointProductionWords.tla)
is generated from the independent recipes after matching both captures
and checking all replay programs. Each entry records its author and
release order, exact word SHA-256, complete-row byte endpoints, row
kinds, physical owner IDs and directed initialization dependencies.
The model advances one complete row at a time, the prefix quotient
of row partitions and bytewise delivery. Incomplete rows leave that
prefix unchanged. Initialization and grants can interleave with prefix
advances. Replay separately checks the grants expected at each offered
cut after an event-loop turn.

The service ledger distinguishes the root, the two subscription sites
on the same first Promise, the second Promise, and three ordered call
sites on each designated cursor. The result-home alias resolves
through the first result, and the root-home alias resolves through
the root. Each cursor reads the one retained item, the explicit return
outline and the surplus completion. Scalars, ordered entries, lookup
paths inside a row and native JS identity are checked by replay.
The TLA+ model checks the corresponding owner, readiness, demand and
grant projection. The broader token and rank arguments in LLP 0134
depend on the registration premise of that family.

The B5 entries add one result site to the original result demand group.
The first visitor depends on the two complete definition rows and the
second visitor depends on the first visitor's model. Replay checks the
actual shared JS record identity, binary and text, including offers cut
inside the binary and multibyte text payloads.

`FlightJointProduction.cfg` checks 58 word entries. Its 328 initial
states cover 304 ordinary, 16 shared-definition and eight
control/pressure word, pipe and program combinations. `Owners`
checks the table's IDs, row endpoints and dependencies for both
registration homes. `FIFO` checks receipt against publication and
initialization against receipt and ready dependencies. After the
early-root grant, a late group still cannot be asked until EOF.
`ServiceRoles` checks that gate and requires each granted call after
the previous call on its cursor. `Observed` checks the paired
first-result and item owners once both sites grant, the bare result's
Set owner, and the value assigned to each call index. `Finishes`
uses the separately fair transport, demand and service actions.
For `SharedDefinitions`, both visitors reach the first-visitor branch
in different words, with the two definition rows installed before
either result is granted. Replay checks the record identity shared
by the two visits. The model compares dependency and reservation
roles at that seam.

A caller constrained to these authors and demand programs can use
the checked ownership and readiness rules under the stated service
premises. Replays can detect changes in React's actual wire,
constructor identity or callbacks at the sampled cuts. Model faults
show sensitivity of the finite predicates to particular changes.
Formal verification for a library using these rules would also need
to encode its caller, establish that every invocation satisfies the
premises, and prove that its observation follows from the projected
contract. The word-table checks and sampled source matches supply
evidence for that proof at these inputs.

## Rulings

**Proposed [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) row ruling.** Grant bounded positive producer and
observed-role eligibility for the successful joint main-only
production row at exactly the B1–B3 family. Keep the original
matrix row open beyond that bound. Preserve Joint Root 9's
separate formal scope and the existing Q64 and Q65 counts.

The immediate source residual is first materialization of a shared
Map or Set as a whole Promise result without a retained source
registration. The audited bare-first and field-first orders both
complete and preserve contents, with different alias partitions.
The written closed-outline task-root admission test can admit that
author, so a completed earlier model cannot serve as the general
registration premise for LLP 0134. A general producer argument
needs to characterize actual registration, including the bare
constructor marker branch, or explicitly repair admission.
B1 uses a registered field before every bare result lookup.

Even in the registered fragment, remaining successful cases include
other DAG shapes and outline orders, first-discovered nested
Promises, further Date and symbol slots and identity patterns,
binary and long-text reservations, and any applicable extended
mixed-root roles from the original row. The checked programs fix
one item, one explicit return, one or two readers, and three calls
per reader. Other outcome trees, stream lengths, placements,
reader counts and call timings require producer and retained
service correspondence. The 52 ordinary words place the symbol
definition first.
[LLP 0276](0276-flight-joint-production-pressure.explainer.md) extends
the model with four matched root-field-home words that test positive
backpressure and late symbol delivery. Other flush cuts, byte
partitions and schedules remain open.
The proposed ruling carries neither a Q60 cutoff nor a
renderer or Q62 grade.

## Verification and completion

Use lock-matched dependencies, native Everystate 0.4.7 and
stamp-matched artifacts for [react.sha](../react.sha).
Set `s32_artifacts` to the absolute path to those artifacts.

```sh
s32_report=$(mktemp -d)
pnpm flight joint-production-source --mode production -- \
  "$s32_artifacts" "$s32_report/JointProductionWords.tla"
cmp "$s32_report/JointProductionWords.tla" tree/l4/flight-wire/JointProductionWords.tla
pnpm check --only FlightJointProduction --timings
```

Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

The historical `f732f2ad70f3` replay regenerates the same table rows
with an archived entry-point name in the generator comment. Use
[the historical launcher recipe](0188-flight-dense-promise-alias.explainer.md#historical-source-replay)
with `check-flight-joint-production-source.mjs` to compare word rows,
byte endpoints, dependencies and hashes at that pin.

The four six-row words use 299–325 UTF-8 bytes and have two programs
with 33 partitions each. The 48 ten-row words use 357–383 bytes and
have three programs with 513 partitions each.

The replay matched 52 words across 104 captures and completed
74,136 positive replays. The original paired model covered 304 initial
word, pipe and demand combinations. Everystate generated
1,204,952 states and exhausted 337,624 distinct states.
The fault checks violate FIFO on unpublished receipt and ignored
initialization dependencies, ServiceRoles on premature late demand
and a surplus grant before the terminal grant, and Observed on a
wrong Set owner, split first-result identity and split retained item.
Removing only service fairness violates Finishes with transport
and demand fairness still enabled.

B5 adds two 13-row words of 3,547 bytes each, four captures and
32,776 public replays. Their exact byte hashes and dependencies are
recorded in the generated table.
Everystate 0.4.7 exhausted the extended graph with 3,526,532 generated
and 721,345 distinct states. All 11 controls were caught. Removing the
later visitor's dependency on the first visitor violates FIFO.
