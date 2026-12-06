# One producer-word certificate across Flight result families

**Type:** Explainer
**Status:** Active
**Systems:** Plan 9 round 3, pinned webpack Node main production transport and client (Q18)

## Intent and status

Generalize the [LLP 0107](0107-flight-ordinary-certificate.explainer.md)
certificate from one family to a reusable composition rule at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. The rule combines
already audited family contracts in one response. It names
occurrence roles, logical owners, endpoint order, reservations and
framing, retained grants, terminal and service owners, and all Q63
call observations. It then states one explicit proof disjunction for
each fixed input: the input is in the covered domain, it has a named
open role, or it is the Q64 failure.

The new result is a cross-family closure. One token induction bounds
reservations across interleaved walks of the ordinary, symbol,
collection and iterator families. One rank induction grants every
destination from retained answers, including registry symbol
definitions that legitimately arrive after their first reader. An
abstract model checks these rules, a Q64 control and fault controls.
This advances Q62 coverage. It does not close Q62, give a qualified
pass or supply a Q60 cutoff.

## Behaviour

### B1: Classify every occurrence before scheduling

Prose-only. Fix the binding, mode, configuration, authored input,
external outcomes and the consumer call domain (how many `next()`
calls each reader makes). Compute the certificate from these alone.
It has four parts:

1. **Logical owners.** The root, each distinct native Promise, each
   iterator handle with its item ordinals `1..n` and terminal ordinal
   `t = n+1`, each constructor destination, and each authored
   allocation that the family LLP admits as an identity class.
2. **Occurrence roles.** Each produced row is a fresh definition, a
   symbol definition, a model result, a stream start, an item, a
   terminal, an ancillary row (ledger, debug, timing) or framing
   metadata. A role names its owner, its channel and an ordinal for
   a reused ID. Payload equality never identifies two owners.
3. **Endpoint order.** Each endpoint has its own FIFO word. Within
   the main endpoint the import, ledger, debug and regular queues are
   separate FIFOs (`Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`).
   The certificate records which order facts hold inside one queue,
   not a global order between queues.
4. **Certified observation.** Ordered contents, own-field presence,
   the alias partition, result status by handle, iterator items and
   terminal, and the certified outcome of every serviced call. For a
   call ordinal `k` this is item `k` for `k ≤ n`, the terminal at
   `t`, and for `k > t` the outcome that the family LLP derives from
   the author alone, if one exists.

The certificate uses no client observation. Two words may give
different IDs, reference paths, first materializations and arrival
positions. They must map into the same certificate.

### B2: Charge reservations and length fields per endpoint

TLA tree/l4/flight-wire/FlightWordCertificate.tla#ReservationConserved
TLA tree/l4/flight-wire/FlightWordCertificate.tla#FramingAdmitted
TLA tree/l4/flight-wire/FlightWordCertificate.tla#EmptySuccessor

Give each family a disjoint token set and charge each fresh
reservation to exactly one token. After every allocation prefix of
any interleaving of the walks, the post-root reservations plus the
unused tokens equal the certificate total `A`. An alias or a
repeated registry symbol spends no token. A debug outline spends its
own token on the shared counter, even on another endpoint. Each
empty length row has a later nonempty reader on its own endpoint.

### B3: Grant from retained answers, including late writers

TLA tree/l4/flight-wire/FlightWordCertificate.tla#InstallBeforeRead
TLA tree/l4/flight-wire/FlightWordCertificate.tla#GrantSound

A destination is granted only when its recipe is received and every
prerequisite is ready. Fresh text and binary definitions precede
their first reader in the regular FIFO. Registry symbol definitions
need not precede their reader. The reader waits on a pending chunk
and the symbol's arrival wakes it. Install-before-use is a lemma for
the regular FIFO, not a premise for every writer.

### B4: Terminals have one owner and EOF grants nothing

TLA tree/l4/flight-wire/FlightWordCertificate.tla#NoEofGrant
TLA tree/l4/flight-wire/FlightWordCertificate.tla#TerminalOwned

The terminal occupies ordinal `t` of its own handle after every item.
An item settles only its own ordinal. Normal end supplies no row,
no grant, no settlement and no observation.

### B5: Compare the whole observation with the certificate

TLA tree/l4/flight-wire/FlightWordCertificate.tla#CompletedAgrees

Every completed run gives the certified observation, including the
alias partition and every serviced call under Q63. The comparison
target comes from B1, not from another run. Thus any two completing
schedules in the covered domain agree. For the pinned Ordinary
Rejecting X with a serviced surplus call there is no such target,
and the check fails as Q64 records.

### B6: Completion needs separate service

TLA tree/l4/flight-wire/FlightWordCertificate.tla#EventuallyCompletes

Under complete delivery, demand, grant and call service, every
covered run completes. This needs late writers to wake their
readers. A client that waits only on writers installed before the
reader does not complete. Pairwise agreement does not imply this.

### B7: State the proof disjunction for each input

Prose-only. For a fixed input and configuration exactly one holds:

