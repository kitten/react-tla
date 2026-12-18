# Two Flight producer words for nested closed collection outlines

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node main production transport and client (Node webpack)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

Give a fixed-input witness with different first writers, not a
permutation of one encoded word. Unlike the competing outcomes that
both list both collections in [LLP 0117](0117-flight-mixed-collections.explainer.md),
one outcome here is a Map with a nested Set in a pair value. That Set
can be defined inside the private Map input or in an ordinary result
field. Two equal-content arrays can first be defined in either Set's
input, at opposite ordinals.

## Behaviour

### B1: Hold the author fixed and vary only settlement order

Prose-only. Use the main-only successful production profile of LLP 0117
at React `f732f2ad70f3334c7631b4cf7da413b0471521ea`. Let X and Y
be separate dense arrays, each `[7]`. Build S as a native Set in order
X, Y and T as another native Set in order Y, X. Build M as a native Map
from the ordered pairs `["set", S], [X, "x"], [Y, "y"]`. Use two
fresh pending strong native Promises P and Q and the root array
`[P, Q, P, Q]`. P fulfills with M. Q fulfills with the plain record
`{t: T, s: S}` in that own-field order. Keep authored data immutable
through serialization, with ordinary prototypes, no hooks or custom
properties. The author does not mutate the handles or their methods.
This does not prohibit native Promise settlement or Flight’s internal
bookkeeping. No outcome is thenable. The only shared descendants are S,
X and Y and the repeated handles. No edge points back from a collection
to its owner or an ancestor.

Start the render and pipe to a healthy accepting FIFO before the first
pass. Keep both Promises pending through the first pass and through the
startup callback that changes OPENING to OPEN. For example, arrange an
ordinary immediate callback after the startup immediate. In that one
callback invoke the two independent native resolvers in order P, Q for
word A and Q, P for word B. The reactions for these pending Promises
are already registered by the root walk. The success reaction stores
the corresponding value on its reserved task and pings it. FIFO native
Promise jobs give the corresponding ping order, with the first ping
scheduling Node work by immediate and the second appending before that
work runs. The worker retries the captured ping list in insertion order
before flushing. This is a construction of two producer schedules
without manipulating rows or relying on client demand or delivery cuts.

### B2: Derive reservations, homes and complete bytes

Prose-only. Root is 0. Root visits P then Q and retains their strong
markers, using the same markers on the two repeats. They own result IDs
1 and 2 respectively in both words. Fulfilling an owner changes its
task model, not its ID. A fresh top-level ordinary result is registered
for the JSON walk. For M at the result root, the constructor marker
itself is emitted at 1. Neither result refers back to M, so the
producer needs no nested path to M.

A fresh collection gets one private list task. For a nested collection
the producer registers the containing own-slot path before dispatch;
the outline consumes a new ID but does not replace that path. Pair
arrays and ordinary arrays under registered parents extend their paths
by index and take no IDs. Outlining runs a synchronous retry and appends
the completed outline before returning the marker to the containing
walk. Thus the inventory is two Promise IDs and three outline IDs
beyond the root. No eligible text, binary, or other reservation appears.

- **A, P first.** M reserves 3. In its first pair S gets home
  `$3:0:1` and reserves 4. That Set list first writes X at `$4:0`
  and Y at `$4:1` and appends 4 before M's list continues. The
  remaining Map keys reuse those paths. The Map list appends 3, then
  P appends 1. Q's field t reserves 5 for T and reads Y then X
  from 4. Field s reuses S's home. The list 5 appends before 2.
- **B, Q first.** Field t reserves 3 for T. That list first writes
  Y at `$3:0` and X at `$3:1`. Field s gets home `$2:s` and
  reserves 4 for S, which reads X then Y from the completed list 3.
  Both lists append before 2. P's Map reserves 5. The first pair
  reads S from the completed result 2, and the next two keys read
  X then Y from 3. The list 5 appends before 1.

Each row below is its single hex ID, colon, untagged ASCII JSON and
one LF, including the last row. Constructor and strong markers are
JSON strings, not row tags. The two blocks are derived words, not
captures.

**A**

```text
0:["$@1","$@2","$@1","$@2"]
4:[[7],[7]]
3:[["set","$W4"],["$4:0","x"],["$4:1","y"]]
1:"$Q3"
5:["$4:1","$4:0"]
2:{"t":"$W5","s":"$3:0:1"}
```

**B**

```text
0:["$@1","$@2","$@1","$@2"]
3:[[7],[7]]
4:["$3:1","$3:0"]
2:{"t":"$W3","s":"$W4"}
5:[["set","$2:s"],["$3:1","x"],["$3:0","y"]]
1:"$Q5"
```

All six model rows draw one reservation each. The first flush debits
only the root, leaving the two pending owners. The next work reserves
three more, and the regular FIFO debits the five remaining rows in
append order. For a concrete successful host choose an initially
empty uncorked byte-mode Writable with a 4096-byte high-water mark
and successful non-reentrant service. Each whole word is less than
256 ASCII bytes, so neither flush fills a 4096-byte staging view
or takes the raw string branch. Samples therefore see true, and
trailing writes submit the staged bytes in order. With zero remaining
debt the producer calls end, and the reader gets all accepted bytes
before normal EOF. The proposed framing comparison across partitions uses this local case:
the ASCII hex ID and colon select the untagged newline branch, which
dispatches exactly at LF and resets to the ID state, with no final
partial row and no length-framed definition.

### B3: Check concrete reads at their destinations

Prose-only. Below, an input read runs a constructor once at the
receiving destination. A path read simply takes the initialized value.
No path traverses a constructor's interior.

