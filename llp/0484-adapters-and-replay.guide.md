# Testing adapters and replaying observations

**Type:** Guide
**Status:** Active
**Systems:** Protocol 1, release conformance and trace replay

## Follow an adapter session

In a module in the consumer project, this exercises the
release empty root without building React. Inspect both returned fields.

```js
import { run } from '@0no-co/react-tla/run'
const { version, trace } = await run({
  source: 'release', mode: 'production', hostMode: 'mutation',
})
console.log(version, trace)
```

[LLP 0487 B1–B2](0487-conformance-results.explainer.md#b1-the-kit-controls-adapter-steps)
defines the two channels. By default the [kit](../kit/replay/run.mjs) starts the
[adapter](../harness/adapter.mjs) with source (`main` or `release`), mode
(`development` or `production`) and host mode (`mutation` or `persistence`),
in that order. `NODE_ENV` must match the mode. The [loader](../harness/load-react.mjs)
checks the main build stamp against `react.sha` or the three release
package versions against the harness dependencies.

Send one JSON object per line on stdin and wait for one stdout line before
sending the next. Every object has an `op`. The first request is
`{"op":"hello","protocol":1}`. Only `child-reconcile` and `reconciler` add
`leaf` here, so the host can set up keyed children before mounting. That
choice must match the subsequent leaf. The `ready` reply echoes `protocol`
and identifies `source`, `mode`, `hostMode` and the React `version`. The kit
checks all five against the request and the corresponding package metadata.

Choose one route. Replies below carry just `op` unless another field is shown.

| Route | Requests and replies in order |
| --- | --- |
| Empty root | `mount` with `fixture: "empty"` → `mounted`, then `flush` → `idle` with `childCount: 0` |
| Queue fixture | `mount` with a [fixture ID](../tree/l0/update-queue/fixtures.json) in `fixture` → `mounted`, then `drain` and each fixture step → `stepped` each |
| Queue batch | `explore` with `cases` → `explored`. Each case has `steps` and `position`. The adapter drains before and after those steps. |
| Leaf fixture | `leaf-mount` with `leaf` → `mounted`, then `leaf-step` with a `step` object → `stepped` each |
| Leaf batch | `leaf-explore` with `leaf` and `cases` → `explored`. Each case supplies its own `steps` array. |

The kit chooses the order. For generated queues [stepsFor and positionsFor](../kit/replay/explore.mjs)
supply update labels, priorities, adjustments, yields and transition groups.
A null position skips seeking. Positions 0–9 select the transition counter
before the case, with observations suppressed during the seek. Interactive
queue operations are `update`, `adjust`, `clear-adjustment`, `yield` and `drain`.
Generated steps can also use `commit`. Before sending a named or batched
queue program to a local adapter, the kit checks the same step grammar
as the built-in adapter. A queue mount requires a nonempty string fixture
ID. The ID `empty` belongs to the empty-root route. Supplying both a
queue fixture and a batch is ambiguous and fails before sending a command.
In particular an unknown update kind cannot be
treated as an append. For `lanes` and `root-schedule` the
[fixture driver](../harness/adapter/drive.mjs) sends an initial drain, or the adapter
performs it inside each batch case. Other leaf payloads follow their own drivers.

The [observer](../harness/adapter/observation.mjs) sends 2g events separately.
Capture starts with the child. The adapter flushes the event logger before
`stepped`, `explored` and `idle`. Keep capture open through child close.
The kit takes the event name from `_e`, strips transport metadata and checks
a single gapless `seq` starting at zero across the session. Release admits
only `host:*`. Main also observes `react:*`. For the example, read commit
start, prepare, reset and commit end with zero children, in order.

Queue batches mark each zero-based index with `host:queue-case`. Match
requests and drains to the chosen steps. Leaf batches bracket each index
with `host:leaf-case` and `host:leaf-case-status`. Every batch observation must
fall within one such pair. A late event after the status cannot supply
evidence for that case. A driver failure gives
`ok: 0` and the next case still runs. Success gives `ok: 1`. For example,
[ordinary root schedules](../tree/l0/root-schedule/drive.mjs) emit one
`host:schedule-view` per microtask, yield, resume or preempt. The kit checks
order, root and observation fields before the model grader checks behaviour.

After the final reply the kit closes stdin and requires clean exit, no
extra reply and completed capture. Diagnostics use stderr. The deadline
covers the whole session, normally 15 seconds or, for leaf batches, the
larger of 15 seconds and 250 ms per case. A caller can supply `timeout` in
milliseconds. A timeout kills the child. A malformed exchange, early close
or incomplete batch cannot supply a successful run.

## Try a local adapter

Run only trusted adapters. They execute with your permissions.

Pass a local file URL as the second argument to `run` from `@0no-co/react-tla/run`
for a release empty root, queue fixture, generated queue batch (`cases`),
release leaf fixture (`leaf`) or release leaf batch (`leafCases`). Pass
`expectedVersion` in the first argument if the handshake advertises a custom
version. The default is the harness release. The [fixture grader](../kit/reporting/report.mjs)
takes the URL and version after the strictness argument. [Queue replay](../kit/replay/explore.mjs)
accepts them for generated batches.

`react-tla conformance --adapter <path>` runs against the release source
only. Repeat `--leaf <name>` to select areas. Omitting it runs all 23
adapter-driven areas, excluding the non-Protocol-1 `gestureHost` fixtures
in `root-schedule`. Use `--adapter-version <ver>` for a custom handshake
and `--report <path>` to save JSON.

## Adapt a sequential queue

The [example adapter](../kit/sequential-queue.mjs) uses a plain JavaScript
queue with no dependencies. This runtime is **not React**. It handles only
`update-queue` fixtures. It records priorities but applies all pending
updates in submission order on each yield or drain, then applies the
current adjustment if its label and `unless` guard permit it. It publishes
on mount and when the value changes. Mismatches are expected.

The kit passes `release`, mode and host mode as arguments and sends
`{"op":"hello","protocol":1}`. Reply with `op: "ready"`, `protocol: 1`,
`source`, `mode`, `hostMode`, `version: "sequential-1"` and `events: "ndjson"`.
Reply `mounted` to `mount`. For the initial drain and each subsequent step,
write observations on stdout before replying `{"op":"stepped"}`.
The kit checks each interactive NDJSON queue reply separately. Emit the
request during its update and finish each run in the command that started
it. Each work reply starts its queue observations with `host:queue-run`,
including the initial drain that publishes the empty value. A transition
group change may run to a yield before its request.
Neither a future request sent during mount nor a request buffered until a
later drain counts, even if concatenating all replies gives a valid trace.
Use one
JSON object per line, for example
`{"op":"event","event":"host:queue-run","seq":0}`. Increment `seq` across
the session, starting at zero. Put payloads in `fields`. The
[schema](../kit/adapter-protocol.schema.json) covers the envelope and
[host event declarations](../harness/trace/events.d.ts) give the fields.

| Fixture event | Meaning |
| --- | --- |
| `host:queue-run` | Start work on the queue, with no payload. |
| `host:queue-request` | Record an update with numeric call `id`, numeric step `label`, `priority` and `kind` (default `append`). |
| `host:queue-adjustment` | Record an applied adjustment with numeric `id` and `label`. Requests and adjustments share consecutive call IDs starting at 1. |
| `host:queue-publication` | Publish the visible string `value`, initially `""`. |
| `host:queue-yield` | Return control before a drain, with no payload. |
| `host:queue-drain` | End a run with the final string `value`, even if unchanged. |

From an [installed consumer](0483-library-verification.guide.md#install-the-checker), run
both projections from [LLP 0005 B6](0005-composition-contracts.explainer.md#b6-name-the-observation-projection-of-a-rewrite-claim).
Neither needs a React build. The declared runtime version must match the
handshake. Run each command even though each exits 1.

```sh
adapter=$(node --input-type=module -e "import { sequentialQueueAdapterPath } from '@0no-co/react-tla'; console.log(sequentialQueueAdapterPath)")
react-tla conformance --adapter "$adapter" --adapter-version sequential-1 --leaf update-queue --strict --mode production --host mutation --report every.json
react-tla conformance --adapter "$adapter" --adapter-version sequential-1 --leaf update-queue --strict --mode production --host mutation --projection drained --report drained.json
```

- **Every frame** gives 24 checks, 11 PASS and 13 FAIL. The sequential
  `rebase` jumps from `""` to `"1234"`, skipping `"13"`.
- **Drained** gives 23 checks, 22 PASS and 1 FAIL. The separate retention
  check drops out. `discard-render-adjustment` still fails because the
  yield already published `"12"` and clearing the adjustment cannot restore
  `"1"`. This projection still requires model acceptance of the trace.

The sequential queue cannot leave a render attempt uncommitted, so
neither tested translation of `yield` ([source checkout](../README.md#pin-the-proofs) `kit/adapter-protocol.test.mjs`)
passes all 23 drained checks. A `yield` that runs no work fails the four
fixtures that inherit an adjustment from an uncommitted attempt
([R-003](0010-update-queue.explainer.md#r-003)) — `eager-after-yield`,
`eager-after-discard`, `eager-with-base-identity` and
`separate-deferred-classes`. Running pending work on `yield`, as the
sequential example does, fails only `discard-render-adjustment`.

## Compare two queue adapters

Run the same [queue checks](#adapt-a-sequential-queue) for each adapter
with the same release, host, mode, inputs and projection. Save each report
and exit status separately. Match checks by full ID and compare the ordered
publications at the first difference. Missing checks and adapter errors
leave the comparison incomplete.

## Replay an allowed witness

From the [installed consumer](0483-library-verification.guide.md#install-the-checker), list
every witness of [R-158](0010-update-queue.explainer.md#r-158) in
[allowed.json](../conformance/allowed.public.json). JSON serialization preserves
the complete sequences and counter positions in all four scopes.

```sh
node --input-type=module <<'JS'
import allowed from '@0no-co/react-tla/allowed.json' with { type: 'json' }
console.log(JSON.stringify(allowed.find(row => row.id === 'R-158').scope, null, 2))
JS
```

Replay one production mutation case on release without a React build.
Choose the complete word **and** its position. For new words,
`positionsFor(sequence)` from `@0no-co/react-tla` enumerates positions.

```sh
node --input-type=module <<'JS'
import { replay } from '@0no-co/react-tla'
import allowed from '@0no-co/react-tla/allowed.json' with { type: 'json' }

const { scope } = allowed.find(row => row.id === 'R-158')
const { witnesses, ...variant } = scope.find(s => s.mode === 'production' && s.hostMode === 'mutation')
const word = 'adjust-unless/deferred-identity/yield/value'
const input = witnesses.find(w => w.position === 0 && w.sequence.join('/') === word)
if (!input) throw new Error('Missing witness')
for await (const { events } of replay(variant, [input])) {
  const frames = events.filter(e => e.event === 'host:queue-publication').map(e => e.value)
  console.log(variant.source, JSON.stringify(frames))
}
JS
```

Release 19.3.1 prints `release ["","1","41","41"]`. The pinned build
records `main ["","1","41"]`. Every-frame comparison keeps the repeated
final frame. Drained comparison sees `"41"` on both builds.

## Test a patched npm `react-reconciler` bundle via `--adapter`

`RTLA_MUTATED_BUNDLE` in [harness/adapter/load-react.mjs](../harness/adapter/load-react.mjs)
stays restricted to `--source main` (a built React checkout). To inject a
fault into the installed npm `react-reconciler` release bundle without building
React from source or editing `node_modules`, write a patched copy and a thin
`--adapter` wrapper in a temporary directory and run `react-tla conformance` from the consumer project.
Import `loadReact` from `@0no-co/react-tla/loader` or the package root. Call
`loadReact('release', mode, (react, constants) => hostConfig)` in a fresh
process with the matching `NODE_ENV`. The return value contains that React
instance, reconciler constants, the mock scheduler and the reconciler.
An optional fourth argument `{ bind(factory, config) { return factory(config) } }`
lets the caller observe binding. Use the supplied React instance for hooks.
The loader validates package versions and mode, and rejects source builds and
instrumentation options. Use `captureReleaseTrace` for supported capture.
Resolve any additional recipe assets relative to the exported package manifest.

This recipe applies the `drop-replay-copy` edit from
the mutation driver ([source checkout](../README.md#pin-the-proofs) `mutants/react/make.mjs`) to npm
`react-reconciler.production.js` and delegates the protocol to
[harness/adapter.mjs](../harness/adapter.mjs):

```sh
(
set -eu
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
node --input-type=module - "$scratch" <<'JS'
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = process.argv[2]
const base = import.meta.resolve('@0no-co/react-tla/package.json')
const target = createRequire(new URL('harness/package.json', base))
  .resolve('react-reconciler/cjs/react-reconciler.production.js')
const original = readFileSync(target, 'utf8')
const start = original.indexOf('function updateReducerImpl(')
const end = original.indexOf('function rerenderReducer(', start)
const clone = /\(newBaseQueueLast = newBaseQueueLast\.next =\s*\{\s*lane: 0,\s*revertLane: 0,\s*gesture: null,\s*action: update\.action,\s*hasEagerState: update\.hasEagerState,\s*eagerState: update\.eagerState,\s*next: null\s*\}\)/g
const body = original.slice(start, end)
if ([...body.matchAll(clone)].length !== 1) throw new Error('Expected one hook replay copy')
const patched = join(dir, 'react-reconciler.production.js')
writeFileSync(patched, original.slice(0, start) + body.replace(clone, 'void 0') + original.slice(end))
writeFileSync(join(dir, 'adapter.mjs'), `import Module from 'node:module'
import { readFileSync } from 'node:fs'
const patch = readFileSync(${JSON.stringify(patched)}, 'utf8')
const prev = Module._extensions['.js']
Module._extensions['.js'] = function (mod, filename) {
  if (filename === ${JSON.stringify(target)}) return mod._compile(patch, filename)
  return prev(mod, filename)
}
await import(${JSON.stringify(new URL('harness/adapter.mjs', base).href)})
`)
JS
status=0
react-tla conformance --adapter "$scratch/adapter.mjs" --leaf update-queue --strict --mode production --host mutation --report "$scratch/report.json" || status=$?
node -e 'for (const row of require(process.argv[1]).reports.flatMap(r => r.checks)) if (row.status === "FAIL") console.log(row.id, row.proof?.key, row.finding)' "$scratch/report.json"
exit "${status:-0}"
)
```

Expect exit 1 with four unexpected failures (`rebase`, `interrupt`,
`silent-transition-commit`, and `eager-with-base-identity`) while the known
[R-002](0010-update-queue.explainer.md#r-002) retention finding stays allowed.

## Capture release commits

From an [installed consumer](0483-library-verification.guide.md#install-the-checker), use
`captureReleaseTrace` for synchronous work on the release mutation host.
No React build is needed. Use the supplied React instance for hooks.
`read` projects the committed host children to cloneable fields for
`tlaTraceValue`. The helper adds `kind`, `text`, `snapshot` and `snapshots` and records every commit, including
equal consecutive frames. A drain repeats host microtasks and mock scheduler
flushes until idle, throwing after `maxRounds` (default 100) if work remains.
It does not wait for external promises, timers or I/O.

For one store reader, use `replayStoreTrace` with the snapshot projection.
For async resources, `captureReleaseTraceAsync` supplies a retry opportunity
and can report pending work separately. See the [store capture guide](0443-release-capture.guide.md)
and [outcome checks](0446-store-boundary.explainer.md#b1).

Use plain records and arrays for nested fields. The returned `rows` are
deeply frozen. Pass them directly to replay and keep the original replay
result for `consumerVerdict`. The `captured in this process` mark identifies
that unchanged array. Copies, file input and other recorders get the caveat
`trace origin not verified`. The mark cannot identify the component you ship, and code
that alters the kit's modules can defeat it.

The counter starts at zero. Its only passive effect dispatches one increment.
The host's `value` prop is the reducer state. The trace model requires the
mount, the increment and a drain at the committed value. The safety property
limits the count to one. Doubling the increment should violate it, and the
original model must reject a recording with that doubled value.

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { captureReleaseTrace, checkModule, replayWordTrace } from '@0no-co/react-tla'

const capture = captureReleaseTrace({
  mode: 'production',
  component(React) {
    const [value, add] = React.useReducer((n, delta) => n + delta, 0)
    React.useEffect(() => { add(1) }, [])
    return React.createElement('count', { value })
  },
  read: ([child]) => ({ value: child.props.value }),
})
const render = (word, delta = 1) => String.raw`---- MODULE CountTrace ----
EXTENDS Naturals, Sequences
VARIABLES cursor, count
Word == ${word}
Init == cursor = 1 /\ count = 0
Next ==
  /\ cursor <= Len(Word)
  /\ LET row == Word[cursor] IN
       /\ CASE cursor = 1 -> row.kind = "frame" /\ UNCHANGED count
            [] cursor = 2 -> row.kind = "frame" /\ count' = count + ${delta}
            [] OTHER -> cursor = 3 /\ row.kind = "drained" /\ UNCHANGED count
       /\ count' = row.value
  /\ cursor' = cursor + 1
AtMostOne == count <= 1
NeverAccepted == cursor <= Len(Word) \/ cursor # 4
====
`
const cfg = 'INIT Init\nNEXT Next\nCHECK_DEADLOCK FALSE\nINVARIANT '
const options = {
  reactTlaRevision: process.env.REACT_TLA_REVISION,
  ...capture, model: 'CountTrace', renderModule: render, checkModule,
  safetyConfig: cfg + 'AtMostOne\n', acceptConfig: cfg + 'NeverAccepted\n',
  properties: ['AtMostOne'],
  faults: { AtMostOne: (_, tampered) => render(tampered, 2) },
  tamperedRows: capture.rows.with(1, { kind: 'frame', value: 2 }),
}
const result = replayWordTrace(options)
assert.ok(result.accepted, result.reason)
assert.equal(result.traceOrigin, 'captured in this process')
assert.ok(result.rejectedTampered)
console.log(JSON.stringify({ ...capture, accepted: result.accepted, rejectedTampered: result.rejectedTampered }))
JS
```

Expect React `19.3.1`, frames `0` and `1`, then `drained` at `1`, with both
checks true. This grades one recorded word. Follow the
[consumer rules](0483-library-verification.guide.md#check-your-own-library-model) for a library claim.

For more steps, retain the reducer dispatcher in a closure and supply a
synchronous `steps(s)` callback. After mount settles, call
`s.dispatch('transition', () => add(2))` (also `'sync'` or `'default'`),
`s.yield()` to let concurrent work run up to a render yield, `s.flush()`
for one round, or `s.drain()` to record a drained row. The helper finishes
with a drain and unmounts off the record. Set `mode: 'development'` to
repeat in development.

## Recheck library observations offline

A [selector write](0329-library-selector-store.explainer.md#b4-apply-every-captured-input-and-frame-in-order) can be
the last event in a legal prefix. A [navigation](0330-library-cache-router.explainer.md#b6-replay-the-captured-navigation-and-cache-schedule)
can be too. Neither tells you that the recorder finished. Here the caller
checks the observations against the existing trace models, then checks
that the requested workload ran to its last drain.

Set `revision` to the full proof commit expected for the recording.
The grader checks it against the installed package. If the package lacks
revision metadata, set `REACT_TLA_REVISION` independently from the
[matching release](../README.md#pin-the-proofs).
Set `recording` to the file of selector batches and both router settlement
orders captured in that checkout. Set `receipt` to the separately trusted
receipt binding those bytes to the revision, React pin and build. A party
supplying both files could replace them together. Grading needs only the
installed checker and those inputs.

```sh
node --input-type=module - "$revision" "$recording" "$receipt" <<'JS'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { completedModelCheck, reactTlaRevision, tlaTraceValue, withScratch } from '@0no-co/react-tla/host-replay'
import { checkModule } from '@0no-co/react-tla/checker'
import { moduleIndex, moduleLibraries } from '@0no-co/react-tla/specs'
import { library, tree } from '@0no-co/react-tla/public-contracts'

const [revision, recording, receipt] = process.argv.slice(2)
const [expected, digest] = JSON.parse(readFileSync(receipt))
const bytes = readFileSync(recording)
assert.equal(hash('sha256', bytes), digest, 'recording changed')
const transcript = JSON.parse(bytes)
assert.ok(Array.isArray(transcript) && transcript.length === 2)
const [identity, runs] = transcript
assert.ok(Array.isArray(identity) && identity.length === 3 && Array.isArray(identity[2]))
assert.deepEqual(identity, expected, 'capture identity')
assert.match(revision, /^[0-9a-f]{40}$/)
assert.equal(identity[0], revision, 'proof revision')
assert.equal(reactTlaRevision() ?? process.env.REACT_TLA_REVISION, revision, 'installed proof revision')
const pin = new URL('react.sha', import.meta.resolve('@0no-co/react-tla/package.json'))
assert.equal(identity[1], readFileSync(pin, 'utf8').trim(), 'React pin')
assert.equal(identity[2].length, 7)
for (const sha of identity[2]) assert.match(sha, /^[0-9a-f]{64}$/)

const mode = 'production', host = 'mutation'
assert.ok(runs.every(run => Array.isArray(run) && run.length === 2))
assert.deepEqual(runs.map(([args]) => args), [
  [mode, host, 'selectors', 'batched'],
  [mode, host, 'router', 'obsolete-first'],
  [mode, host, 'router', 'latest-first']
], 'requested runs')

function fields(row, ...names) {
  assert.deepEqual(Object.keys(row).sort(), names.sort(), 'observation fields')
}
function decode(event, i, selectors) {
  assert.ok(Array.isArray(event) && event.length === 2, 'numbered observation')
  const [index, row] = event
  assert.equal(index, i, 'observation order')
  const { kind, screen, selected } = row
  if (selectors && kind === 'write') {
    fields(row, 'kind', 'value')
    assert.ok(Number.isSafeInteger(row.value))
  } else if (selectors) {
    assert.ok(['frame', 'drained'].includes(kind))
    fields(row, 'kind', 'selected')
    assert.ok(Array.isArray(selected) && selected.length === 2 && selected.every(Number.isSafeInteger))
  } else if (kind === 'navigate' || kind === 'settle') {
    fields(row, 'kind', 'route')
    assert.ok([2, 3].includes(row.route))
  } else {
    assert.ok(['frame', 'peek', 'drained'].includes(kind))
    fields(row, 'kind', 'screen')
    fields(screen, 'view', 'route', 'value', 'pending')
    assert.ok(['fallback', 'content'].includes(screen.view) && typeof screen.pending === 'boolean')
    assert.ok(Number.isSafeInteger(screen.route) && Number.isSafeInteger(screen.value))
  }
  return row
}

const modules = moduleIndex(tree)
function replay(model, rows) {
  withScratch('react-tla-libraries-', dir => {
    const file = join(dir, 'LibraryReplay.tla')
    const cfg = join(library, model + '.trace.cfg')
    writeFileSync(file, ['---- MODULE LibraryReplay ----', 'EXTENDS ' + model,
      'Witness == ' + tlaTraceValue(rows), '====', ''].join('\n'))
    const result = checkModule(file, cfg, dir, 1, moduleLibraries(tree, modules, file))
    assert.ok(completedModelCheck(result), result.output)
    const count = result.output.match(/(\d+) distinct states found, 0 states left on queue\./)
    assert.equal(Number(count?.[1]), rows.length + 1, 'incomplete checker output')
  })
}

for (const [args, events] of runs) {
  const selectors = args[2] === 'selectors'
  const model = selectors ? 'SelectorStoreTrace' : 'CacheRouterTrace'
  const rows = events.map((event, i) => decode(event, i, selectors))
  assert.ok(rows.length >= 2, 'missing mount or first action')
  replay(model, rows.slice(0, 2))
  console.log(...args, 'prefix accepted', 2)
  replay(model, rows)

  const settle = args[3] === 'latest-first' ? [3, 2] : [2, 3]
  const navigate = route => [['navigate', route], 'peek', 'drained']
  const workload = selectors
    ? [[1], [3], [2, 0], [0], [3, 2]].flatMap(batch => [...batch, 'drained'])
    : [...navigate(2), ...navigate(3), ...settle.flatMap(r => [['settle', r], 'drained']), ...navigate(2)]
  const observed = rows.filter(e => e.kind !== 'frame').map(e =>
    e.kind === 'write' ? e.value : 'route' in e ? [e.kind, e.route] : e.kind)
  assert.deepEqual(observed, workload, 'actions and drains')
  assert.equal(rows[0].kind, 'frame', 'mount')
  for (const [i, row] of rows.entries()) {
    if (row.kind === 'navigate') assert.equal(rows[i + 1]?.kind, 'peek', 'immediate peek')
  }
  assert.equal(rows.at(-1).kind, 'drained', 'last drain')
  console.log(...args, 'complete', rows.length)
}
JS
```

On the recorded pin expect 17 observations for the selectors and 18
for each router order. The checker visits the initial state and one
state per observation. The first call checks a two-event prefix.
The second call checks the entire word.
Frames can vary between actions. The receipt protects even identical
repeated publications, while the workload check requires every batch,
peek, settlement and drain in order.

Only a successful exit grades all three runs. A legal prefix, an end
marker supplied by the producer or a digest computed from the received
file alone cannot establish completion. Credit covers these observations
and choices only, with the [trace limit](0487-conformance-results.explainer.md#r-129).

## Grade saved conformance reports

Pass the full check ID to `react-tla explain` to see the area,
run command and owning rule's proof. For example, use
`update-queue/eager-after-yield/release/production/mutation`. A fixture
name alone can refer to several areas and gives hints on the unknown-key path.

Set `report` to the saved JSON file and `code` to the producing command's
exit status. A signal or missing status cannot pass.

Set `inventory` to the absolute path of
`conformance/reports` from the trusted checkout matching the installed
revision, or a copy of that directory. The package omits these reports.

The third argument to [evaluateGate](../kit/reporting/allowed.mjs) is an ordered
inventory you trust. Here it comes from the four committed reports.
A caller can instead supply the planned `build`, `grading` and ordered
`checks` without any verdicts. Include `projection: 'drained'` in each
planned report only for a drained comparison. For a named queue pass,
the publication list must start with the empty string. A drained comparison
requires the fixture's final value. An ordinary comparison requires the
whole list, including intermediate publications. The separate retention
check requires the adjustment in every publication from its first
appearance onward and is absent from drained comparisons. Even when only
that check is selected, the R-002 allowance requires the recorded loss
finding and exactly `["", "1", "13", "12"]`. The adjustment `3` must appear
and then disappear when the deferred request `2` takes effect.
A complete strict inventory
requires every publication. Keep each check's `id`, `source`, `mode`,
`hostMode`, `sourceTag`, `level` and, where present, `version`, `seed`,
`bound`, `words` and `runs`. Never take the plan from the output being
graded. The two-argument call alone checks allowances.

```sh
node --input-type=module - "$report" "$code" "${inventory:?set the trusted reports directory}" <<'JS'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { evaluateGate } from '@0no-co/react-tla/gate'

const [file, exit, inventory] = process.argv.slice(2)
const pin = readFileSync(new URL('react.sha', import.meta.resolve('@0no-co/react-tla/package.json')), 'utf8').trim()
const expected = ['grey-box-' + pin.slice(0, 12), 'black-box-19.3.1'].flatMap(prefix =>
  ['development', 'production'].map(mode =>
    JSON.parse(readFileSync(join(inventory, prefix + '-' + mode + '.json')))))
const variants = expected.flatMap(({ build: { source, mode } }) =>
  ['mutation', 'persistence'].map(hostMode => ({ source, mode, hostMode })))
const { reports, unexpected, unused } = JSON.parse(readFileSync(file))
const checks = reports.flatMap(r => r.checks)
const options = { reports, variants, complete: true }
// An older evaluator that ignores the inventory must fail this control.
await assert.rejects(evaluateGate(checks, options, []), /Invalid report selection/)
const result = await evaluateGate(checks, options, expected)
console.log(JSON.stringify(result))
assert.deepEqual(result, { unexpected, unused })
assert.deepEqual(result, { unexpected: [], unused: [] })
assert.equal(exit, '0')
JS
```

The [allowances and skip prerequisites](0487-conformance-results.explainer.md#b3-the-gate-enforces-the-strict-report)
still apply. Inspect the retained `FAIL` rows alongside
`summary.allowedFailureClasses` and `summary.allowedWitnesses`. This checks reported
verdicts and coverage, including the retained fixed observations
against the reference shipped with this revision. It does not rerun
React, check API coverage or compare all report fields for drift.

For a partial job, supply only its independently selected variants and
ordered checks and set `complete: false`. An omitted check then gives no
credit and does not consume an allowance. Selected fixed passes still
require the driver’s evidence, including the Scheduler task order, class
callbacks and Strict Mode steps. Each selected generated leaf
still needs its full word coverage and consistent verdict. At length four,
the kit counts lane stutters and simultaneous claims, render attempts
and unwind suffixes, and commits from the requested scripts. Moving a
checked word into an exclusion breaks that comparison even if the total
word count stays fixed. Keep standard grading separate
from strict grading. Use the historical main pair only with its own
full SHA and selected variants, separately from the current four.
The archived grey-box reports for `f732f2ad70f3334c7631b4cf7da413b0471521ea`
record 1,260,180 queue calculations per variant at bound four. Only that
experimental build with the scheduling-profiler patch uses this count.
The current main reports record 1,259,416 per variant.