- **Covered.** Every reachable role is in the joint domain of the
  boundary contract and every listed premise is discharged by the
  cited family LLP or by B8. Then B5 holds for all legal completing
  schedules.
- **Open.** Some reachable role is outside the joint domain. The
  result names the first such role and its first missing premise,
  from the open-role table below. No claim is made for that input,
  neither agreement nor disagreement.
- **Q64 failure.** The input contains the Ordinary Rejecting X role
  and the call domain has a reader call beyond `t`. The audited pair
  disagrees. This is the single counted failure.

The classification reads only the authored input, configuration and
call domain. It does not read a run, a decoded value or whether two
outcomes agree. A missing role is never covered by default, by
bounded evidence or by silence.

### B8: Close the joint domain by two inductions

Prose-only. The covered domain is wider than each family alone
because two inductions compose the families.

**Token induction.** The families consume disjoint tokens: Promise,
binary and long-text slots (LLP 0107), registry keys (LLP 0133),
private collection outlines (LLP 0117), and the stream handle,
return task and yield-model definitions (LLP 0126). Every reservation
is `request.nextChunkId++`
(`Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`,
and for symbols `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`
after the `writtenSymbols` miss). Each family LLP proves that a first
visit in its walk consumes one of its own unused tokens and that every
other step in its walk reserves nothing in the stated profile. A walk
of one family does not visit the identities of another family,
because the joint domain keeps their closures disjoint except for
registry keys, which deduplicate by key. So each step consumes at
most one token, from one family, and the sum is invariant under every
interleaving of task walks and settlements. The maximum ID is `A`.
The per-family length bounds and later nonempty readers carry over,
since each definition keeps its own reader in the regular FIFO
(`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`).
If `A` and the largest length are at most `2^31-1`, LLP 0100 frames
every produced word of the input.