| Word | Reader destination | Required row and slot |
| --- | --- | --- |
| A | 3 first pair value, S constructor | 4 whole list |
| A | 3 second and third pair keys | 4 slots 0 and 1 |
| A | 1 root, M constructor | 3 whole list |
| A | 5 members 0 and 1 | 4 slots 1 and 0 |
| A | 2.t, T constructor | 5 whole list |
| A | 2.s | 3 pair 0, value slot 1 |
| B | 4 members 0 and 1 | 3 slots 1 and 0 |
| B | 2.t and 2.s, T and S constructors | 3 and 4 whole lists respectively |
| B | 5 first pair value | 2 own field s |
| B | 5 second and third pair keys | 3 slots 1 and 0 |
| B | 1 root, M constructor | 5 whole list |

In each table entry the required row has strictly lower append rank
than the reader. This checks both possible outer walk orders of the
LLP 0117 input-side test, including the outline nested in an open walk
in A: that outline does not read the open walk. There is no same-row
patch. In particular the A path to S crosses two own array slots, and
the B path crosses one own record field, both ending at a published
Set rather than a list or a placeholder.

Under FIFO, when a reader model can initialize, its prerequisites have
arrived. If still retained as recipes, they initialize recursively at
decreasing rank. In-place revival stores the mapper result in the pair
or record field, and initialized root revival stores M as result 1.
The corresponding decoder arrays are each allocated once, by parsing
the defining list's two separate inline arrays. The table introduces
no new allocation for a path read. This leaves no unresolved by-value
dependency or partial writer. Root's four strong positions merely read
canonical chunks, so early root demand need not wait for either result
and does not add a dependency to the table. Early result demand waits
for its own row. Late demand follows the same retained recipes.
The proposed completion transfer requires each designated destination
to complete under retention and successful result demand. Its EOF case
uses receipt of the owner row and preceding inputs.

### B4: Recover the authored observations in each word

Prose-only. Interpret the demands by the root handle positions first,
not by task completion order. Positions 0 and 2 supply the same chunk,
positions 1 and 3 supply another, and the two chunks are distinct.
The results belong to P and Q respectively.

In each word let x and y be the distinct parsed arrays identified by
the X and Y paths in B2. Each has a present index 0 with value 7 and
length 1. By the reads in B3, the Map result iterates in order
`["set", s], [x, "x"], [y, "y"]`, and the Q result has both own
fields t and s. The Set s iterates x then y, and t iterates y then x.
The Map's first value is exactly Q.s, not a copy. Both lookups by the
transported keys distinguish x and y and return their own values.
Distinct inline arrays do not collapse under reference equality, and
native insertion does not clone them. The two Set constructors
allocate distinct references, and M and Q's record also have separate
allocations. No synthetic outline or pair identity escapes. The proposed alias comparison preserves repeated keys and distinguishes
different authored identity keys even when their payloads are equal. Matching these keys across the words
retains payloads, owners, own fields, order and the full visible alias
partition. This explains correspondence to the author in each word,
not just agreement of two decodes.

<a id="b5"></a>
### B5: Capture both B2 words from native settlements

TLA tree/l4/flight-wire/TraceOutlineOrders.tla#TwoWriters

Repeat B1 on the production Node pin bd1b10d8245d. Use a fresh
render per order. Wait for the first write and one immediate, then
settle both handles in the chosen order without yielding. Check
the two writes and all six LF-terminated models against the exact
B2 recipes. Compare the observed row order, Map and Set markers,
Map keys, alias and reversed array paths. A permutation preserving
the old row bodies cannot supply the second set of paths.

This checks emitted words. The internal ping list and reservation
steps in B1–B2 remain source reasoning.

## Sources

- OBSERVED B5, `Source packages/react-server/src/ReactFlightServer.js:4226@bd1b10d8245d`.
- OBSERVED B5, `Source packages/react-server/src/ReactFlightServer.js:4346@bd1b10d8245d`.
- OBSERVED B5, `Source packages/react-server/src/ReactFlightServer.js:4371@bd1b10d8245d`.

- Pending Promise reaction and worker ordering:
  `Source packages/react-server/src/ReactFlightServer.js:1846@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`.
- Model walk and newline append:
  `Source packages/react-server/src/ReactFlightServer.js:3657@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`.
  LLP 0117 covers path registration, synchronous outline retry and
  native constructor revival. LLP 0100 supplies the FIFO framing audit.
- Node staging and completion:
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:56@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:195@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8261@f732f2ad70f3`.
- Model retention, initialization and close:
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`.
  LLP 0112 covers canonical strong chunk acquisition and outcome ownership.

## Invariants

Root traversal fixes owner IDs. Each collection has exactly one
constructor destination and one private input. The proposed service and identity correspondence uses decreasing
append rank and requires the visible allocation map to preserve and
reflect alias equality.

## Model

B1–B4 derive the historical schedules in prose. B5 compares two
current producer words through `TraceOutlineOrders`. No claim about open ancestor reads,
cyclic or deferred cuts, failed service, release parity, arbitrary
producer words, or history-sensitive rendering.

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records
the counted failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight outline-orders` checks both captures under R-129. Reusing the first paths with the second row order and reversing the first order each violate `TwoWriters`.

Use the exact committed archive for LLP reference and pairing checks.
Seal the archive, scoped React and Node source inputs, check logs and
verified LLP 0124 predecessor manifest. Its SHA256SUMS digest is
`5a1c5ec274851d977d26f06702f30d9867bc03eaa77619c1977d4dc0ec5a88ce`.
