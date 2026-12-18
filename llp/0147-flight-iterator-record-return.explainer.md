# Short record return of a Flight iterator beside resource hints

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

Extend [LLP 0145](0145-flight-iterator-scalar-return.explainer.md)
at React `f732f2ad70f3334c7631b4cf7da413b0471521ea` from a scalar
return to a return that is a short fresh plain record whose fields are
scalars of Rscalar. The done reaction still queues one writer row at
ID 2 and then the done row `s:C"$2"`. The writer row now holds a JSON
object.

B2–B4 give the field `h` composition and the server and client
correspondence. B5 applies the publication block lemma of
[LLP 0146](0146-flight-publication-block.explainer.md) with `k = 2`.
B6 and B7 reuse LLP 0145 B6 and B7.

Checked credit is limited to the profiles recorded in B9–B10. The general
family correspondence remains open under all-order coverage.

## Behaviour

### B1: Fix the family

Prose-only. Use the family of LLP 0145 B1 with one change. The
generator returns a record `r` that the return expression creates.
`r` is fixed before any schedule, and its value does not depend on
flushes, delivery or demand. It satisfies all of these:

- `r` is a plain object with prototype `Object.prototype`. It has a
  finite number `m >= 0` of own properties. Each one is an enumerable
  writable data property with a string key. It has no symbol key, no
  accessor and no proxy, and nothing mutates it after the return.
- `r` is fresh: no earlier value of the run, the root record and the
  yields included, is `r` or holds `r`.
- Each value is in Rscalar of LLP 0145 B1. So no field is `undefined`.
- Each key is a nonempty string of fewer than 1024 UTF-16 units, all
  Unicode scalar values. It holds no `:`. Its first unit is not `$`.
  It is not an array index. It is none of `__proto__`, `then`,
  `toJSON` and `@@iterator`.

These are a subset of the record domain of
[LLP 0107](0107-flight-ordinary-certificate.explainer.md) (Boundary
contract), with the special keys excluded, and of the return domain of
[LLP 0126](0126-flight-iterator-producer.explainer.md) B1.

The language premises are those of LLP 0145 B1. The realm premise is
extended: `Object.prototype` has no enumerable property and no
property named `$$typeof`, `then`, `toJSON`, `@@iterator`,
`Symbol.iterator` or `Symbol.asyncIterator`. No built-in constructor
that the walk tests with `instanceof` has an own `Symbol.hasInstance`,
and `Function.prototype[Symbol.hasInstance]`, which they inherit, is
the original. So each such test is the ordinary prototype chain test.
The JSON text of `r`
fits in one JavaScript string (the allocation premise of LLP 0126 B3).

`R0` and `R1` are as in LLP 0145 B1, with return `r`.

### B2: The base certificate and its composition with field h

Prose-only. **Proposed transfer from LLP 0126 to `R1`.** `r` is a fresh record with
scalar leaves in the domain of LLP 0126 B1. LLP 0126 B2 gives the
return block "the return definitions, outline model and `C`". The
fields are scalars and every string is shorter than 1024 units, so the
walk outlines no leaf: `R = 1` and `D = 0` in LLP 0126 B3. The keys are
not leaves. So, as in LLP 0145 B2, the maximum ID is 2 and the pending
units are `4 + 2n`.

**Composition with field `h`.** Items 1–3 of LLP 0145 B2 hold without
change, because they do not depend on the type of the return. For
item 4, the outline task now creates a dedupe entry for `r`, with ID 2
and reference `"$2"`
(`Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`,
lines 3505–3514,
`Source packages/react-server/src/ReactFlightServer.js:4004@f732f2ad70f3`).
That entry is the same in both runs. `r` is fresh, so no earlier entry
is for `r`. Field `h` is `null`, and the hint site walks no object
(LLP 0143 B3). The scalar fields of `r` read no entry and write none
(B3). So the writer row and the done row are the same in the runs of
`R0` and `R`. The base word `W0` of `R0` is as in LLP 0145 B2.

### B3: The writer row

Prose-only. The done reaction calls `outlineModel` and builds the done
row as in LLP 0145 B3. The outline retry runs these steps
synchronously:

1. **Root visit.** The retry sets `modelRoot` to `r` and walks it from
   the shared empty root
   (`Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
   lines 7754 and 7763). The walk takes the object branch
   (`Source packages/react-server/src/ReactFlightServer.js:4764@f732f2ad70f3`).
   `$$typeof` reads `undefined`, so no element case applies, and `r`
   is no client reference and no server reference. There are no
   temporary references, and with no taint entries the taint test
   finds nothing
   (`Source packages/react-server/src/ReactFlightServer.js:769@f732f2ad70f3`).
   `then` is not a function
   (`Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`,
   line 5000). The dedupe entry exists, `modelRoot` is `r`, and its
   reference is `"$2"`, the by-value ID of the task. So the walk sets
   `modelRoot` to `null` and continues
   (`Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`,
   lines 5038–5051). `r` is not an array, collection, error, binary
   value, Blob, iterable, stream, async iterable or Date, and its
   prototype is `Object.prototype`, so the walk returns `r`
   (`Source packages/react-server/src/ReactFlightServer.js:5094@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:5167@f732f2ad70f3`,
   lines 5187, 5197, 5202 and 5247).
2. **Emit.** The result is an object. The retry sets `modelRoot` to
   `r`, writes the same dedupe entry again and calls `emitChunk`
   (`Source packages/react-server/src/ReactFlightServer.js:7800@f732f2ad70f3`,
   lines 7778 and 7812). `r` is not a string, a server reference or a
   binary value, and there is no tee. So `emitChunk` calls
   `emitModelRowForWire`, which calls `resolveModel` on `r`
   (`Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`,
   lines 7659 and 7663,
   `Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`,
   line 7685).
3. **Second root visit.** `resolveModel` finds no `toJSON`. `renderModel`
   adds the empty key to the row-size counter and walks `r` again. Step
   1 repeats, because `modelRoot` is `r` again, and returns `r`
   (`Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`).
4. **Fields.** `resolveModel` copies each own key of `r`, in `for-in`
   order, into a new object
   (`Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`).
   For each field it adds the key length to the row-size counter and
   walks the value. The scalar branches of LLP 0145 B3 apply. The one
   difference is the Date test of a string that ends with `Z`: it
   reads `r[key]`, an own data property, which is the same string and
   not a Date. No key is `__proto__`, so each field is a plain
   assignment.
5. **Row.** The retry stringifies the copy and emits one model row
   (`Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:6214@f732f2ad70f3`).
   The row is `2:` followed by `{`, the fields in `for-in` order, `}`
   and LF. No key is an array index, so `for-in` order is the order of
   creation. JSON text holds no literal LF.

No step reserves an ID, adds a pending unit, pushes another row or
calls user code. Each property read on `r` reads an own data property
or reaches `Object.prototype`, which has no such property (B1). The
row-size counter is read only at element and lazy visits, and the
retry restores it (LLP 0145 B2). The retry tail and the push of the
done row are as in LLP 0145 B3.

### B4: Client framing, dependency and observation

Prose-only. **Framing.** The first byte after `2:` is `{`, byte 123.
It is no length tag and no newline tag, so the row is untagged and
resolved as a model at its only LF
(`Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`,
lines 6241–6254). No earlier row reads ID 2, so chunk 2 is new and has
no listener.

**Dependency.** The done cell reads chunk 2 only when it is
initialized, as in LLP 0145 B4. Chunk 2 is resolved or initialized
then (LLP 0146 B5). A resolved chunk 2 initializes: `JSON.parse` gives
a new plain object `o` with the fields of the text, in text order.
`reviveModel` walks its own keys. No key is `__proto__`, and each
value is a scalar or a string without a leading `$`, so each value is
kept unchanged and none is `undefined`
(`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`,
lines 6542–6556). `o` holds no reference, so no handler is created and
chunk 2 becomes initialized with `o`. The done cell becomes
initialized with `{done: true, value: o}`. These initialization cases explain the proposed transfer of
[LLP 0141](0141-flight-observation-service.explainer.md) S3 to the
done cell.

**Observation.** `o` is not `r`. It has the same own fields with the
same values, in the same order, and the prototype `Object.prototype`.
The observation of LLP 0107 is the ordinary data graph, not object
identity across the wire or property descriptors (LLP 0107 Boundary
contract), and LLP 0126 B1 compares equal-content objects as distinct
references. The proposed correspondence compares `o` with `r` using that
ordinary-data observation. The done row and the
surplus cells are as in LLP 0145 B4: only ordinal `n + 1` refers to
ID 2, and a surplus call observes done with value `undefined`. The
iterator-result wrappers are not named allocations (LLP 0126 B1), so
their shapes are not part of the observation. The proposed EOF transfer uses the cases from LLP 0145 B4.

### B5: The return block

Prose-only. The writer row and the done row are a publication block
of LLP 0146 with `k = 2`. The premises of LLP 0146 B1 hold:

1. **One job.** The done reaction pushes both rows (LLP 0145 B3).
2. **No flush.** LLP 0146 B7.
3. **No user code.** B3 for the walk, and LLP 0146 B7 for the tail.
4. **Whole entries.** Both rows are newline rows. The writer unit is
   the outline task unit, and the done unit is the stop unit.
5. **Definition and owner.** The writer row is the only row at the
   fresh ID 2, no earlier row reads ID 2, and the done row refers to
   it.

The proposed LLP 0146 B2–B5 transfer requires whole-block publication,
a pressure cut between the rows, no interior close and writer completion
before the done row. LLP 0145 B5 describes the corresponding service
conditions.

### B6: Erasure and the empty text successor

Prose-only. The proposed erasure transfer uses LLP 0145 B6 and LLP 0146 B6
with this writer row.
The writer row starts with the hex digit `2` and a colon, so its first
byte is never its last byte. It is a newline row with a nonempty body,
because its body is at least `{}`. The writer row is the candidate successor of the last empty text row for the proposed transfer (LLP 0146 B5).

### B7: Fixed demand, service and the observation

Prose-only. The proposed LLP 0145 B7 transfer uses `o` in place of `r`. With demand
through ordinal `n + 1` and the service premises of LLP 0126 B4 and
LLP 0141 B11, the observed iterator gives `t[1], …, t[n]` and then
`{done: true, value: o}`, and the root record has field `h` equal to
`null`. Without demand of ordinal `n + 1`, `o` is not observed. The
client hint dispatches are `Hcert` of LLP 0144 B3, once each and in
order.

### B8: Open branches

Prose-only. Each of these is outside the family and stays open:

- records with a field that is `undefined`, a nested record or array,
  a binary leaf, a Blob, a Date or any value outside Rscalar;
- keys that start with `$`, hold `:`, are empty, are array indices or
  are `__proto__`, `then`, `toJSON` or `@@iterator`;
- records that are not fresh, are shared with a yield or the root, or
  have accessors, symbol keys, proxies or another prototype;
- strings of 1024 units or more, as values or as keys
  ([LLP 0148](0148-flight-iterator-long-text-return.explainer.md)
  covers a top-level return string, and
  [LLP 0149](0149-flight-iterator-record-long-fields.explainer.md)
  covers values of this record family that are such strings);
- every open branch of LLP 0145 B8 and LLP 0146 B9.

### B9: Check the bounded direct-text yield and return seam

TLA tree/l4/flight-wire/FlightTextYieldRecordBound.tla#TextYieldReturnSeam
TLA tree/l4/flight-wire/FlightTextYieldRecordBound.tla#BoundedCompletion
TLA tree/l4/flight-wire/FlightTextYieldRecordBound.tla#BoundedOwnership
TLA tree/l4/flight-wire/FlightTextYieldRecordBound.tla#ExcludeMixedRoute
TLA tree/l4/flight-wire/FlightTextYieldRecordBound.tla#ExcludeReservedRoute

The profile has two direct-to-stream text yields, one nonempty and one
empty. The third call is terminal, and initialization of its cell reads
the return writer at ID 2.
Neither item nor either surplus cell reads a return chunk.
The safety and fairness bounds are the same as in LLP 0145 B9.
LLP 0145 gives the historical model and production commands.
`BoundedOwnership` checks the mapped controller laws.
`BoundedCompletion` checks joint transport and owed-site completion.
The two exclusion properties support the mixed and delayed-attachment
reachability controls. The
[bounded check and pinned replay](0145-flight-iterator-scalar-return.explainer.md#finite-verification-finite-ruling-for-llps-0145-0147-and-0148)
give the exact inputs, service premises and limits of this evidence.

### B10: Bounded byte slicing for this return profile

Use the shared word and byte landmark check of LLP 0145 B10. It checks
this exact return profile, including the empty direct-text row and its
successor. It extends no controller or composition claim. Prose-only.

<a id="b11"></a>
### B11: Keep a record with no definitions at its own writer

TLA tree/l4/flight-wire/TracePublicationSource.tla#PlainRecord

Use [LLP 0146 B10](0146-flight-publication-block.explainer.md#b10).
The record with the sole field plain equal to 42 is inline in the
writer model at ID 8. The iterator close still references that writer.
Compare its allocation with the two yield allocations. Contrast the
outlined fields in LLP 0149 B15.

## Boundary contract

**Producer.** LLP 0145 for the generator and the hint site, B1 here
for `r`, and the realm premise of B1.

**Transport.** As in LLP 0145 and LLP 0146.

**Client.** As in LLP 0145.

**Not covered.** B8.

## Sources

- OBSERVED B11, `Source packages/react-server/src/ReactFlightServer.js:6249@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4004@f732f2ad70f3`
  register the dedupe entry of the outline task.
- `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7800@f732f2ad70f3`
  retry the outline and emit an object result.
- `Source packages/react-server/src/ReactFlightServer.js:4764@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:769@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4998@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5094@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5167@f732f2ad70f3`
  walk the record root.
- `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7666@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3558@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4621@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`
  resolve the fields.
- `Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6214@f732f2ad70f3`
  queue the writer row.
- `Source packages/react-client/src/ReactFlightClient.js:6241@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`
  frame and revive the writer row.

## Invariants

The writer row is `2:{…}` with the fields of `r` in creation order. It
has ID 2 in the runs with and without hints. The writer row and the
done row are a block of two (LLP 0146). The done cell initializes to
`{done: true, value: o}`, and `o` is the observation of `r`.

## Model

B9 adds the bounded controller composition. The block model of LLP 0146 omits row content, so the writer
row of a record is one regular single entry, as for a scalar. Its
profiles `two`, `two-wide` and `two-direct` run a block of two with a
staged writer row, a writer row that fills the staged view and a
direct writer row. B2–B7 explain the source behavior. Checked credit is limited to
B9 and B10, for the bounded controller and slicing checks. The every-size extension remains open.

## Rulings

the surplus-read and late-pipe failures each remain one exact
counted FAIL. All-order coverage remains open with no qualified pass. No cutoff
and no proof reuse claim.

## Verification and completion

At bd1b10d8245d, `pnpm flight publication-source` checks the fixed B11 cases. Losing the plain field value violates `PlainRecord`. These are R-129 observations.

1. **Source explanation.** B2–B7 with the cited lines and LLPs 0107, 0126, 0141,
   0143, 0145 and 0146.
2. **Regressions.** The LLP 0146 check script and the LLP reference and
   pairing checks listed in LLP 0142. B9 adds the bounded production
   wire and controller replay.
3. **Gate grading.** Unchanged.

<!-- Ruling records -->

In the following fixture strings, each `\u002f` denotes one slash.

## Finite verification finite ruling for terminal callbacks after two direct text yields

This checked-bound ruling closes one cell of the shared LLP 0145/0147/0148
family: **attachments and callbacks**, at ordinal three only, for the
three exact [direct-text yield and return profiles](0145-flight-iterator-scalar-return.explainer.md#finite-verification-finite-ruling-for-llps-0145-0147-and-0148).
This is separate from the [ordinal-two record-yield ruling](0154-flight-iterator-record-yields-long-text-return.explainer.md#finite-verification-finite-ruling-for-callbacks-on-successful-record-yield-returns)
for LLPs 0152–0154. The earlier terminal, surplus and completion
evidence does not itself prove callback delivery.

### Fixed words and observed cell

React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, webpack Node production.
One native async generator issues the second DNS hint
(`https:\u002f\u002fsecond.test`) before suspension, then yields
`'é'.repeat(2048)` and `''` as direct text rows on stream 1. The root
component issues the first DNS hint (`https:\u002f\u002fexample.test`).
A retained single-shot reader issues exactly five zero-argument
`next()` calls in order. Only the third cell receives listeners.

| LLP | Terminal own `value` | Writer at 2 | Definition before writer |
| --- | --- | --- | --- |
| 0145 | `42` | `42` | None |
| 0147 | fresh `{leaf: 42}` | `{"leaf":42}` | None |
| 0148 | `'é'.repeat(1366)` | `"$3"` | Text at 3 |

All three close with `1:C"$2"`. After root acquisition the model
advances through both text dispatches, the optional return definition,
the writer and C, then observes EOF separately. The writer alone
does not fill the selected cell. C installs a recipe for the decoded
iterator result. With a pending list that recipe initializes before
the list wakes. Without a list it remains deferred until attachment.

### Verification

[LLP 0126 B15](0126-flight-iterator-producer.explainer.md#b15-deliver-callbacks-on-the-outlined-return-after-two-direct-text-yields)
reuses the B13–B14 callback model and checks the repeated direct
function with a distinct intervening marker, nested synchronous
registration on the same cell, and native assimilation and reaction
as separate steps. The exhaustive safety run assumes no fairness.
The service run adds weak fairness for root, dispatch, EOF, calls,
direct registrations, subscription and both native jobs. It requires
EOF, all five calls and all callbacks on the selected cell. Dispatch
and wake are atomic model steps, and not every modeled placement of
an external step is a realizable Node schedule.

The source runner reuses the pinned owed-return capture, asserts the
entire wire word and feeds the client bytewise. The empty yield is
counted at actual dispatch, which needs lookahead, not at the end of
its header. Public direct `then` calls and native Promise jobs provide
the observed callbacks. The runner verifies exactly one argument, an
undefined receiver, `done: true`, an own `value` with the decoded
payload, and identity with the selected cell's result across every
invocation. A microtask fence separates assimilation from reaction.
Per word, the runner covers attachments before the yields, after the
writer, after C before EOF, split around the native reaction, and
after EOF.

```sh
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks -- --text-yield-returns <new-model-report-dir>
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks-source --mode production -- --text-yield-returns \
  <pinned-instrumented-.react-dir> <new-source-report-dir>
```

Everystate 0.4.7, native SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.
Four workers with action coverage, no symmetry, and zero queued states
in each exhaustive run.

| Profiles | Generated / distinct per safety or service run | Depth |
| --- | ---: | ---: |
| Scalar and inline record | 1211 / 523 | 18 |
| Long text | 1367 / 580 | 19 |

Each profile detects seven mutants (dropped repeated registration,
reversed wake, wrong argument, delayed nested delivery, premature
reaction, omitted reaction fairness and wake on writer), and two
reachability exclusions (the pending list after the writer and the
deferred recipe after C before EOF). The normal checker registers
the long-text profile and all nine controls, including the alternate
service config. The native replay has 15 conforming traces and
rejects 12 altered traces (reordered nested delivery, missing repeat,
delivery at the writer and reaction inside the wake for each word).
Both prior callback batches also passed their existing model runs,
source traces and controls.

This evidence is only for the selected successful terminal callback
program. It adds no claim for other payloads or hint programs,
arbitrary byte partitions or wire generation, other sites' delivery
or settlement, transport liveness, cross-cell or cross-reader
reentry, throwing listeners, rejecting or blocked results,
development, renderer composition or decoded convergence, or a cutoff.

See [finite verification finite ruling for LLPs 0145, 0147 and 0148](0145-flight-iterator-scalar-return.explainer.md#finite-verification-finite-ruling-for-llps-0145-0147-and-0148).
