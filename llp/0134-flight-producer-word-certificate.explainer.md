# One producer-word certificate across Flight result families

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Only the cited finite profiles earn checked credit. See the
[scope of the source arguments](0099-flight-wire-value-eof.explainer.md#intent-and-status).

Generalize the [LLP 0107](0107-flight-ordinary-certificate.explainer.md)
certificate from one family to a reusable composition rule at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. The rule combines
already audited family contracts in one response. It names
occurrence roles, logical owners, endpoint order, reservations and
framing, retained grants, terminal and service owners, and all post-rejection service
call observations. B7 then puts each fixed input in exactly one of
three classes: the exact surplus-read failure, covered, or open.

The proposed result is a cross-family closure. The token cases explain
a candidate reservation bound across interleaved family walks. The
rank cases explain a proposed grant from retained answers, including
symbol definitions that arrive after the first reader. B9
separates what this LLP explains from what it takes from the family
LLPs and from what it assumes. The abstract model checks the rules with
witnesses, premise and fault controls. Credit stays within those profiles
in Model, and the broader all-order coverage correspondence remains open.

## Behaviour

### B1: Classify every occurrence before scheduling

Prose-only. Fix the binding, mode, configuration, authored input,
external outcomes and the consumer call program. Compute the
certificate from these alone. It has five parts:

1. **Logical owners.** The root, each distinct native Promise, each
   iterator handle with its item ordinals `1..n` and terminal ordinal
   `t = n+1`, each constructor destination, and each authored
   allocation that the family LLP admits as an identity class.
2. **Occurrence roles.** Each produced row is a fresh definition, a
   symbol definition, a model result, a stream start, an item, a
   terminal, an ancillary row (ledger, debug, timing, hint) or framing
   metadata. A role names its owner, its channel and an ordinal for
   a reused ID. Payload equality never identifies two owners.
3. **Endpoint order.** Each endpoint has its own FIFO word. The main
   endpoint has six queues, flushed in this order in one flush:
   import (`Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`),
   hint (line 8065), ledger (line 8087), debug without a debug
   destination (line 8107), regular
   (`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`)
   and error
   (`Source packages/react-server/src/ReactFlightServer.js:8191@f732f2ad70f3`).
   [LLP 0135](0135-flight-flush-cut.explainer.md) B2 gives the cut of
   one flush. A false write result breaks its own loop. Capacity is
   sticky, so each later loop still writes at most one entry with the
   local destination. The exception is the ledger loop: a ledger
   entry written after a false sample returns from the flush before
   the debug, regular and error loops. The certificate takes only
   the order edges that LLP 0135 B5 makes invariant, or that a stated
   local premise supplies, not a global order between queues. In the
   covered domain the hint, ledger and debug queues stay empty and
   the error queue holds only the Ordinary Rejecting X terminal E.
4. **Call program.** The program fixes the readers and the number of
   no-argument `next()` calls of each reader. A repeatable `X` handle
   gives each factory call its own cursor
   (`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
   the read index at line 4200), so ordinals are per reader. A
   single-shot `x` handle is the result of one factory call (line
   4228), so every `next()` call on it advances one global cursor.
   The covered program for `x` has one reader. Two readers of one `x`
   handle are a different program and are open.
5. **Certified observation.** Ordered contents, own-field presence,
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

Key each token by an authored identity or slot, as in B8. Charge each
fresh reservation to exactly one unused token, whichever walk visits
that key first. After every allocation prefix of any interleaving of
the walks, the post-root reservations plus the unused tokens equal
the certificate total `A`. An alias, a repeated registry symbol or a
shared container that is already materialized spends no token. A
debug outline spends its own token on the shared counter, even on
another endpoint. Each empty length row has a later nonempty reader
on its own endpoint.

### B3: Grant from retained answers, including late writers

TLA tree/l4/flight-wire/FlightWordCertificate.tla#InstallBeforeRead
TLA tree/l4/flight-wire/FlightWordCertificate.tla#GrantSound

A destination is granted only when its recipe is received and every
prerequisite is ready. The root's prerequisites include the installed
iterator handle. The stream start row is queued in the regular FIFO
while the root walk visits the field
(`Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`),
so it precedes the root model. Fresh text and binary definitions
precede their first reader in the regular FIFO. Registry symbol
definitions need not precede their reader. The reader waits on a
pending chunk and the symbol's arrival wakes it. Install-before-use
is a lemma for the regular FIFO, not a premise for every writer.

### B4: Terminals have one owner and EOF grants nothing

TLA tree/l4/flight-wire/FlightWordCertificate.tla#NoEofGrant
TLA tree/l4/flight-wire/FlightWordCertificate.tla#TerminalOwned

The terminal occupies ordinal `t` of its own handle after every item
and uses the unit reserved with the handle, not a new ID. A return
`C` is a regular row. The rejection E of Ordinary Rejecting X is an
error-queue row at the handle ID. Under the accepting writable of
the joint domain the error loop writes E after the regular loop has
written every regular row queued before that flush
(LLP 0135 B5). The start row and the items of E's own handle are
queued before E, so E follows them. Regular rows of other owners
queued after that flush can follow E. Without the premise a stopped
regular suffix, including an item of the handle, can follow E. An
item settles only its own ordinal. Normal end supplies no row,
no grant, no settlement and no observation.

### B5: Compare the whole observation with the certificate

TLA tree/l4/flight-wire/FlightWordCertificate.tla#CompletedAgrees

The proposed certificate correspondence compares completed runs against the certified observation, including the alias partition and every serviced call under post-rejection service. The comparison target comes from B1,
not from another run. Agreement of two completing schedules would follow from that correspondence for both runs. B5 makes no claim for the surplus-read failure input or for an open
input.

### B6: Completion needs separate service

TLA tree/l4/flight-wire/FlightWordCertificate.tla#EventuallyCompletes

`EventuallyCompletes` checks completion under delivery, demand, grant
and call service in the configured profiles. The open source transfer
requires late writers to wake their readers. A client that waits only on writers installed before the
reader does not complete. Pairwise agreement does not imply this.

### B7: Classify each input exactly once

Prose-only. Fix the input, configuration and call program. Test the
three classes in this order. The first class that applies is the
result, so the classes are disjoint, and the last class takes every
remaining input, so they are exhaustive.

1. **surplus-read failure.** The input is exactly the audited pair of
   [LLP 0130 B8](0130-flight-repeatable-iterator.explainer.md#b8-extra-call-service-is-schedule-sensitive-not-an-identity-loss)
   and the surplus-read failure draft: the
   root holds only the repeatable `X` field, the generator yields one
   ordinary scalar and then throws one ordinary reason with a fixed
   digest, the writable accepts every write, and reader A makes three
   calls and reader B two. The existing surplus-read failure allowance applies
   unchanged. This LLP adds no gate row and no evidence for it.
2. **Covered.** The input is in the joint covered domain of the
   boundary contract, and its call program is admitted there. B5 describes the proposed comparison across legal completing schedules of that class, subject to the B9 premises. The
   classification reads only the input, configuration and program.
   It does not check the host and service premises. They restrict
   the claim, and B9 assumes them rather than proving them. The
   accepting writable of Ordinary Rejecting X is part of its
   configuration, so it is decided here.
3. **Open.** Every other input. The open-role table names known
   cases and their first missing premise, but an input needs no
   table row to be open. No claim is made for it, neither agreement
   nor disagreement.

Any other Ordinary Rejecting X input with a call beyond `t` is open,
not surplus-read failure. Examples are other item counts or call counts, other root
fields, Promises, symbols or collections in the same response, and
other writables. A surplus call alone shows no discrepancy: a
disagreement needs its own audited completed pair, and agreement
needs its own proof. The classification reads only the authored
input, configuration and call program. It does not read a run, a
decoded value or whether two outcomes agree. A role is never covered
by default, by bounded evidence or by silence.

### B8: Close the joint domain by two inductions

Prose-only. The covered domain is wider than each family alone
because two inductions compose the families.

**Token induction.** Key the tokens by authored identity or slot,
not by family. The key sets are disjoint by name: Promise identities
`P`, binary identities `B` and long-text slots `L` (LLP 0107; equal
text in two slots costs twice, and a slot of a shared container
counts once), collection identities `C` (LLP 0117), registry keys
`S` (LLP 0133), and for the iterator its handle, its optional return
outline and the definition occurrences of its item and return walks
(LLP 0126 B3, LLP 0130 B2 and B6).

The base keys in `P`, `B` and `L` are shared between families. An
ordinary field, a Promise result and a collection list can all reach
the same Promise, binary leaf or shared container. The request-wide
identity table
(`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`)
makes the first visiting walk, of any family, consume the token. A
later visit from any walk is an alias and reserves nothing. Registry
keys are likewise shared through `writtenSymbols`. Only the iterator
keys are private, because the joint domain makes its outcome trees
fresh and disjoint from every other authored identity.

Every reservation in the covered profile advances the one request
counter at one of four sites. `createTask` advances it
(`Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`)
for a Promise task (through `createThenableTask`, line 1680), a
collection outline (through `outlineModel`,
`Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`),
the stream handle (line 2006) and a return outline (line 2050). Long
text reserves at line 4334 in
`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`.
Binary reserves at line 4439 in
`Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`.
A registry symbol reserves at line 5371, only after the
`writtenSymbols` miss at lines 5352–5354 of the symbol branch
(`Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`).
The other counter sites belong to ledgers, debug output, import
strings, client references, weak thenables, timing and abort. The
covered profile excludes their roles.

So each walk step consumes at most one unused token, and the sum is
invariant under every interleaving of task walks and settlements.
The maximum ID is `A`. The per-family length bounds and later
nonempty readers carry over, since each definition keeps its own
reader in the regular FIFO
(`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`).
If `A` and the largest length are at most `2^31-1`, LLP 0100 frames
every produced word of the input.

**Joint authored DAG.** Let `G` have a node for each logical owner
of B1 and for each leaf, text, binary and registry symbol it reaches.
It has three kinds of edge, all fixed by the author:

- **slot edges** from a record field, an array index or a Promise
  result slot to the value stored there (LLP 0107, LLP 0133);
- **list edges** from a Map or Set to each entry of its constructor
  list, in list order (LLP 0117);
- **outcome edges** from an iterator handle to item `k` for each `k`
  in `1..n` and to the terminal at `t`, and from each item or return
  to its outcome tree (LLP 0126 B3, LLP 0130 B2 and B6).

Each family boundary contract makes its part finite and acyclic, and
the joint domain only adds shared base keys and fresh disjoint
outcome trees. So `G` is a finite DAG. Aliases are shared nodes, not
new edges.

**Rank induction.** Leaf values, fresh definitions, registry
symbols and allocations, including the handle allocation, have rank
0. A handle allocation has no outcome prerequisite. The rank of a
destination is 1 plus the height of its owner in `G`, the longest
edge path from the owner to a node with no outgoing edge. Each
destination commit reads only rank-0 inputs and destinations of
owners strictly lower in `G`, so of strictly lower rank (LLP 0107
Model, LLP 0117 constructor inputs, LLP 0133 B3, LLP 0126 B4,
LLP 0110 B2 item writer closures). E is the terminal commit at
ordinal `t` of its handle. Its owner has no outgoing edge and its
one prerequisite is the installed handle (LLP 0130 B7), so its rank
is 1. The rank is logical. It does not depend on the position of a
row in the word, on which walk first materializes a shared node, or
on flush cuts.

Row order is a separate, physical fact. It tells whether a reader
finds its writer installed or must wait, never which value a grant
uses. The client records a waiting destination
(`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`)
and fills it when the writer resolves
(`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
The order facts used are only those that LLP 0135 B5 supplies. The
regular queue is FIFO under every cut, so fresh definitions and the
start row precede their readers, and a backward model path names an
earlier regular row (LLP 0107 B2). Import rows have no invariant
edge to regular rows. A registry symbol can arrive after its reader.
The symbol row has no outgoing wait, and its reader waits and is
woken, so this is the rank-0 writer premise of LLP 0135 B5. E has an
order edge only to the start row and items of its own handle, and
only under the admitted service: the accepting writable of Ordinary
Rejecting X. E has no order edge to regular rows of other owners.

Induction on rank shows that each grant uses its certified recipe
and inputs, in every word. Complete receipt delivers every writer,
so under service each demanded destination is granted.

The terminal facts come from the iterator controller
(`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`).
Close does not dispatch or grant
(`Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`).
LLP 0105 then lifts the certified commits to equal completed
observations without permuting producer words.

### B9: Separate proof, family lemmas and premises

Prose-only. B8 rests on three kinds of support.

- **Explained in prose.** The cross-family token sum: shared base keys and
  registry keys are charged once whichever family's walk comes first,
  and the sum holds under every interleaving. The joint authored DAG,
  its logical rank and the induction over it, including late symbol
  writers and the start row before the root. The E placement after
  the start row and items of its own handle, from LLP 0135 B5 and the
  accepting writable. The B7 classification.
- **Taken from the family LLPs.** Each family's per-step charge
  lemma: a first visit reserves once at its site and other steps of
  its walk reserve nothing (LLP 0107 charging argument, LLP 0117 joint
  reservation, LLP 0133 B2, LLP 0126 B3, LLP 0130 B2 and B6). Each
  family's wait edges, installation facts and acyclic part of `G`
  (LLP 0107, LLP 0117, LLP 0133 B3, LLP 0126 B4, LLP 0110 B2). The
  client slot inductions (LLP 0110, LLP 0126 B4, LLP 0130 B3, B7 and
  B9). LLP 0100 framing, LLP 0105 schedule reduction and the
  LLP 0135 flush cut. This LLP does not reprove them.
- **Assumed.** The host and service premises of the boundary
  contract: representable IDs and lengths, stable storage,
  successful allocation, the healthy writable of LLP 0135, complete
  FIFO delivery, and service of demand, grants and calls. These
  restrict the source explanation, not all-order coverage's legal schedules. No hint emission
  and, when E exists, a writable that accepts every write are
  conditions of the covered domain. B7 decides them from the input
  and configuration, so they are not assumed here.

<a id="b10"></a>
### B10: Replay two producer orders for one shared binary and two symbols

TLA tree/l4/flight-wire/TraceProducerWord.tla#ProducerWord

For the one-byte cases of [LLP 0135 B8](0135-flight-flush-cut.explainer.md#b8),
the root has fields `o, first, second, alias`. Object `o` contains
`data, first, second` in order. The binary is a Uint8Array containing
43, shared with `alias`. The two registry keys are 1500 copies of
`a` and the string `second`. Demand the root before passing the
physical writes to the client. Check the complete authored value,
the two registry identities and the shared array by reference.

The fixture checks the exact bytes, including the alias path, then
projects the accepted rows to the certificate. The definition has ID
1 and the two imports have IDs 2 and 3. The pair becomes one definition
after its parts are checked separately. Walk the root once and choose
`FlushImp` or `FlushReg` by the next observed row. Each prefix must
agree with the model, conserve reservations and admit framing. Require
an enabled continuation until producer close and exact equality at
close. The pressured word places the definition between imports.
The trace uses producer actions only. Client acceptance is a separate
runtime check. No Promise, iterator, diagnostic or general service
claim follows.

## Boundary contract

### Joint covered domain

Use LLP 0107's main-only production profile: production, profiling
and Flight ledgers off, no debug destination, tee, temporary
references, registrations, taint, hooks or contextual work. No code
in the request emits a hint, so the hint queue stays empty. Use a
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
- at most one root field holding an LLP 0126 single-shot generator
  that returns, or an LLP 0130 repeatable X, with outcome trees that
  are fresh, disjoint from every other authored identity and free of
  symbols. A repeatable X returns, or it is Ordinary Rejecting X
  (LLP 0130 B6) with the B6 reason and digest premises.

Admitted call programs: for a single-shot handle, one reader with any
finite number of calls, all on the one cursor. For a repeatable X,
the two factory readers of LLP 0130 B1, each with its own cursor and
a fixed call count. A successful X admits any finite number of such
readers: with no Blob leaf as the only root field (LLP 0157 B12) or
beside other fields (LLP 0157 B1), and with Blob leaves beside another
iterator field (LLP 0158), as the only root field (LLP 0158 B12) or
beside an ordinary part (LLP 0158 B14). For Ordinary Rejecting X, every reader makes at most `t`
calls, and the Node writable accepts every write of the response, so
no loop of any flush stops. This is stronger than the LLP 0130 B6
premise, because here a stop in the import loop also makes the
regular loop stop after one entry, and E could then precede the
regular suffix. Also assume representable IDs and lengths, stable
storage, successful allocation, the healthy writable of LLP 0135,
complete FIFO delivery, and service of demand, grants and calls.
These premises restrict the source explanation, not
All-order coverage's legal schedules.

The following extensions widen this domain under their added premises.

- [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B10 and B12
  and [LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
  cover several returning iterator fields and successful `X` fields with any
  finite number of readers, including one such `X` as the only root field
  (LLP 0157 B12).
- [LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md) covers benign
  public Blob leaves in the outcomes of two or more iterator fields, in
  the outcomes of one single-shot or `X` field as the only root field
  (LLP 0158 B12) or beside an ordinary part (LLP 0158 B14), and several
  such leaves in one return (LLP 0158 B13).
- [LLP 0159](0159-flight-blob-root-fields.explainer.md) covers fresh unshared
  Blobs at root fields, directly or as the whole result of an unshared
  native Promise, and at the end of fresh nested record and dense array
  paths (LLP 0159 B12). It also covers Map values and Set members of fresh
  collections at root fields (LLP 0159 B13) and in such collections at the
  end of those paths, including in a Promise result (LLP 0159 B14) or as
  the whole result of a Promise (LLP 0159 B17). It covers fresh trees of
  records, arrays, Blobs, Maps, Sets and fulfilled native Promises at any
  depth (LLP 0159 B19).
- The pinned build with the ledger flag on is covered with no authored
  ledger use.

Rejecting X stays as stated here.

### Open roles

Each row is outside the joint domain. The second column is the first
missing premise. The list is not complete. By B7 an input that is not
Surplus-read failure and not covered is open, with or without a row here.

| Open role | First missing premise |
|---|---|
| Ordinary Rejecting X with a call beyond `t`, other than the exact surplus-read failure input | An audited completed pair for a disagreement, or a proof of agreement for that call program. The surplus call alone gives neither |
| Ordinary Rejecting X without a writable that accepts every write | A producer certificate when any loop in the flush that sees E can stop, including the import loop |
| Two or more readers of one single-shot handle, or a rejecting single-shot generator | A call-program semantics across readers of one shared cursor, and a rejection certificate for `x` |
| Hint emission during the request, outside the one synchronous hint site of [LLP 0142](0142-flight-ordinary-hints.explainer.md) | A hint queue inventory and its order against the other queues |
| Development, profiling, timing or replay with symbols, collections or iterators | A reservation and length inventory for those diagnostics in symbol, collection and iterator walks. LLPs 0109 and 0113–0118 cover the ordinary DAG only |
| Active ledgers outside the LLP 0112 B12–B13 capture family | Declaration, emission and total completion for other ledger kinds, nesting and writes |
| Split debug endpoints outside the LLP 0119–0124 shapes | Joint endpoint service with ordinary, symbol or sequence writers |
| Iterator yields that share an identity with other values, or first-seen objects in yields | An address and writer certificate for a first materialization inside an item |
| Symbols or Dates inside collection lists, or collections inside iterator outcomes | A walk and token proof for those placements |
| Accepted abort with different prepared partitions | A comparison of partitions across legal producer choices (LLP 0108 covers fixed cuts) |
| Failing or canceled object streams, native byte streams and BYOB | The completed observation at different consumed cuts, and native demand service |
| Lazy, thenable, weak and suspended component roles; Error as data | Role classification, writer and retention proofs and an alias certificate |
| Blob and FormData shared identity, partial or resumable responses, interrupted transport | A constructor identity certificate, a partial lifecycle rule, and a designated observation for interrupted runs |
| Module, argument, temporary reference and server element roles | Per-mode reachability and writer ownership within Node webpack |

### Surplus-read failure failure

Only the exact input of B7 class 1 is the surplus-read failure. Its pinned
frontier is `F = max(t, calls by each reader at the latch)`
(LLP 0130 B7), and A's third call rejects or reads done, depending on
the schedule (LLP 0130 B8). Its fidelity evidence is the
`FlightRejectingX` abstract model of LLP 0130 B10, whose early and
late controls reach both A3 outcomes under the pinned rule. This LLP
reuses that evidence and does not duplicate it. The failure stays
counted under the existing allowance. The LLP 0130 B11 paper rule is
not the pinned behavior and is not evidence here.

## Sources

- OBSERVED B10, `Source packages/react-server/src/ReactFlightServer.js:4433@bd1b10d8245d`.
- OBSERVED B10, `Source packages/react-server/src/ReactFlightServer.js:6559@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`
  advances the shared request counter for every task.
  `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  reserve and queue fresh text and binary definitions (lines 4334
  and 4439).
  `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`
  reuses a written registry symbol or reserves one at line 5371.
- `Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`
  creates a collection or return outline task.
- `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`
  reuses a registered path before descending again.
- `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`
  writes import rows first and stops that loop on a full writable.
  Hint, ledger and debug loops follow at lines 8065, 8087 and 8107.
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  then writes regular rows with the local destination, and
  `Source packages/react-server/src/ReactFlightServer.js:8191@f732f2ad70f3`
  writes error rows last.
- `Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`
  queues the iterator start row during the walk, then items and the
  return.
- `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`
  resolve, wait for and fill references.
- `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`
  implement iterator slots, per-factory cursors, the terminal and the
  error latch.
- `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`
  closes the response without advancing framing.
- Family contracts: LLPs [0100](0100-flight-row-completion.explainer.md),
  [0105](0105-schedule-reduction.explainer.md),
  [0107](0107-flight-ordinary-certificate.explainer.md),
  [0110](0110-flight-iterator-service.explainer.md),
  [0117](0117-flight-mixed-collections.explainer.md),
  [0126](0126-flight-iterator-producer.explainer.md),
  [0130](0130-flight-repeatable-iterator.explainer.md),
  [0133](0133-flight-date-symbol.explainer.md) and the flush cut of
  [0135](0135-flight-flush-cut.explainer.md). Ledger, split endpoint
  and development contracts are LLPs
  [0109](0109-flight-development-resources.explainer.md),
  [0112](0112-flight-ordinary-end-to-end.explainer.md) and
  [0119](0119-flight-split-greeting.explainer.md)–[0124](0124-flight-split-halt-pressure.explainer.md).
  This LLP uses them only for the roles in the open-role table.

## Invariants

Reservations are conserved across the joint walk. Every grant has
its prerequisites. EOF grants nothing. The proposed source correspondence compares a completed run with the certificate fixed before scheduling. The general comparison remains open.

## Model

`FlightWordCertificate` is an abstract model of part of the joint
domain. Its producer walks the root and then the Promises in any
settlement order. One shared container holds every binary, text and
symbol leaf. The first Promise walk to reach it materializes it, and
later walks refer to it. The root also holds each symbol, so later
walks meet each symbol again. The root walk queues the stream start
row before the root model, and the root waits for the installed
handle. Definitions enter the regular queue before their reader.
Symbols enter the import queue. Either queue head can be written
next, which over-approximates the import loop stop. E enters an
error queue. With `Accepting` it is written only once the regular
queue is empty. Without it, it can be written at any time.

One iterator handle has items, a terminal and two readers with fixed
call counts. Calls are always numbered per reader. `Repeat` only
gates the `ASSUME`: without it reader B makes no call and the
terminal is not a rejection, so reader A's cursor is the single
cursor of a single-shot handle. The `ASSUME` admits only covered call
programs, so the model cannot express a surplus call on a rejecting
X, the surplus-read failure input included. A debug outline reserves on the shared
counter and is written to its own endpoint. It checks the LLP 0109
B1 accounting rule for the open development role. It does not put
debug output in the covered production domain.

The model omits Dates, collections and their `C` tokens, more than
one shared container, long text in several slots, item and return
outcome trees with their own definitions, direct items, return
outlines, more than one iterator, hint and ledger queues, byte
payloads and real lengths, listeners, nested demand and effect
order, and the EOF sweep. B8 and the family LLPs explain the proposed source extensions for
these omitted cases.

The certificate in the model is computed from the constants:
`CertCall`, `CertHandles`, `CertLeaves` and the single holder class.
The main profile has two Promises, an empty binary leaf, one symbol,
a returning repeatable X with zero items and a surplus call, and one
debug outline. The alt profile has one Promise, binary and text
leaves, one symbol and Ordinary Rejecting X with one item, an
accepting writable and no surplus call. The single-shot profile has
one Promise, a binary leaf, one symbol and a returning `x` with one
item and three calls by its one reader. `Accepting` is off there,
which has no effect without E. The zero profile has only the root.

Witnesses show that a symbol can arrive after its reader, that the
first materialization moves to the second Promise, and that a call
can precede the terminal. Premise controls show that the alt profile
without an accepting writable breaks `TerminalOwned` (E before the
item), and that the alt profile with a third call by reader A is
refused by the `ASSUME`. Each property has a fault control.

## Rulings

Surplus-read failure remains one counted FAIL with its exact allowance. All-order coverage remains open with no
qualified pass. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the counted
failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight flush-source` checks the two B10
words in 12 distinct states (R-129). Changing the first symbol owner,
changing the second ID, omitting an import, changing the root reference
or setting the definition length to zero violates `ProducerWord`.
The larger payloads in B8 of LLP 0135 have no B10 credit.

Keep three results apart.

1. **Checked abstract invariants.** Run the model checks:

   ```sh
   pnpm flight word-certificate -- "$new_report_dir"
   ```

   The script runs the main, alt, zero and single-shot profiles, the
   three witnesses, the two premise controls and one fault control per
   property, with a second `InstallBeforeRead` control for a start row
   after the root. `pnpm check` runs the repository mutants. A pass
   covers the four finite abstract profiles. `CompletedAgrees` is
   guarded by full owner observation and service of every configured
   call. `EventuallyCompletes` reaches that guard under the model's
   fairness assumptions. `EmptySuccessor` checks a later materializing
   model row in the closed main word, and `FramingAdmitted` checks
   abstract ID and length limits. Byte framing and the source claim
   for each endpoint require the separate argument below.
2. **Source correspondence.** B8 and B9 with the cited source lines
   and family LLPs. No model run checks this correspondence. Run
   `pnpm check llp-refs` and `pnpm check pairing` on the exact
   committed archive.
3. **Gate grading.** Unchanged. The surplus-read failure input stays the one counted
   FAIL under its existing allowance, with the
   `FlightRejectingX` evidence of LLP 0130 B10
   (`conformance/flight/cases/iterators/rejecting-x.sh`). Covered inputs add no
   pass to the gate. All-order coverage has no all-orders proof or justified bound
   for every open input. The full authored round trip and the decoded convergence
   renderer correspondence remain separate.
