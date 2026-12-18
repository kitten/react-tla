# Late pipe and an owed item in Ordinary Rejecting X

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack), Node v24.12.0 writable source

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

At React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, discharge the
whole-run obligation of
[LLP 0136 B6](0136-flight-rejecting-x-flush.explainer.md#b6-what-holds-and-what-still-lacks-correspondence)
for one author and a range of fixed high-water marks. The family is
Ordinary Rejecting X with finite scalar yields over the healthy
writable of LLPs 0136 and 0137.

The source explanation describes the proposed correspondence. General coverage remains open. It uses the pinned React source, the sealed
Node v24.12.0 `writable.js` of the
[Node notes](0137-flight-sampled-capacity.explainer.md#node-writable-sampling) and the host
premises of LLP 0137 B5. No build, run, wire probe, reproducer,
malformed input or workload is part of it. B8 adds checked abstract
witnesses for the two runs. They are model runs, not runtime results.

It compares two runs. Both runs use the same authored input, the same
producer outcomes, the same demand program and the same writable
configuration. Only the pipe time is different. Existing decisions
already admit pipe time as a schedule parameter (B1). The two runs
give different serviced `next()` outcomes. This LLP records that
pair. Late-pipe failure puts both pipe times in scope and
rules the pair a React bug at the pin. Late-pipe failure does not extend surplus-read failure and does
not advance all-order coverage.

## Behaviour

### B1: Fix the inputs and the one varying parameter

Prose-only. Use the LLP 0136 B1 family with `n = 2`:

- `y1` is the string of 1360 copies of U+20AC. It has 1360 UTF-16
  units and 4080 UTF-8 bytes.
- `y2` is `null`.
- Then the generator throws one ordinary reason with a fixed digest.

Use one fixed writable configuration for both runs: a fresh, plain,
uncorked byte-mode `Writable` with high-water mark `h`, where
`0 ≤ h ≤ 4094`, and the sink of LLP 0137 B5. The sink accepts each
chunk in FIFO order and calls its callback once with success, never
inside the call that started it. Every write is eventually completed.
For example, use `h = 1024`, which
[LLP 0124 B2](0124-flight-split-halt-pressure.explainer.md#b2-force-an-immediate-write-on-the-final-model)
also uses.

Use one fixed demand program: the two client factory calls of
LLP 0130 B6, then two no-argument calls on reader A and one on
reader B, all after the client reaches normal EOF.

The varying parameter is the pipe time:

- **Run P (prompt).** The caller calls `pipe` in the same synchronous
  code that calls `renderToPipeableStream`, before the first pass.
- **Run L (late).** The caller calls `pipe` on the fresh writable after
  the error reaction of the generator has queued E.

LLP 0136 B1 lets the caller call `pipe` before or after the first pass.
[LLP 0112 B13](0112-flight-ordinary-end-to-end.explainer.md#b13-the-capture-family-over-full-words-and-node-backpressure)
and its B12 parent compare observations over pipe time, drain time and
write outcome. So pipe time is a schedule parameter, not a host
configuration. The high-water mark, the sink and the writable are the
same in both runs.

A pipe time for Run L exists. The first pass is a microtask
(`Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`,
`Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`).
The yield and error reactions are promise jobs. No later immediate
can interrupt that microtask checkpoint
([LLP 0124 B4](0124-flight-split-halt-pressure.explainer.md#b4-place-real-drain-relative-to-halt-and-the-scheduled-flush)
and its sealed Node notes). So a `pipe` call in any later macrotask,
for example an immediate, is after E is queued.

### B2: The rows and their bytes

Prose-only. By LLP 0130 B6 the handle ID is 1 and the root ID is 0.
The regular queue receives X, the root, `y1` and `y2` in this order.
The error queue receives E (LLP 0136 B2).

- X is `1:X` and a newline, 4 bytes.
- The root is a model row for the record with the one `sequence`
  field. It is ASCII and has at least 10 bytes. With LLP 0130 B1's
  field name it is `0:{"sequence":"$1"}` and a newline, 20 bytes.
- `y1` is a string, so it is one text pair at the handle ID
  (`Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`).
  The header is `1:Tff0,`, 7 bytes, because the content has
  `0xff0 = 4080` bytes. The content is a staged string chunk, because
  `3 · 1360 = 4080 ≤ 4096` (LLP 0137 B1). The pair has 4087 bytes.
- `y2` is the model row `1:null` and a newline, 7 bytes.

Let `a` be the bytes of X and the root together. Then
`14 ≤ a < 64` (LLP 0136 B3). With the field name above `a = 24`.

### B3: Run L submits E before y2

Prose-only. Before `pipe` there is no destination.
`startWork` stores a false flush flag, `enqueueFlush` schedules nothing
without a destination, and the flush at the end of the first pass
skips the main queues
(`Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:8044@f732f2ad70f3`).
So when the caller calls `pipe`, all of X, the root, `y1`, `y2` and E
are queued and no byte has reached the writable.

`pipe` calls `startFlowing`, which sets the destination and runs one
flush in the same call
(`Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:210@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`).
The writable is fresh, so its outstanding length `O` is 0. The flush
is synchronous and the sink completes no write inside it. So each
write returns `false` if and only if the bytes written in this flush
so far are at least `h` (LLP 0137 B5, fact 1).

The regular entries of this flush are X, the root, `y1` and `y2`. The
staged count is 0 at X (LLP 0137 B1).

1. X and the root stage `a` bytes and make no write
   ([LLP 0137 B4](0137-flight-sampled-capacity.explainer.md#b4-short-head-entries-never-stop)).
2. The `y1` header stages 7 more bytes. The staged count is `a + 7`.
3. The `y1` content needs 4080 bytes, but the view has only
   `4096 − a − 7` free bytes, which is less than 4080 because `a ≥ 10`.
   So `encodeInto` stops after the last whole character and the
   content makes a view overflow
   (`Source packages/react-server/src/ReactServerStreamConfigNode.js:85@f732f2ad70f3`).
   Each character has 3 bytes, so the written view has
   `V = a + 7 + 3 · ⌊(4089 − a) / 3⌋` bytes, and `4094 ≤ V ≤ 4096`.
   With `a = 24`, `V = 4096`.
4. This is the first write of the flush. It hands over `V ≥ 4094 ≥ h`
   bytes, so it returns `false`. The pair samples `false`
   (`Source packages/react-server/src/ReactServerStreamConfigNode.js:195@f732f2ad70f3`).

So the first `false` is on `y1`, which is entry 3 of 4. The regular loop
clears the destination and keeps `y2`
(`Source packages/react-server/src/ReactFlightServer.js:8180@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:8186@f732f2ad70f3`).
The error loop still submits E with the captured destination
(`Source packages/react-server/src/ReactFlightServer.js:8191@f732f2ad70f3`).
The tail write hands over the rest of `y1` and E
(`Source packages/react-server/src/ReactFlightServer.js:8204@f732f2ad70f3`).
The pending count is 1 for `y2`, so the flush does not close
(`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`).

In the terms of LLP 0136 B3: `r = 1` and `w = 1`. The published
ordinary items of this flush are `y1` only. E is published in the same
flush. `y2` is the one owed item.

### B4: Run L ends after a drain

Prose-only. `pipe` installs the drain handler in the same call, after
`startFlowing`
(`Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:218@f732f2ad70f3`).
The `false` return set need-drain. The sink completes every write
later, so the outstanding length reaches 0. `end` was not called and
the writable is not destroyed, so Node emits `drain` (LLP 0137 B5,
fact 2). The handler calls `startFlowing` with the same writable
(`Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:79@f732f2ad70f3`).
The request is not closing or closed and the destination is cleared,
so a new flush submits `y2`. The pending count is then 0, so the flush
ends the writable
(`Source packages/react-server/src/ReactFlightServer.js:8261@f732f2ad70f3`,
`Source packages/react-server/src/ReactServerStreamConfigNode.js:220@f732f2ad70f3`).

The accepted word of Run L is X, root, `y1`, E, `y2`, then EOF. It
does not depend on the sink completion times. Only the time at which
`y2` arrives depends on them.

### B5: Run P owes no item

Prose-only. In Run P the destination is set before the first pass.
The flush at `pipe` has empty queues. The first pass queues X and the
root and asks the generator for its first result in one synchronous
walk (LLP 0130 B2). It then flushes in the same call
(`Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`).
The first yield reaction is a promise job, so it runs after this
flush. By LLP 0137 B4 this flush submits X and the root and does not
stop.

So the flush that submits E holds no X and no root. Its regular
entries are a contiguous part of `y1, y2` that ends with `y2`. The only
possible entry before `y2` is `y1`. When `y1` is in that flush, it is
regular entry 1 and the staged count before it is 0. Its 4087 bytes
fit in the view, so it makes no write (LLP 0137 B3). So no entry before
`y2` is write-bearing. By LLP 0136 B5, `r = 0` and `w = 2` for every
write result, every flush time and every sink completion time.

This does not need the order of the flush immediates. It holds whether
`y1` and `y2` share a flush or not.

The accepted word of Run P is X, root, `y1`, `y2`, E, then EOF.

<a id="b6"></a>
### B6: The serviced outcomes differ

Prose-only. Apply the LLP 0136 B4 cell law with the demand program of
B1. All calls are made after EOF, so `dA = dB = 0` when E is
dispatched.

| Site | Run P (`w = 2`, `F = 3`) | Run L (`w = 1`, `F = 2`) |
|---|---|---|
| A call 1 | `y1`, done false | `y1`, done false |
| A call 2 | `null`, done false | rejected with the reason |
| B call 1 | `y1`, done false | `y1`, done false |

In Run L, cell 2 is rejected at E and `y2` goes to the late cell 3.
Call 2 of A reads cell 2, because cell 2 exists and the cursor of A is
1. In Run P, cell 2 holds `y2`.

The authored input, the producer outcomes, the reason, the digest,
the demand program, the high-water mark and the sink are the same in
both runs. Both runs reach complete receipt and normal EOF, and every
call is serviced. Only the pipe time differs. The difference is
fulfillment against rejection at the same call site. It is not
identity, timing or a surplus call after the first rejection. A
`for await` loop on A gets `y1, null` and then the reason in Run P,
and `y1` and then the reason in Run L.

Surplus-read failure allows one audited pair, which differs on a serviced surplus call
(LLP 0130 B8). This pair differs on the second item call of a reader,
in the designated prefix. So it is not the surplus-read failure pair.

### B7: Which high-water marks admit the pair

Prose-only. For this author:

- If `h ≤ V`, Run L has `r = 1` (B3). Because `4094 ≤ V`, this holds
  for every `h ≤ 4094`, whatever the exact root bytes are.
- If `h > V`, the overflow write returns `true`. Entry `y2` stages 7
  bytes and makes no write, so Run L has `r = 0`, and Runs L and P
  agree on B6.

Run P has `r = 0` for every `h`. So for this author, a fixed
configuration with `h ≤ 4094` admits the conditional observation of
LLP 0136 B5, and a fixed configuration with `h > V` does not.

These comparisons stay open:

1. **Larger high-water marks.** For a fixed `h > V`, this LLP shows no
   author and no pair of admitted schedules that differ in `r`. It does
   not state Node's default high-water mark. A Run L author with
   enough write-bearing bytes before `yn` gets `r ≥ 1` with `O = 0`.
   But a Run P companion with `r = 0` at the same `h` is not derived.
   Its outstanding length depends on the sink completion times, and its
   flush snapshots depend on the order of the flush immediates.
2. **Other demand programs.** B6 fixes calls after EOF. Calls before E
   change `F` but not the outcome of A call 2, because `w + 1 = 2 ≤ F`
   in Run L and cell 2 holds `y2` in Run P. Calls after `F` in Run L
   depend on the dispatch time of `y2` (LLP 0136 B5). This LLP does
   not classify them.
3. **The rest of LLP 0136 B7.** A final empty string item with
   `r ≥ 1`, development, ledgers, non-scalar yields, the single-shot
   handle, abort, halt, tee and other writables stay open.

### B8: Checked abstract witnesses for both schedules

TLA tree/l4/flight-wire/FlightLatePipeWitness.tla#Refines
TLA tree/l4/flight-wire/FlightLatePipeWitness.tla#BaseRules
TLA tree/l4/flight-wire/FlightLatePipeWitness.tla#Outcomes

`FlightLatePipeWitness` instantiates `FlightRejectingXFlush` of
LLP 0136 twice, as Run P and Run L. Both instances use the same
constants: `n = 2`, two calls on A, one on B, a writable that can
return false and no fault. A driver script steps each run in turn.
Each step is a step of that run's instance, and the other run does not
change. A flush step also fixes the rows that it appends:

- Run P: the first-pass flush appends X and the root. Then the flush
  that submits E appends `y1`, `y2` and E, or `y1` alone is flushed
  first and then `y2` and E (B5).
- Run L: all rows and E are queued first. The pipe flush appends X,
  the root, `y1` and E and keeps `y2`. The drain flush appends `y2`
  (B3, B4).
- Both runs then dispatch the five rows in order and make the B1 calls.

`Refines` checks that each projected transition is a base step or a
stutter in each instance. The driver fixes which instance advances.
`BaseRules` checks the five main-profile invariants of LLP 0136 on
both instances. At the end of the script, `Outcomes` checks that every
row was produced, flushed and dispatched, and every call was made. It also checks the
accepted words, `owed = 0` in Run P and `owed = 1` in Run L, and the B6
table. A disabled script step is a deadlock, so a script that the model
does not admit fails the check. `Outcomes` is guarded by the final
program counter. The driver check establishes the finite scripted paths
and their endpoint outcomes. It supplies no fairness premise for the
temporal specification's stuttering steps.

The flush cuts come from B3–B5, not from a model run. The model has no
bytes, high-water mark, sink, pipe call, framing or EOF. So these runs
show that the abstract rules admit both complete schedules with equal
constants and give the B6 outcomes. They do not check the source
correspondence and are not runtime results.

<a id="b9"></a>
### B9: Observe A2 on both sides of the first capacity stop

TLA tree/l4/flight-wire/TraceRejectionCuts.tla#PipeOrder

Use the [LLP 0136 B8](0136-flight-rejecting-x-flush.explainer.md#b8)
null pair with the same authored items. Compare reader A at root,
immediately before E or after EOF, changing one input at a time.
A1 gives the full euro string. A2 gives null except under late
pressure, when A2 rejects with the digest. At 65536 both pipe
times give null. The empty-text pair changes only the second
authored item, with the same position of the digest. The runner
makes additional calls beyond the original late-pipe failure program. Retain the
original late-pipe failure result and classify these calls separately.

## Boundary contract

The producer side is LLP 0135 with the write results of LLP 0137, for
the B1 author and the two pipe times. The output is the accepted word
and `w`. The client side is LLP 0136 B4 and LLP 0130 B6–B9 with that
word. There is no client-to-producer edge.

## Sources

- OBSERVED B9, `Source packages/react-server/src/ReactFlightServer.js:1993@bd1b10d8245d`.
- OBSERVED B9, `Source packages/react-client/src/ReactFlightClient.js:4096@bd1b10d8245d`.

- `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:210@f732f2ad70f3`,
  `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:218@f732f2ad70f3`
  and `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:79@f732f2ad70f3`
  pipe, install the drain handler and resume.
- `Source packages/react-server/src/ReactFlightServer.js:8273@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8323@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:32@f732f2ad70f3`
  schedule the first pass, flush after it and schedule later flushes.
- `Source packages/react-server/src/ReactFlightServer.js:8357@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8044@f732f2ad70f3`
  attach the destination and guard the main loops.
- `Source packages/react-server/src/ReactFlightServer.js:7562@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`
  emit a string item as a text pair.
- `Source packages/react-server/src/ReactFlightServer.js:8180@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8186@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8191@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8204@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8261@f732f2ad70f3`
  stop the regular loop, submit E, write the tail and close.
- `Source packages/react-server/src/ReactServerStreamConfigNode.js:85@f732f2ad70f3`,
  `Source packages/react-server/src/ReactServerStreamConfigNode.js:195@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:220@f732f2ad70f3`
  overflow the view, sample the result and end the writable.
- The [Node notes](0137-flight-sampled-capacity.explainer.md#node-writable-sampling) give the
  sealed Node v24.12.0 `write` return and `drain` rules.

## Invariants

For the B1 author and a fixed `h ≤ 4094`, Run L owes exactly `y2` at E
and Run P owes nothing. Each run has one accepted word for every sink
completion time. A call 2 is rejected in Run L and fulfilled with
`null` in Run P.

## Model

`FlightLatePipeWitness` (B8) scripts Run P and Run L over two
instances of `FlightRejectingXFlush` with the same constants. Its main
profile checks `Refines`, `BaseRules` and `Outcomes` on both Run P
variants. The witness `Agree` states that the complete runs agree on
A's second call. It is not in a passing profile and it fails, with
both complete accepted words in the trace. Four controls use the
LLP 0136 faults: a closed test on enqueue and a stale write index break
`BaseRules`, and E before the regular prefix or a dropped residue leaves
a script step with no model step, which is a deadlock. The mutants
bypass a model step, add a closed test on enqueue to Run L only, and
let Run L owe no item.

The byte and pipe facts of B1–B5 stay source-only. A model run does
not check them.

## Rulings

Surplus-read failure remains one counted FAIL with its
exact allowance. Late-pipe failure
puts late and prompt `pipe()` in scope as INV-WIRE schedules and
rules the B6 disagreement a React bug at the pin. Only this audited
case is allow-listed, as one counted FAIL. See [the observed outcomes](#b6). All-order coverage remains open
with no qualified pass.

## Verification and completion

At bd1b10d8245d, `pnpm flight rejection-cuts` checks the second position at three demand cuts. Substituting null for rejection or rejection for null violates `PipeOrder`. The original two-call and one-call programs also replay with `pnpm flight pin-refresh --mode production -- main "$PWD/.react"`. These are R-129 observations.

1. **Source correspondence.** B1–B7 with the cited React lines, LLPs
   0130, 0135, 0136 and 0137, and the sealed Node lines in the Node
   notes. No model run checks them. Run `pnpm check llp-refs` and
   `pnpm check pairing` in this checkout.
   The original source argument is archived at `07fdc1b8`, where the
   checker scripts are `pnpm check:llp-refs` and `pnpm check:pairing`.
   late-pipe failure evidence record.
2. **Checked abstract witnesses.**

   ```sh
   pnpm flight late-pipe-witness -- <new report dir>
   ```

   The abstract witness first appears at `92999323`. In the
   archive at `7af62e67`, invoke the shell launcher directly with
   `pnpm exec sh scripts/check-flight-late-pipe-witness.sh <new report dir>`.

   The script runs the standard LLP 0136 profiles, witnesses and
   controls unchanged, then the B8 main profile, the `Agree` witness and
   four controls. `pnpm check` runs the repository mutants. A pass shows
   only that the scripted abstract runs satisfy the rules.
3. **Runtime corroboration and gate grading.** Later public Node
   Flight replays reproduce the two A2 outcomes on refreshed main and
   React 19.3.1 production. Run
   `pnpm flight pin-refresh --mode production -- release`, or select
   `main` and supply the stamped React artifacts for this checkout.
   The source-derived MUST/FAIL row remains an exact counted allowance
   in the main production grey-box report.
   [R-156](0090-flight.explainer.md#r-156).
