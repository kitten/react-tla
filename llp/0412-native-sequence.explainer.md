# Native Flight sequences and ordered certificates

**Type:** Explainer
**Status:** Active
**Systems:** Webpack Node Flight, Web Streams and async iterators

## Intent and status

Check the transfer proposed in [LLP 0103](0103-flight-sequence-bridge.explainer.md)
for two successful native shapes at React
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. Both builds of React
19.3.1 cross-check the same observations. Each shape is compared with
its own certificate.

## Behaviour

<a id="b1"></a>
### B1: Publish the object stream in effect order

An ordinary ReadableStream supplies two items then closes. The first
model references a Blob whose definition follows the direct second
item and local C. Before that definition the client performs no enqueue
or close. After it, the client enqueues the two items in authored order
and closes. Reader demand after transport end drains the same values
and then done.

TLA tree/l4/native-sequence/NativeSequence.tla#StreamEffects

<a id="b2"></a>
### B2: Keep iterator results at their call indices

An async generator yields the same two item shapes and returns a
record with its own Blob. Four early calls reserve distinct slots.
The second can settle before the first. Local C settles the fourth
as done with undefined while the third still awaits the return Blob.
The first Blob unlocks slot one. The return Blob unlocks slot three.
Starting the four calls after the second item, after local C, after
either Blob or after transport end preserves the same indexed results.
A newly requested slot whose writer is already ready settles by the
next observed turn, including slot four at C.

TLA tree/l4/native-sequence/NativeSequence.tla#IndexedResults

<a id="b3"></a>
### B3: Transfer readiness and effects into a certified prefix

The stream appends its two enqueues and close. The iterator appends
the longest ready prefix of its first three slots. The fourth result
is outside that prefix. In the separated delivery, C grants neither
the first item's missing Blob nor the iterator's missing return Blob.
The prefix stays empty until the first Blob arrives. Then it contains
all three stream effects or the first two iterator results. Only the
return Blob completes the iterator prefix. At full demand the log
agrees with the three designated native observations by ordinal.

TLA tree/l4/native-sequence/NativeTransfer.tla#NativePrefix

<a id="b4"></a>
### B4: Drain when delivery and demand are serviced

Under weak fairness of the next fixture step, both shapes reach the
final demand checkpoint with their own complete certified log. This
assumes successful production and service of each scheduled delivery,
writer, observation and read. EOF by itself supplies no missing item.

TLA tree/l4/native-sequence/NativeTransfer.tla#NativeDrain

## Sources

- OBSERVED B1, `Source packages/react-server/src/ReactFlightServer.js:1872@bd1b10d8245d` and `Source packages/react-client/src/ReactFlightClient.js:3980@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-server/src/ReactFlightServer.js:1993@bd1b10d8245d` and `Source packages/react-client/src/ReactFlightClient.js:4096@bd1b10d8245d`.
- OBSERVED B1 and B2, `Source packages/react-server/src/ReactFlightServer.js:4496@bd1b10d8245d` and `Source packages/react-client/src/ReactFlightClient.js:3906@bd1b10d8245d`.
- DERIVED B3 and B4 from [LLP 0102](0102-ordered-sequence-composition.explainer.md) and B1–B2.

## Invariants

NativeTransfer advances NativeSequence and the OrderedSequenceView
operations together. Grant records available ordinals. Record appends
only the next eligible owner. Observation compares the two designated
items and the terminal to the actual indexed reads at the last step.

## Model

Each shape has a first record with a fresh Blob made from A then B
of type text/test and a nested Uint8Array window containing 64 and 65.
The second item is one supplementary Unicode scalar, a Uint8Array
containing 81 and 82, or an empty Uint8Array. The iterator's return
contains another fresh Blob with equal contents. The runner checks
both types and contents and distinct Blob identities. The model uses
tokens for these checked values.

For each input, use one generated word. Deliver the handle and root
before demand. Deliver the suffix together, in groups split before
and after C and after each Blob model, or a byte at a time with those
same observation points. The empty direct stream item at a comma cut
requires the next input. The iterator's return outline already provides
that input before C. Each run requests all results together at one cut.
For a whole suffix the cuts are root installation, full suffix and after
EOF. For rows and bytes they are installation, before C, after C, after
the item Blob, after the return Blob for iterators, and after EOF.
Intermediate cuts allow a turn before demand to test retained results.
Native settlement is observed only for requested slots.

All 84 profiles observe stock reads. An additional pass for each of
the 39 stream profiles wraps the host controller's enqueue and close
methods, records effects after the native operation and restores the
methods. It requires identical stock read observations at each cut
and checks that reads receive the enqueued values. React bundles stay
unchanged. The host pass observes effects inaccessible to a late reader.

Each trace also replays directly against NativeTransfer. The runtime
projection numbers enqueues and close in host order or walks the first
three read slots in index order up to the first pending slot. It does
not use the model's readiness thresholds. For iterators it independently
reports every settled index among those slots, even beyond a hole.
Before demand, stock reads constrain no hidden log or readiness set.
Finite traces check safety through final demand. Only the model checker
checks fair progress.

## Rulings

R-244 fixes the bridge's scope beyond the checked profiles.

## Verification and completion

Run `pnpm check --only NativeSequence --only NativeTransfer` and
`pnpm exec vitest run tree/l4/native-sequence/native-sequence.test.mjs` after `pnpm build react`
and `pnpm build flight`. Pin tests require the current Flight build stamp.

<!-- Ruling records -->

## R-244

Checked bound. Each model reached 588 distinct states.
Seven mutants failed their named properties by closing early, granting
the return at C, delaying the fourth result, losing a retained second item,
appending across a hole,
losing the terminal ordinal or stalling before late demand. Both sources
and modes accepted 123 traces per process on each model and rejected
five alterations per model, including a false grant at C and a log
that jumps over a pending first slot. The claim covers these two shapes,
three direct values, generated order, three slicing strategies and
the specified demand cuts.
Other Blob schedules, partial failures, additional successors and
downstream rendering remain outside it.