**Rank induction.** Give each fresh definition and each symbol
definition rank 0. Give each regular model rank 1 plus its position
in the regular FIFO. Every client wait edge goes from a reader to a
lower rank: to a definition, to a symbol definition, or to an
earlier regular model (LLP 0107 backward paths, LLP 0117 constructor
inputs, LLP 0133 B3, LLP 0110 B2 item writer closures). Rank 0
writers have no outgoing edges. The import loop can stop on a full
writable while the regular loop still writes
(`Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`).
So a symbol can arrive after its reader, but this does not add an
edge. The joint wait graph is acyclic for every legal word, whatever
the position of the import rows. The client records a waiting
destination (`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`)
and fills it when the writer resolves
(`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
Induction on rank shows each grant uses its certified recipe and
inputs. Complete receipt delivers every writer, so under service each
demanded destination is granted.

The terminal facts come from the iterator controller
(`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`).
Close does not dispatch or grant
(`Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`).
LLP 0105 then lifts the certified commits to equal completed
observations without permuting producer words.

## Boundary contract

### Joint covered domain

Use LLP 0107's main-only production profile: production, profiling
and Flight ledgers off, no debug destination, tee, temporary
references, registrations, taint, hooks or contextual work. Use a
successful Node byte-mode transport and a retained ordinary main
response. The root is an addressable record. Its reachable values
are any finite combination of:

- LLP 0107 addressable records, dense arrays, ordinary leaves and
  successful native Promise fields, with fulfillments in this list
  except the iterator field;
- valid Dates and registry symbols at ordinary field, index or result
  slots, as in LLP 0133;
- closed-outline Map and Set values of LLP 0117, with no Date or
  symbol reachable through their lists;
- at most one root field holding an LLP 0126 single-shot generator or
  an LLP 0130 repeatable X, with outcome trees that are fresh,
  disjoint from every other authored identity and free of symbols.
  The iterator succeeds, or it is Ordinary Rejecting X under the
  LLP 0130 B6 capacity premise for the flush that sees E.

The call domain fixes each reader's number of `next()` calls. For
Ordinary Rejecting X every reader makes at most `t` calls. All family
premises hold: representable IDs and lengths, stable storage,
successful allocation, complete FIFO delivery, and service of demand,
grants and calls. These premises restrict the proof, not Q62's legal
schedules.

### Open roles

Each row is outside the joint domain. The second column is the first
missing premise. The list is not complete. A role not in the joint
domain and not listed here is also open.

| Open role | First missing premise |
|---|---|
| Development, profiling, timing or replay with symbols, collections or iterators | A reservation and length inventory for those diagnostics in symbol, collection and iterator walks. LLPs 0109 and 0113–0118 cover the ordinary DAG only |
| Active ledgers outside the LLP 0112 B12–B13 capture family | Declaration, emission and total completion for other ledger kinds, nesting and writes |
| Split debug endpoints outside the LLP 0119–0124 shapes | Joint endpoint service with ordinary, symbol or sequence writers |
| Iterator yields that share an identity with other values, or first-seen objects in yields | An address and writer certificate for a first materialization inside an item |
| Symbols or Dates inside collection lists, or collections inside iterator outcomes | A walk and token proof for those placements |
| Ordinary Rejecting X with a capacity stop while E and a regular suffix are queued | A producer certificate for that queue state |
| Accepted abort with different prepared partitions | A comparison of partitions across legal producer choices (LLP 0108 covers fixed cuts) |
| Failing or canceled object streams, native byte streams and BYOB | The completed observation at different consumed cuts, and native demand service |
| Lazy, thenable, weak and suspended component roles; Error as data | Role classification, writer and retention proofs and an alias certificate |
| Blob and FormData shared identity, partial or resumable responses, interrupted transport | A constructor identity certificate, a partial lifecycle rule, and a designated observation for interrupted runs |
| Module, argument, temporary reference and server element roles | Per-mode reachability and writer ownership within Q18 |

### Q64 failure

The pinned Ordinary Rejecting X freezes the frontier at
`F = max(t, calls by each reader at the latch)` (LLP 0130 B7). A
call beyond `t` rejects or reads done, depending on the schedule
(LLP 0130 B8). The certificate has no author-determined outcome for
it. Q64 allows only this case as a failure. It stays failed and
counted. The LLP 0130 B11 paper rule gives a certificate, but it is
not the pinned behavior.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`
  advances the shared request counter, and
  `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`
  reuses or reserves a registry symbol ID.
- `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`
  reuses a registered path before descending again.
- `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  queue fresh text and binary definitions.
- `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`
  writes import rows first and stops that loop on a full writable.
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  then writes regular rows with the local destination.
- `Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`
  serializes the iterator start, items and return.
- `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`
  resolve, wait for and fill references.
- `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`
  implement iterator slots, the terminal and the error latch.
- `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`
  closes the response without advancing framing.
- Family contracts: LLPs [0100](0100-flight-row-completion.explainer.md),
  [0105](0105-schedule-reduction.explainer.md),
  [0107](0107-flight-ordinary-certificate.explainer.md),
  [0110](0110-flight-iterator-service.explainer.md),
  [0117](0117-flight-mixed-collections.explainer.md),
  [0126](0126-flight-iterator-producer.explainer.md),
  [0130](0130-flight-repeatable-iterator.explainer.md) and
  [0133](0133-flight-date-symbol.explainer.md). Ledger, split endpoint
  and development contracts are LLPs
  [0109](0109-flight-development-resources.explainer.md),
  [0112](0112-flight-ordinary-end-to-end.explainer.md) and
  [0119](0119-flight-split-greeting.explainer.md)–[0124](0124-flight-split-halt-pressure.explainer.md).
  This LLP uses them only for the roles in the open-role table.

## Invariants

Reservations are conserved across the joint walk. Every grant has
its prerequisites. EOF grants nothing. Completed runs equal the
certificate fixed before scheduling, except the Q64 case.

## Model

`FlightWordCertificate` is an abstract model of the joint domain.
Its producer walks the root and then the Promises in any settlement
order. One shared container holds every binary, text and symbol leaf.
The first Promise walk to reach it materializes it, and later walks
refer to it. The root also holds each symbol, so later walks meet
each symbol again. Definitions enter the regular queue before their
reader. Symbols enter the import queue. Either queue head can be
written next, which over-approximates the import loop stop. One
iterator handle has items, a terminal and two readers with fixed
call counts. The error latch follows LLP 0130 B7. A debug outline
reserves on the shared counter and is written to its own endpoint.
It checks the LLP 0109 B1 accounting rule for the open development
role. It does not put debug output in the covered production domain.

The certificate in the model is computed from the constants:
`CertCall`, `CertHandles`, `CertLeaves` and the single holder class.
The main profile has two Promises, an empty binary leaf, one symbol,
an iterator with zero items and a surplus call, and one debug
outline. The alt profile has one Promise, binary and text leaves,
one symbol and Ordinary Rejecting X with one item and no surplus
call. The zero profile has only the root.

Witnesses show that a symbol can arrive after its reader, that the
first materialization moves to the second Promise, and that a call
can precede the terminal. The Q64 control adds one surplus call to
the alt profile. `CompletedAgrees` then fails with reader A's third
call rejected at frontier 3, where the certificate has no rejecting
outcome. The B11 control with the same calls passes.

The finite profiles are regression checks of the abstract rules.
The universal claims are the B8 inductions and the family LLPs. The
model is not a Q60 bound and its traces are not claimed concretely
reachable.

## Rulings

Q1–Q64 and R-088 are unchanged. Q64 remains one counted FAIL with
its exact allowance. Q62 remains open with no qualified pass. Q65 is
next.

## Verification and completion

Run the model checks:

```sh
sh scripts/check-flight-word-certificate.sh <new report dir>
```

The script runs the main, alt and zero profiles, the three witnesses,
the Q64 control (exactly one allowed failure), the B11 control and one
fault control per property. `pnpm check` runs the repository mutants.
Run `pnpm check:llp-refs` and `pnpm check:pairing` on the exact
committed archive.

The joint domain does not cover the open roles. Q62 still needs an
all-orders proof or a Q60 justified bound for each of them. The full
authored round trip and the Q61 renderer correspondence remain
separate.
