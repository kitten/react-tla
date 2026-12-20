# Adapter controls in the source checkout

## Try a local adapter

Run this block with `sh` from a [source checkout](../../README.md#pin-the-proofs)
containing this example. Use the default checker. No pinned React build
is needed. The program in the temporary directory owns its protocol loop
and 2g encoding. It shares the release loader, host and queue driver to
hold the subject fixed while changing the producer. Use only trusted local
code. The adapter executes with your permissions.

See [Protocol 1](../0484-adapters-and-replay.guide.md#follow-an-adapter-session) for the handshake and event order.

Here the caller requests three exact check IDs for release production
with a mutation host. Empty root and rebase are mandatory. Interrupt is
optional **for this trial only**. The adapter owner supplies `claims`
separately from the exchange. An unsupported optional case stays visible
as unclaimed. Every requested claim must yield exactly one passing check
in request order, including an optional case once claimed. Unknown and
duplicate IDs fail. Never derive the mandatory set from the claims.

```sh
set -eu
pnpm --filter react-tla-harness run generate:trace-types >&2
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
: > "$dir/checks"
cat > "$dir/adapter.mjs" <<'JS'
import assert from 'node:assert/strict'
import { appendFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { pathToFileURL } from 'node:url'

const load = path => import(pathToFileURL(resolve(path)))
const { loadReact } = await load('harness/load-react.mjs')
const { makeHost } = await load('harness/host.mjs')
const { makeQueueFixture } = await load('tree/l0/update-queue/drive.mjs')
const require = createRequire(resolve('harness/package.json'))
const { installEventLogger, events, flushEventLogger } = require('2g')
const [source, mode, hostMode] = process.argv.slice(2)
assert.equal(source, 'release')
assert.equal(mode, process.env.NODE_ENV)
installEventLogger()
const log = events('host')
let seq = 0
function emit(name, fields = {}) {
  log(name, { ...fields, seq: seq++ })
}

const input = createInterface({ input: process.stdin })[Symbol.asyncIterator]()
const next = async () => JSON.parse((await input.next()).value)
const reply = row => process.stdout.write(JSON.stringify(row) + '\n')
assert.deepEqual(await next(), { op: 'hello', protocol: 1 })
let host
const build = loadReact(source, mode, (react, constants) => {
  host = makeHost(react, constants, emit, hostMode)
  return host.config
})
const { react, reconciler, constants, scheduler } = build
reply({ op: 'ready', protocol: 1, source, mode, hostMode, version: react.version })
const { op, fixture } = await next()
assert.equal(op, 'mount')
const raise = error => { throw error }
const root = reconciler.createContainer(host.container, constants.ConcurrentRoot,
  null, false, null, '', raise, raise, raise, () => {}, null)
if (fixture === 'empty') {
  reconciler.updateContainer(react.createElement(react.Fragment), root, null, null)
  reply({ op: 'mounted' })
  assert.deepEqual(await next(), { op: 'flush' })
  host.drainMicrotasks()
  scheduler.unstable_flushAllWithoutAsserting()
  host.drainMicrotasks()
  await flushEventLogger()
  reply({ op: 'idle', childCount: host.container.children.length })
  assert.ok((await input.next()).done)
} else {
  assert.ok(fixture === 'rebase', 'unsupported fixture')
  const queue = makeQueueFixture(build, host, root, emit)
  reply({ op: 'mounted' })
  for await (const line of input) {
    queue.step(JSON.parse(line))
    await flushEventLogger()
    reply({ op: 'stepped' })
  }
}
appendFileSync(new URL('./checks', import.meta.url), fixture + '\n')
JS

claims='["empty-root/release/production/mutation","update-queue/rebase/release/production/mutation"]'
pnpm exec node --input-type=module - "$dir/adapter.mjs" "$claims" <<'JS'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { run } from '@0no-co/react-tla/run'
import { gradeFixture } from '@0no-co/react-tla/report'
import { fixtures } from './tree/l0/update-queue/drive.mjs'

const adapter = pathToFileURL(process.argv[2])
const variant = { source: 'release', mode: 'production', hostMode: 'mutation' }
const axis = [variant.source, variant.mode, variant.hostMode].join('/')
const empty = 'empty-root/' + axis
const rebase = 'update-queue/rebase/' + axis
const interrupt = 'update-queue/interrupt/' + axis
const known = new Map([[empty, 'empty'], [rebase, 'rebase'], [interrupt, 'interrupt']])
const required = [empty, rebase]
const requested = [...required, interrupt]
const claimed = JSON.parse(process.argv[3])

for (const ids of [requested, claimed]) {
  assert.ok(Array.isArray(ids), 'missing ID list')
  assert.equal(new Set(ids).size, ids.length, 'duplicate ID')
  for (const id of ids) assert.ok(known.has(id), 'unknown ID: ' + id)
}
for (const id of required) {
  assert.ok(requested.includes(id), 'missing request: ' + id)
  assert.ok(claimed.includes(id), 'missing claim: ' + id)
}
console.error('requested', requested, 'claimed', claimed)
console.error('unclaimed', requested.filter(id => !claimed.includes(id)))
const selected = requested.filter(id => claimed.includes(id))
const checks = []
for (const id of selected) {
  if (id === empty) {
    const { version } = await run(variant, adapter)
    checks.push({ id, ...variant, version, level: 'MUST', sourceTag: 'DERIVED', status: 'PASS' })
  } else {
    const fixture = fixtures.find(f => f.id === known.get(id))
    checks.push(...await gradeFixture(variant, fixture, true, adapter))
  }
}
assert.deepEqual(checks.map(row => row.id), selected, 'missing or unexpected row')
for (const row of checks) assert.equal(row.status, 'PASS', row.finding)
const dispatched = readFileSync(new URL('./checks', adapter), 'utf8')
assert.equal(dispatched, selected.map(id => known.get(id) + '\n').join(''), 'adapter dispatch mismatch')
console.error('observed', checks.map(row => row.id))
console.log(JSON.stringify({ checks }))
JS
```

Expect two `PASS` rows on stdout, with version `19.3.1` and rebase
publications `["", "13", "1234"]`. Stderr shows the requested, claimed,
unclaimed and observed IDs. The temporary dispatch log also checks that
the supplied program actually handled the mounts. This catches an older
kit that ignores extra arguments. The log alone gives no evidence of
model agreement. Rebase still needs the [queue check](../0010-update-queue.explainer.md)
and the expected publications.

Try removing the rebase claim. The caller fails before starting either
session. Adding `update-queue/interrupt/release/production/mutation` to
the claims without extending the adapter fails at mount. To exercise it,
also allow `interrupt` beside `rebase` at the fixture assertion. The same
queue driver can perform the extra yield.

This is a caller-owned partial run. It gives no credit for an unclaimed
check and cannot supply a `SKIP` or an allowance to the repository gate.
The [release gesture prerequisite](../0487-conformance-results.explainer.md#b3-the-gate-enforces-the-strict-report)
and full strict coverage still apply there.

## Compare two queue adapters

Use one clean [proof revision](../../README.md#pin-the-proofs) containing
this example and its frozen install for both subjects. Set `revision=$(git rev-parse HEAD)` in that checkout.
Run the control first.
Then change `candidate` to the path of a trusted local adapter using the
[same protocol](#try-a-local-adapter). Save its bytes and the baseline's
alongside the JSON and exit status. Keep both programs and their imports
fixed during the trial. The hashes identify entry files. They cannot
authenticate what another program loaded or observed.

Both adapters must use this workspace's release packages, production
black-box observations and both host modes. They must support all three
[queue fixtures](../../tree/l0/update-queue/fixtures.json) selected below.
Each session starts fresh. Reversing independent jobs is legal. Within
a session the kit sends the same initial drain and ordered choices and
grades each trace against the [queue model](../0010-update-queue.explainer.md)
and the fixture's strict expectations. Compare ordered publications and
findings only after aligning the two sets of grades by full check ID.

```sh
set -eu
baseline=harness/adapter.mjs
candidate=$baseline
pnpm --filter react-tla-harness run generate:trace-types >&2
pnpm exec node --input-type=module - "$revision" "$baseline" "$candidate" <<'JS'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { release } from './harness/load-react.mjs'
import { evaluateGate } from '@0no-co/react-tla/gate'
import { adjustmentCheck, gradeFixture } from '@0no-co/react-tla/report'
import { fixtures } from './tree/l0/update-queue/drive.mjs'

const [revision, baseline, candidate] = process.argv.slice(2)
assert.match(revision, /^[0-9a-f]{40}$/)
assert.equal(release.react, '19.3.1')
const build = { source: 'release', mode: 'production', observation: 'black-box', release }
const variants = ['mutation', 'persistence'].map(hostMode =>
  ({ source: build.source, mode: build.mode, hostMode }))
const jobs = variants.flatMap(variant =>
  ['rebase', 'interrupt', 'isolated-adjustment-retention'].map(name =>
    ({ variant, fixture: fixtures.find(f => f.id === name) })))
const inputs = new Map()
const checks = []
for (const { variant, fixture } of jobs) {
  const suffix = '/release/production/' + variant.hostMode
  const id = 'update-queue/' + fixture.id + suffix
  inputs.set(id, fixture)
  checks.push({ id, ...variant, sourceTag: fixture.sourceTag, level: 'MUST', version: release.react })
  if (fixture.id === 'isolated-adjustment-retention') {
    const derived = adjustmentCheck + suffix
    inputs.set(derived, fixture)
    checks.push({ id: derived, ...variant, sourceTag: 'DERIVED', level: 'MUST' })
  }
}
const plan = { build, grading: 'strict', checks }
const digest = path => hash('sha256', readFileSync(path))
const scope = { revision, lock: digest('pnpm-lock.yaml'), build, grading: plan.grading,
  observer: 'ordered publications', jobs }

async function collect(path, order) {
  const sha256 = digest(path)
  const rows = []
  for (const job of order) {
    assert.ok(jobs.some(input => isDeepStrictEqual(job, input)), 'incompatible workload')
    const { variant, fixture } = job
    rows.push(...await gradeFixture(variant, fixture, true, pathToFileURL(path)))
  }
  assert.equal(digest(path), sha256, 'adapter changed')
  return { path, sha256, rows }
}

async function grade({ path, sha256, rows }) {
  const found = new Map()
  const errors = []
  for (const row of rows) {
    if (!inputs.has(row.id)) errors.push('extra ' + row.id)
    if (found.has(row.id)) errors.push('duplicate ' + row.id)
    found.set(row.id, row)
    if (!Array.isArray(row.publications)) errors.push('unobserved ' + row.id)
  }
  for (const id of inputs.keys()) if (!found.has(id)) errors.push('missing ' + id)
  if (errors.length) return { path, sha256, rows, errors }
  const ordered = checks.map(({ id }) => found.get(id))
  const reports = [{ build, grading: 'strict', checks: ordered }]
  const gate = await evaluateGate(ordered, { reports, variants, complete: false }, [plan])
  if (gate.unexpected.length || gate.unused.length) process.exitCode = 1
  return { path, sha256, rows: ordered, gate }
}

function observation({ publications, status, ruling, finding }) {
  return { publications, status, ruling, finding }
}

const left = await grade(await collect(baseline, structuredClone(jobs)))
const right = await grade(await collect(candidate, structuredClone(jobs).reverse()))
const result = { scope, baseline: left, candidate: right }
if (left.errors || right.errors) {
  process.exitCode = 1
} else {
  result.changes = []
  for (const [i, a] of left.rows.entries()) {
    const b = right.rows[i]
    if (isDeepStrictEqual(observation(a), observation(b))) continue
    const change = a.status === b.status ? 'changed' : a.status + ' to ' + b.status
    result.changes.push({ id: a.id, change })
    if (!result.witness) {
      const { id, steps } = inputs.get(a.id)
      result.witness = { fixture: id, steps: [{ op: 'drain' }, ...steps], baseline: a, candidate: b }
    }
  }
}
console.log(JSON.stringify(result))
JS
```

Expect eight grades on each side and no changes. Three fixtures on
two hosts give six passes. Each retention run also yields a separate
[known failure](../0010-update-queue.explainer.md#r-002). Inspect both gates
even if the observations agree. A new failure or an unused allowance
fails the trial. A missing, extra, duplicate or unobserved case prevents
comparison. A different release or observer needs a separate trial.

For a negative control, save the first JavaScript block inside
[Try a local adapter](#try-a-local-adapter) as a scratch candidate in a writable
temporary directory.
In its `unsupported fixture` check replace the condition
with `['rebase', 'interrupt', 'isolated-adjustment-retention'].includes(fixture)`.
Replace its `const queue = makeQueueFixture(...)` line with this code.

```js
const view = { ...react, createElement(type, props, ...children) {
  if (type === 'queue-value' && fixture === 'rebase' && props.value === '13') {
    props = { ...props, value: '1' }
  }
  return react.createElement(type, props, ...children)
} }
const queue = makeQueueFixture({ ...build, react: view }, host, root, emit)
```

Run the comparison again with that candidate. Expect exit 1 and two
`PASS to FAIL` changes. The first `witness` names `rebase`, includes the
steps after mount and shows `["","13"]` against `["","1"]` in the first
two publications. Replay with the same revision, lockfile and programs
and check their hashes and the host in the two rows. A change from
`FAIL` to `PASS` can leave an allowance unused even when the original
fixture now fails. Keep both findings.

This compares a finite set of observations. It gives no credit for
unrun schedules, progress or general equivalence. The full gate still
checks the generated words and their individual counterexamples.
