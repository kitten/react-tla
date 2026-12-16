# Using LLP in react-tla

**Type:** Guide
**Status:** Active
**Systems:** LLP and TLA+
**Date:** 2026-12-01

## Layout

Use numbered files under `llp/` with a `.explainer.md` or `.guide.md`
suffix and a metadata block. Use Active for a current contract, Draft for
work in progress, and Deferred for intentionally postponed work. Numbers
identify documents permanently. Use sparse `@ref LLP` references to the
section that explains an implementation decision.

Explain rules, justifications and exceptions in LLPs or TLA, or cite React
docs, tests or source comments. Keep other Markdown and code comments terse.

## Behaviour explainers

Use Intent and status, Behaviour, Sources, Invariants, Model, Rulings, and
Verification and completion. Add Boundary contract for compositions.
Number Behaviour headings `B1:`, `B2:` and so on. Cite in-repo material
only. For upstream evidence use the `Docs <page>#<anchor>`,
`Test <file> "<title>"`, and `Source <file>:<line>@<sha>` forms in the
[docs](../docs/support/docs-index.md), [test](../docs/support/test-index.md),
and [source](../docs/support/source-index.md) indexes. Put external links in
support files.

Place standalone check profiles in the model node's `manual-configs/`
directory. Their launchers select them explicitly, and the bound inventory
tracks their evidence separately from ordinary model discovery.

## Pairing

Choose an LLP's scope by the behaviour it describes. Several tree nodes may
share one LLP and several modules may state the rules of one LLP.

Every invariant or temporal property named in a checker config has an
immediately preceding `@ref LLP` rule reference with a `#bN` anchor on its
TypeScript or hand-written TLA definition. Use a block comment in TypeScript
and a TLA block or line comment in hand-written modules. Name the matching
property in the rule as `TLA tree/l0/node/Module.tla#Property`. A rule with
no TLA property must explicitly say `prose-only`.

List checked backwards invariants in the Invariants section, with a TLA
property on the same line as the INV id. Add `@invariant INV-...` to the
property's comment alongside the LLP rule reference. Update prose and checked
properties together.

## Verification

Run `pnpm check llp-refs` for numbered targets, anchors and evidence
citations. Run `pnpm check pairing` for both directions of the property
mapping and the invariants listed by each LLP.

For each check, name its passing profile or replay command and record the
inputs and assumptions that bound the claim. For a guarded property, show
how the triggering case is reachable in the credited profile. Distinguish
passing checks, expected counterexamples and recorded allowances.

## Reuse pinned inputs

Run these two examples independently from an installed source revision
containing this section. Use the [source pinning steps](../README.md#pin-the-proofs)
with that revision's full commit ID. The examples need no React build.
Keep your configuration, selected fixture and input hashes with that ID
when comparing revisions. An archive replay still requires the checkout,
artifacts and command recorded for that run.

### Supply a selector configuration

[LLP 0329](0329-library-selector-store.explainer.md) gives the two
properties and the limits of the selector model. Here the consumer sets
the step budget and value domain. Use the default native everystate 0.4.7
with `TLA_CHECKER` and `REACT_TLA_ENGINE` unset.

Pass an empty array as the fourth argument to `moduleLibraries` to collect
the entry module and its transitive imports from the indexed tree.
The array receives real paths after resolution. Standard modules come
from the checker. Each collected name must have one indexed source,
including when a local symlink reaches it. The returned library paths
still support a direct run.

The first run uses those paths. The second runs in a scratch directory
with copies of just the resolved files. Both use the same caller-owned
configuration. The path and SHA-256 pairs below identify the expected
inputs independently of what the resolver finds.

```sh
pnpm exec node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { constants, copyFileSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { basename, join, relative, sep } from 'node:path'
import { withScratch } from './kit/host-replay.mjs'
import { checkModule } from './scripts/checker.mjs'
import { moduleIndex, moduleLibraries } from './scripts/specs.mjs'

const tree = realpathSync('tree')
const model = join(tree, 'l5/library-contracts/SelectorStore.tla')
const files = []
const libraries = moduleLibraries(tree, moduleIndex(tree), model, files)
const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex')
const inputs = () => files.map(file => [relative(tree, file).split(sep).join('/'), digest(file)])
const pinned = [
  ['l5/library-contracts/SelectorStore.tla',
   'bf230944fcd7ff78fe450ffb6bc66b4e238319e3e588a26916b7299f4644f340'],
  ['l0/external-store/ExternalStoreContract.tla',
   '7a419fc245eb0efbbbe6beb104a7d7217d216efb2561d0ae9da8084a0cf4e007'],
]
assert.deepEqual(inputs(), pinned)

for (const [budget, values] of [[2, '0, 1'], [4, '0, 1, 2, 3']]) {
  withScratch('react-tla-', dir => {
    const cfg = join(dir, 'SelectorStore.cfg')
    const text = [
      'SPECIFICATION Spec',
      'CONSTANTS Budget = ' + budget + ' Values = {' + values + '}',
      'CHECK_DEADLOCK FALSE',
      'INVARIANTS FreshSelection ChangedReadersOwed',
    ].join('\n') + '\n'
    writeFileSync(cfg, text, { flag: 'wx' })
    function run(file, paths) {
      assert.equal(readFileSync(cfg, 'utf8'), text)
      const { status, output } = checkModule(file, cfg, dir, 1, paths)
      assert.equal(status, 0, output)
      const counts = output.match(/(\d+) states generated, (\d+) distinct states found, 0 states left on queue\./)
      assert.ok(counts, output)
      return counts[0]
    }
    const direct = run(model, libraries)
    for (const [i, file] of files.entries()) {
      const copy = join(dir, basename(file))
      copyFileSync(file, copy, constants.COPYFILE_EXCL)
      assert.equal(digest(copy), pinned[i][1])
    }
    assert.equal(run(join(dir, basename(model)), []), direct)
    assert.deepEqual(inputs(), pinned)
    console.log(budget, direct)
  })
}
JS
```

Expect 7 distinct states at budget 2 and 74 at budget 4, with an empty
queue for each run. These counts apply to the configurations here.
They leave the recorded profiles and their bounds unchanged.

### Reuse a root schedule fixture

Select the [LLP 0013 B6](0013-root-schedule.explainer.md#b6-fixtures-replay-the-schedule)
two-root case by its unique ID. Collect the requests and expected replies
from its own driver, including the initial drain. This gives a consumer
the exact inputs to replay. Collecting them alone makes no claim about
how a renderer responds.

```sh
pnpm exec node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { fixtures, drive } from './tree/l0/root-schedule/drive.mjs'

const matches = fixtures.filter(f => f.id === 'two-roots-one-microtask')
assert.equal(matches.length, 1)
const [fixture] = matches
const calls = []
await drive((request, reply) => calls.push([request, reply]), fixture)
const input = JSON.stringify([fixture, calls])
assert.equal(createHash('sha256').update(input).digest('hex'),
  'c1691503a768bfba59540c9457fb5e18e087fc0b4119088ca8ad37a0e240b840')
console.log(input)
JS
```

The SHA-256 covers the UTF-8 JSON of the whole fixture, including its
expectations, and the ordered exchange pairs. Field order matters here.
Inspect any changed inputs against the pinned sources before adopting
new hashes.

## Use the checker from a local archive

From a local react-tla clone at a commit containing this section, record
the full revision and install its archive in a fresh consumer directory.
Use Node 22 or newer and pnpm's default isolated linker. The checker
resolves both engines from react-tla's own dependencies.

```sh
revision=$(git rev-parse --verify HEAD)
printf '%s\n' "$revision"
consumer=$(mktemp -d)
git archive --format=tar.gz --prefix=package/ --output="$consumer/react-tla.tgz" "$revision"
cd "$consumer"
cat > package.json <<'JSON'
{
  "private": true,
  "packageManager": "pnpm@12.14.0",
  "dependencies": { "react-tla": "file:./react-tla.tgz" }
}
JSON
pnpm install
```

Keep the archive and consumer lockfile with that commit ID. Repeat the
install with `pnpm install --frozen-lockfile`. Add `--offline` when the
packages and metadata are cached. Try upgrades in a fresh directory.
The imports here are paths in that pinned tree. The package has no root
entry point; it exposes the `react-tla` command-line binary. Use the [source workspace](../README.md#pin-the-proofs)
for the full suite and models that depend on symlinks, which can be
missing from the installed archive.

From the consumer directory, run the [selector profile](0329-library-selector-store.explainer.md#verification-and-completion)
with one worker. Start with `TLA_CHECKER` and `REACT_TLA_ENGINE` unset.

```sh
pnpm exec node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkModule } from 'react-tla/scripts/checker.mjs'
import { moduleIndex, moduleLibraries } from 'react-tla/scripts/specs.mjs'

const tree = fileURLToPath(new URL('tree/', import.meta.resolve('react-tla/package.json')))
const dir = join(tree, 'l5/library-contracts')
const model = join(dir, 'SelectorStore.tla')
const libraries = moduleLibraries(tree, moduleIndex(tree), model)
const cfg = join(dir, 'SelectorStore.alt.cfg')
const { status, output } = checkModule(model, cfg, process.cwd(), 1, libraries)
assert.equal(status, 0, output)
assert.match(output, /No error has been found/)
assert.match(output, /24 distinct states found, 0 states left on queue\./)
console.log(output)
JS
```

The default is native everystate 0.4.7. To repeat with tla-ts 0.0.10,
set `REACT_TLA_ENGINE=legacy` before starting Node. This is also the
alternative when there is no native binary for the platform.

`checkerCommand` in [the driver](../scripts/checker.mjs) shows the executable
and arguments for a model, config, worker count and library list.
`TLA_CHECKER` overrides the executable at call time. Quote paths with
spaces inside the value. The driver splits arguments without a shell
and supplies `-DTLA-Library` when there are libraries. For Java, include
`tlc2.TLC` or `-jar` so the driver can insert the property before it.

`checkModule` returns the exit status and stdout followed by stderr.
`checkModuleAsync` takes the same arguments and returns a promise with
both streams in arrival order. Check the status and the named diagnostic
for a counterexample. An undefined invariant is a configuration error.
Handle launch errors and signal termination as execution errors, even
if the captured output contains a violation.

## Isolate a caller's mutant

Run this block in the [consumer directory](#use-the-checker-from-a-local-archive)
with a revision containing this section. Use the default checker or
`REACT_TLA_ENGINE=legacy`. Leave `TLA_CHECKER` unset.

The caller chooses a read or a notification over two ordinary snapshot
tokens. As in [LLP 0329](0329-library-selector-store.explainer.md#check-a-caller-outside-the-workspace),
the tokens preserve equality and exclude `"throws"`. The guards project
each observation onto just the public relation for its shape. Suppressing
a refresh on a change must break `NotifyOK`. A read can still return
the correct token, so `ReadOK` must pass on that same faulty caller.

Use a separate copy for each run. Keep the entire reviewed property list
beside the config so dropping a check cannot silently shrink the test.
Only replace text inside the caller's step. The imported contract and
the projections stay fixed.

```sh
pnpm exec node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { withScratch } from 'react-tla/kit/host-replay.mjs'
import { checkModule } from 'react-tla/scripts/checker.mjs'
import { stageProfile, mutantVerdict } from 'react-tla/scripts/check-report.mjs'
import { readConfig } from 'react-tla/scripts/specs.mjs'

const name = 'ExternalStoreContract.tla'
const pinned = new URL('tree/l0/external-store/' + name, import.meta.resolve('react-tla/package.json'))
const contract = readFileSync(pinned)
assert.equal(createHash('sha256').update(contract).digest('hex'),
  '7a419fc245eb0efbbbe6beb104a7d7217d216efb2561d0ae9da8084a0cf4e007')

const step = String.raw`Next ==
  \/ \E a,b \in {"off","on"} :
       observation' = [kind |-> "notify", before |-> a, current |-> b,
                       requested |-> a # b]
  \/ \E a \in {"off","on"} :
       observation' = [kind |-> "read", current |-> a, returned |-> a]`
const model = next => String.raw`---- MODULE Replay ----
EXTENDS Naturals
VARIABLE observation
Public == INSTANCE ExternalStoreContract
  WITH Snapshots <- {"off","on"}, Subscriptions <- {}, observation <- observation
Init == observation = [kind |-> "idle"]
${next}
Spec == Init /\ [][Next]_observation
NotifyOK == IF observation.kind = "notify" THEN Public!Request(observation.before, observation.current, observation.requested) ELSE TRUE
ReadOK == IF observation.kind = "read" THEN Public!Reads(observation.current, observation.returned) ELSE TRUE
====
`
const config = 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANTS NotifyOK ReadOK\n'
const { properties, rest } = readConfig(config)
assert.deepEqual([...properties], [['NotifyOK', 'INVARIANT'], ['ReadOK', 'INVARIANT']])

function run(source, cfg) {
  return withScratch('react-tla-', dir => {
    const home = join(dir, 'model')
    const file = stageProfile(home, 'Replay', source, cfg, { [name]: contract })
    const profile = join(home, 'Replay.cfg')
    try {
      return checkModule(file, profile, home)
    } finally {
      assert.deepEqual(readFileSync(pinned), contract)
      assert.deepEqual(readFileSync(join(home, name)), contract)
      assert.equal(readFileSync(file, 'utf8'), source)
      assert.equal(readFileSync(profile, 'utf8'), cfg)
    }
  })
}

const property = 'NotifyOK'
const find = 'requested |-> a # b'
const replace = 'requested |-> FALSE'
assert.ok(properties.has(property) && properties.size > 1, 'need a target and complement')
assert.ok(find && step.split(find).length === 2 && find !== replace, 'need one changed step')
const mutant = model(step.replace(find, () => replace))
const select = keep => [...rest, ...[...properties].filter(([p]) => keep(p))
  .map(([p, section]) => section + ' ' + p), ''].join('\n')
const target = select(p => p === property)
const complement = select(p => p !== property)
assert.deepEqual([...readConfig(target).properties.keys()], [property])
assert.deepEqual([...readConfig(complement).properties.keys()], [...properties.keys()].filter(p => p !== property))
const runs = [
  run(model(step), config),
  run(mutant, target),
  run(mutant, complement),
]
const verdict = mutantVerdict(runs, property, properties.get(property))
for (const { status, output } of runs) console.log(status, output)
assert.ok(verdict.pass, verdict.expected)
JS
```

Expect exits 0, 12 and 0 in that order. The pristine caller passes both
invariants. The target alone gives a named `NotifyOK` violation with a
trace. The complement checks `ReadOK` alone. Both passing searches exhaust
seven distinct states. These runs show that the check distinguishes this
fault at this bound. A real library still needs its own projection.

For a different caller, review its pinned imports, configuration and
complete property list together. Keep at least one independent check.
Pass `mutantVerdict` the three results in the order above. It checks
the verdicts. The caller selects the properties and preserves the inputs.
Both passing runs must finish with reachable states and an empty queue.
The middle run must finish with a trace and only the named violation
(12 for an invariant, 13 for an action or temporal property).
An execution error, unnamed violation or failing complement gives no
isolation credit. The workspace suite still grades its existing mutants
one result at a time.

## Follow an adapter session

Use the installed source tree. In a module at its root, this exercises the
release empty root without building React. Inspect both returned fields.

```js
import { run } from './kit/run.mjs'
const { version, trace } = await run({
  source: 'release', mode: 'production', hostMode: 'mutation',
})
console.log(version, trace)
```

[LLP 0004 B1–B2](0004-conformance-and-verification.explainer.md#b1-the-kit-controls-adapter-steps)
defines the two channels. By default the [kit](../kit/run.mjs) starts the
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

The kit chooses the order. For generated queues [stepsFor and positionsFor](../kit/explore.mjs)
supply update labels, priorities, adjustments, yields and transition groups.
A null position skips seeking. Positions 0–9 select the transition counter
before the case, with observations suppressed during the seek. Interactive
queue operations are `update`, `adjust`, `clear-adjustment`, `yield` and `drain`.
Generated steps can also use `commit`. For `lanes` and `root-schedule` the
[fixture driver](../harness/drive.mjs) sends an initial drain, or the adapter
performs it inside each batch case. Other leaf payloads follow their own drivers.

The [observer](../harness/observation.mjs) sends 2g events separately.
Capture starts with the child. The adapter flushes the event logger before
`stepped`, `explored` and `idle`. Keep capture open through child close.
The kit takes the event name from `_e`, strips transport metadata and checks
a single gapless `seq` starting at zero across the session. Release admits
only `host:*`. Main also observes `react:*`. For the example, read commit
start, prepare, reset and commit end with zero children, in order.

Queue batches mark each zero-based index with `host:queue-case`. Match
requests and drains to the chosen steps. Leaf batches bracket each index
with `host:leaf-case` and `host:leaf-case-status`. A driver failure gives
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

Run this block with `sh` from an [installed source revision](../README.md#pin-the-proofs)
containing this example. Use the default checker. No pinned React build
is needed. The program in the temporary directory owns its protocol loop
and 2g encoding. It shares the release loader, host and queue driver to
hold the subject fixed while changing the producer. Use only trusted local
code. The adapter executes with your permissions.

The [kit](../kit/run.mjs) accepts a local file URL as the second argument
to `run` for a release empty root, queue fixture, generated queue batch
(`cases`), release leaf fixture (`leaf`), or release leaf batch (`leafCases`).
Pass `expectedVersion` alongside the local URL when checking a custom React
version string on the `ready` handshake (omitting it checks against the
harness release version). The [fixture grader](../kit/report.mjs) accepts the
URL (and optional `expectedVersion`) after the strictness argument, and
`replay` and `explore` in [explore.mjs](../kit/explore.mjs) accept it for
generated queue batches. For multi-area runs from the existing suite command,
`pnpm check conformance --adapter <path>` defaults to `--source release`,
accepts repeatable `--leaf <name>` selectors (or runs all 23 adapter-driven
release areas when `--leaf` is omitted, excluding non-Protocol-1 `gestureHost`
`root-schedule` fixtures), and accepts `--adapter-version <ver>` and
`--report <path>` to save the JSON report. `pnpm check gate`, `--write-reports`,
`--scheduled`, `--per-change` and `--source main|both` reject `--adapter`.
Omitting the URL keeps the built-in adapter. The kit still chooses each step,
validates both channels and checks the build identity. This keeps
[protocol 1](#follow-an-adapter-session) unchanged.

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
import { run } from './kit/run.mjs'
import { gradeFixture } from './kit/report.mjs'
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
model agreement. Rebase still needs the [queue check](0010-update-queue.explainer.md)
and the expected publications.

Try removing the rebase claim. The caller fails before starting either
session. Adding `update-queue/interrupt/release/production/mutation` to
the claims without extending the adapter fails at mount. To exercise it,
also allow `interrupt` beside `rebase` at the fixture assertion. The same
queue driver can perform the extra yield.

This is a caller-owned partial run. It gives no credit for an unclaimed
check and cannot supply a `SKIP` or an allowance to the repository gate.
The [release gesture prerequisite](0004-conformance-and-verification.explainer.md#b3-the-gate-enforces-the-strict-report)
and full strict coverage still apply there.

## Recheck library observations offline

A [selector write](0329-library-selector-store.explainer.md#b4-apply-every-captured-input-and-frame-in-order) can be
the last event in a legal prefix. A [navigation](0330-library-cache-router.explainer.md#b6-replay-the-captured-navigation-and-cache-schedule)
can be too. Neither tells you that the recorder finished. Here the caller
checks the observations against the existing trace models, then checks
that the requested workload ran to its last drain.

Start in a clean checkout of your chosen [proof revision](../README.md#pin-the-proofs)
with [React built](0001-project-setup.guide.md#build-react). This example
records the selector batches and both router settlement orders. Keep the
receipt in trusted storage separate from the recording. The receipt binds
your proof revision, React pin and build bytes to the exact ordered file.
It assumes a trusted capture process and an unchanged build during capture.
An untrusted party supplying both files could replace them together.

```sh
revision=$(git rev-parse HEAD)
recording=$(mktemp)
receipt=$(mktemp)
pnpm exec node --input-type=module - "$revision" "$recording" "$receipt" <<'JS'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { hash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { replayJsonSync } from './kit/host-replay.mjs'

const [revision, recording, receipt] = process.argv.slice(2)
const mode = 'production', host = 'mutation'
const pin = readFileSync('react.sha', 'utf8')
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), revision)
assert.equal(execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }), '')
assert.ok(!process.env.RTLA_MUTATED_BUNDLE, 'unexpected reconciler override')
function build() {
  assert.equal(readFileSync('.react/built.sha', 'utf8'), pin, 'stale stamp')
  assert.equal(execFileSync('git', ['-C', '.react/source', 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin.trim())
  const files = ['react/index', 'scheduler/unstable_mock', 'react-reconciler/constants',
    'react/cjs/react.' + mode, 'scheduler/cjs/scheduler-unstable_mock.' + mode,
    'react-reconciler/cjs/react-reconciler-constants.' + mode,
    'react-reconciler/cjs/react-reconciler.' + mode]
  return files.map(file => hash('sha256', readFileSync('.react/source/build/node_modules/' + file + '.js')))
}

const identity = [revision, pin.trim(), build()]
const runs = []
for (const [pattern, order] of [
  ['selectors', 'batched'], ['router', 'obsolete-first'], ['router', 'latest-first']
]) {
  const args = [mode, host, pattern, order]
  const rows = replayJsonSync('tree/l5/library-contracts/replay.mjs', args)
  runs.push([args, rows.map((row, i) => [i, row])])
}
assert.deepEqual(build(), identity[2], 'build changed during capture')
const bytes = JSON.stringify([identity, runs])
writeFileSync(recording, bytes)
writeFileSync(receipt, JSON.stringify([identity, hash('sha256', bytes)]))
JS
```

Grade from an installed source archive of the same exact `revision`.
Pass the two paths above in the same shell or restore them from your
own storage. Set `revision` from your project pin, independently of the
recording. Use the default native checker. This step needs no Git, React
artifacts or running adapter.

```sh
pnpm exec node --input-type=module - "$revision" "$recording" "$receipt" <<'JS'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { completedModelCheck, tlaTraceValue, withScratch } from './kit/host-replay.mjs'
import { checkModule } from './scripts/checker.mjs'
import { moduleIndex, moduleLibraries } from './scripts/specs.mjs'
import { library, tree } from './tree/l5/library-contracts/public-contracts.mjs'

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
assert.equal(identity[1], readFileSync('react.sha', 'utf8').trim(), 'React pin')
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
and choices only, with the [trace limit](../docs/support/rulings.md#r-129).

## Grade saved conformance reports

From a prepared checkout, capture the exit status with the report.
Keep the path and status together when moving the result to another
project. A signal or missing status cannot pass.

```sh
report=$(mktemp)
code=0
pnpm check conformance --strict --mode both --host both > "$report" || code=$?
```

Use the installed proof revision you chose independently for grading.

The third argument to [evaluateGate](../kit/allowed.mjs) is an ordered
inventory you trust. Here it comes from the four committed reports.
A caller can instead supply the planned `build`, `grading` and ordered
`checks` without any verdicts. Keep each check's `id`, `source`, `mode`,
`hostMode`, `sourceTag`, `level` and, where present, `version`, `seed`,
`bound`, `words` and `runs`. Never take the plan from the output being
graded. The two-argument call alone checks allowances.

```sh
pnpm exec node --input-type=module - "$report" "$code" <<'JS'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { evaluateGate } from './kit/allowed.mjs'

const [file, exit] = process.argv.slice(2)
const pin = readFileSync('react.sha', 'utf8').trim()
const expected = ['grey-box-' + pin.slice(0, 12), 'black-box-19.3.1'].flatMap(prefix =>
  ['development', 'production'].map(mode =>
    JSON.parse(readFileSync('conformance/reports/' + prefix + '-' + mode + '.json'))))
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

The [allowances and skip prerequisites](0004-conformance-and-verification.explainer.md#b3-the-gate-enforces-the-strict-report)
still apply. Inspect the retained `FAIL` rows. This checks reported
verdicts and coverage. It does not rerun the observations, check API
coverage or measure drift. Use `pnpm check gate` for those checks.

For a partial job, supply only its independently selected variants and
ordered checks and set `complete: false`. An omitted check then gives no
credit and does not consume an allowance. Keep standard grading separate
from strict grading. Use the historical main pair only with its own
full SHA and selected variants, separately from the current four.

Report regeneration stages all four files before replacing any. A
replacement error rolls back files already installed. Each rename is
atomic. Readers should wait for successful completion before reading
the set. After a hard stop, inspect the staging directory and backups
before retrying. Run the gate again without writes to check drift.

## Compare two queue adapters

Use one clean [proof revision](../README.md#pin-the-proofs) containing
this example and its frozen install for both subjects. Keep `revision` from
the archive step, or set `revision=$(git rev-parse HEAD)` in that checkout.
Run the control first.
Then change `candidate` to the path of a trusted local adapter using the
[same protocol](#try-a-local-adapter). Save its bytes and the baseline's
alongside the JSON and exit status. Keep both programs and their imports
fixed during the trial. The hashes identify entry files. They cannot
authenticate what another program loaded or observed.

Both adapters must use this workspace's release packages, production
black-box observations and both host modes. They must support all three
[queue fixtures](../tree/l0/update-queue/fixtures.json) selected below.
Each session starts fresh. Reversing independent jobs is legal. Within
a session the kit sends the same initial drain and ordered choices and
grades each trace against the [queue model](0010-update-queue.explainer.md)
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
import { evaluateGate } from './kit/allowed.mjs'
import { adjustmentCheck, gradeFixture } from './kit/report.mjs'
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
[known failure](../docs/support/rulings.md#r-002). Inspect both gates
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

## Check a bounded rewrite

Can one bit replace a stored snapshot in a listener's change test?
Try this in the [consumer directory](#use-the-checker-from-a-local-archive)
with the default native checker. Leave `REACT_TLA_ENGINE` and
`TLA_CHECKER` unset. Model the decision at
[LLP 0019 B3](0019-external-store.explainer.md#b3)
and the [read at B1](0019-external-store.explainer.md#b1). Use only
`Request` and `Reads` from the [public boundary](../tree/l5/library-contracts/public-contracts.mjs).

Start with either saved snapshot. The caller supplies two successive
notifications, each with either current snapshot. At each notification
it reads the same stable getter, observes the returned token and the
decision to request work, then saves the current token before the next
notification. Saving is a caller premise. A request does not promise
immediate publication. The two tokens represent distinct Object.is classes.
Exclude throws, silent writes and subscription changes. The
[silent-store disagreement](../docs/support/rulings.md#r-001) stays
outside this claim.

Apply [LLP 0005 B2](0005-composition-contracts.explainer.md#b2-discharge-assumptions-before-checking-a-composition).
Match the initial token, then the ordered triples of input, return and
request, and finally completion. Hide the representation and stuttering.
`rewrite` selects one implementation for a whole run. The other saved
field tracks the same inputs for comparison. `Token` is a bijection, and
`Related` checks the correspondence initially and after every step.

Before either notification, `Forward` checks that the cache offers
every direct triple. `Backward` rules out extra triples. These are the
actual choices of `Step`, including the input. Matching a choice appends
the same triple and restores related states, so induction gives both
inclusions for every prefix. Each version can then finish after exactly
two notifications. Weak fairness of the caller's `Next` rules out
permanent stuttering while a step stays enabled. Each step advances the
history or finishes. `FixtureDrains` checks eventual completion separately.
Deadlock checking is off because completion is terminal.

```sh
pnpm exec node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { withScratch } from 'react-tla/kit/host-replay.mjs'
import { checkModule } from 'react-tla/scripts/checker.mjs'
import { modelVerdict, stateCounts } from 'react-tla/scripts/check-report.mjs'

const name = 'ExternalStoreContract.tla'
const pinned = new URL('tree/l0/external-store/' + name, import.meta.resolve('react-tla/package.json'))
const contract = readFileSync(pinned)
assert.equal(hash('sha256', contract),
  '7a419fc245eb0efbbbe6beb104a7d7217d216efb2561d0ae9da8084a0cf4e007')

const model = String.raw`
---- MODULE Consumer ----
EXTENDS Naturals, Sequences
CONSTANT Fault
VARIABLES rewrite, saved, bit, history, done
vars == <<rewrite, saved, bit, history, done>>
Tokens == {"off", "on"}
Store == INSTANCE ExternalStoreContract
  WITH Snapshots <- Tokens, Subscriptions <- {}, observation <- history

Token(b) == IF b THEN "on" ELSE "off"
Event(t, q) == [current |-> t, requested |-> q,
                returned |-> IF Fault = "read" THEN "off" ELSE t]
Direct == {Event(t, Fault # "wrong" /\ t # saved) : t \in Tokens}
Inputs == IF Fault = "omit" /\ Len(history) = 1 THEN {FALSE} ELSE BOOLEAN
Cached ==
  {Event(Token(b), Fault # "wrong" /\ (IF bit THEN ~b ELSE b)) : b \in Inputs}
  \cup (IF Fault = "extra" /\ Len(history) = 1 THEN {Event(Token(bit), TRUE)} ELSE {})

Init == /\ rewrite \in BOOLEAN
        /\ saved \in Tokens /\ bit = (saved = "on")
        /\ history = <<>> /\ done = FALSE
Step ==
  /\ Len(history) < 2
  /\ \E e \in (IF rewrite THEN Cached ELSE Direct) :
       /\ history' = Append(history, e)
       /\ saved' = e.current
       /\ bit' = IF rewrite /\ Fault = "cache" /\ Len(history) = 1
                 THEN bit ELSE (e.current = "on")
  /\ UNCHANGED <<rewrite, done>>
Finish ==
  /\ Len(history) = 2 /\ ~done
  /\ ~(rewrite /\ Fault = "stall")
  /\ done' = TRUE /\ UNCHANGED <<rewrite, saved, bit, history>>
Next == Step \/ Finish
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

Related == Token(bit) = saved
Forward == Len(history) < 2 => Direct \subseteq Cached
Backward == Len(history) < 2 => Cached \subseteq Direct
Valid ==
  IF Len(history') = Len(history) + 1
  THEN LET e == history'[Len(history')]
       IN Store!Request(saved, e.current, e.requested) /\ Store!Reads(e.current, e.returned)
  ELSE UNCHANGED <<saved, bit, history>>
Refines == [][Valid]_vars
FixtureDrains == <>done
====
`
const checks = {
  Related: 'Invariant', Forward: 'Invariant', Backward: 'Invariant',
  Refines: 'Action property', FixtureDrains: 'Temporal property',
}

function run(fault, selected, failure) {
  const config = ['SPECIFICATION Spec', 'CHECK_DEADLOCK FALSE', 'CONSTANT Fault = "' + fault + '"',
    ...selected.map(p => (checks[p] === 'Invariant' ? 'INVARIANT ' : 'PROPERTY ') + p)]
  const result = withScratch('react-tla-', dir => {
    writeFileSync(join(dir, name), contract)
    writeFileSync(join(dir, 'Consumer.tla'), model)
    writeFileSync(join(dir, 'Consumer.cfg'), config.join('\n') + '\n')
    return checkModule('Consumer.tla', 'Consumer.cfg', dir, 1)
  })
  const { status, output } = result
  console.log(fault, selected.join(','), status, output)
  const errors = output.match(/^Error:.*$/gm) ?? []
  assert.match(output, /^Finished in /m)
  if (!failure) {
    assert.ok(modelVerdict(result).pass, output)
    assert.deepEqual(errors, [])
    assert.ok(stateCounts(output).distinct > 0)
    assert.match(output, /^[\d,]+ states generated, [\d,]+ distinct states found, 0 states left on queue\.$/m)
    if (fault === 'none') assert.equal(stateCounts(output).distinct, 44)
    return
  }
  const kind = checks[failure]
  const temporal = kind === 'Temporal property'
  assert.equal(status, kind === 'Invariant' ? 12 : 13, output)
  assert.deepEqual(errors, [
    'Error: ' + kind + ' ' + failure + (temporal ? ' was' : ' is') + ' violated.',
    temporal ? 'Error: The following behavior constitutes a counter-example:'
             : 'Error: The behavior up to this point is:',
  ])
  assert.match(output, /^State 2:/m)
}

const all = Object.keys(checks)
run('none', all)
for (const [fault, failures] of Object.entries({
  omit: ['Forward'], extra: ['Backward', 'Refines'], cache: ['Related'],
  wrong: ['Refines'], read: ['Refines'], stall: ['FixtureDrains'],
})) {
  for (const property of failures) run(fault, [property], property)
  run(fault, all.filter(p => !failures.includes(p)))
}
JS
```

Expect 44 distinct states with an empty queue on `none`. Both initial
tokens, both implementations and all four two-input words per initial
token are reachable. Equal and changed inputs exercise both request
decisions. The driver checks each expected violation alone, then requires
the remaining properties to pass together on that same fault.

| Fault | Expected evidence |
| --- | --- |
| `omit` | On the second choice the cache loses `"on"`. `Forward` fails with exit 12. `Backward` and the contract still pass. |
| `extra` | A spurious request on equality breaks `Backward` (12) and independently breaks `Refines` (13). `Forward` still passes. |
| `cache` | Keeping the old bit on the final change breaks `Related` (12) even with no further read. |
| `wrong`, `read` | Both implementations suppress requests or both always return `"off"`. Both inclusions hold. The action property `Refines` fails (13) against the independent contract. |
| `stall` | The rewrite disables completion. Fairness cannot enable it. Both inclusions and the action check pass, but the temporal property `FixtureDrains` fails (13). |

`Refines` checks the projected step against the saved **pre-step**
snapshot. It makes no claim about React's internal transitions. Applying
this result to code requires justifying the projection and service
premise for that code. See also the [schedule reduction controls](0105-schedule-reduction.explainer.md#verification-and-completion).
[Q62](0090-flight.explainer.md#b1-wire-composition-covers-the-successful-strong-reference-slice)
and the [general L1–L6 correspondence](0162-flight-final-tree-lift.explainer.md)
remain open.

## Verify the installed archive

Use the [local dependency](#use-the-checker-from-a-local-archive) for the
selector check, isolated caller mutant and bounded rewrite in this guide.
These examples use the following package paths at the pinned revision.
Recheck them on each upgrade, including both engines where available.

| Path under `react-tla/` | Use from the consumer |
| --- | --- |
| [package.json](../package.json) | Resolve the root for model and config paths. Keep the full Git ID separately. |
| [scripts/checker.mjs](../scripts/checker.mjs) | `checkModule`, `checkModuleAsync`, `checkerCommand` (also `react-tla/checker`) |
| [scripts/specs.mjs](../scripts/specs.mjs) | `moduleIndex`, `moduleLibraries`, `readConfig` (also `react-tla/specs`) |
| [scripts/check-report.mjs](../scripts/check-report.mjs) | `stageProfile`, `mutantVerdict`, `modelVerdict`, `stateCounts` (also `react-tla/mutants`) |
| [kit/host-replay.mjs](../kit/host-replay.mjs) | `withScratch` (also `react-tla/host-replay`) |
| [kit/allowed.mjs](../kit/allowed.mjs) | `evaluateAllowList`, `evaluateGate` (also `react-tla/gate`) |
| [kit/run.mjs](../kit/run.mjs) | `run`, `releaseAdapterLeaves` (also `react-tla/run`) |
| [kit/report.mjs](../kit/report.mjs) | `gradeFixture`, `adjustmentCheck`, `report`, `runReport`, `adapterAreas`, `allAreas` (also `react-tla/report`) |

The private ESM package has no root import; it exposes the `react-tla`
binary (`bin/react-tla.mjs`) and the language-neutral NDJSON adapter
protocol schema (`react-tla/adapter-protocol.schema.json`). Its `exports` map
exposes the subpaths above along with `react-tla/contracts/*.tla` and
`react-tla/tree/*`, and its `files` allow-list scopes packed archives
to the consumer surface without committed reports or `docs/` (once a
package version is assigned; `git archive` includes the full revision).
`evaluateAllowList` works from a `files`-filtered archive with a
caller-supplied allow-list and citation set; `evaluateGate` still reads
`docs/decisions.md` and `docs/support/rulings.md` until rulings relocate
out of `docs/`, so run `evaluateGate` from the source tree or a
`git archive` install. Other helpers, engine installation paths and
generated files remain internal. The
[contract boundary](../tree/l5/library-contracts/public-contracts.mjs)
limits which TLA operators a library can assume.

After installation, return to the local clone root with the same
`revision` and absolute `consumer` directory. Use the same Git and
archive settings for the byte comparison. Keep the extracted copy
separate from the installation so omitted links are visible.

```sh
(
  set -eu
  test "$(git rev-parse --verify "$revision^{commit}")" = "$revision"
  check=$(mktemp -d)
  trap 'rm -rf "$check"' EXIT
  git archive --format=tar.gz --prefix=package/ --output="$check/react-tla.tgz" "$revision"
  cmp "$check/react-tla.tgz" "$consumer/react-tla.tgz"
  tar -xf "$check/react-tla.tgz" -C "$check"
  cd "$consumer"
  pnpm exec node --input-type=module - "$check/package" <<'JS'
import assert from 'node:assert/strict'
import { lstatSync, readdirSync, readFileSync, readlinkSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const source = realpathSync(process.argv[2])
const installed = dirname(fileURLToPath(import.meta.resolve('react-tla/package.json')))
assert.equal(installed, realpathSync('node_modules/react-tla'))
assert.ok(installed.startsWith(realpathSync('node_modules') + sep), 'Expected a local installation')
let files = 0, aliases = 0, omitted = 0
function compare(dir) {
  const entries = new Set(readdirSync(join(installed, dir)))
  if (!dir) entries.delete('node_modules')
  for (const name of readdirSync(join(source, dir))) {
    const path = join(dir, name)
    const from = join(source, path)
    const to = join(installed, path)
    const original = lstatSync(from)
    const present = entries.delete(name)
    if (original.isSymbolicLink()) {
      const target = readlinkSync(from)
      assert.ok(path.endsWith('.tla') && !isAbsolute(target), path)
      const resolved = realpathSync(from)
      assert.ok(resolved.startsWith(join(source, 'tree') + sep) && lstatSync(resolved).isFile(), path)
      aliases++
      if (!present) { omitted++; continue }
      assert.equal(readlinkSync(to), target, path)
      assert.equal(realpathSync(to), join(installed, resolved.slice(source.length)), path)
    } else {
      assert.ok(present, 'Missing ' + path)
      if (original.isDirectory()) {
        assert.ok(lstatSync(to).isDirectory(), path)
        compare(path)
      } else {
        assert.ok(original.isFile() && lstatSync(to).isFile(), path)
        assert.ok(readFileSync(from).equals(readFileSync(to)), path)
        files++
      }
    }
  }
  assert.deepEqual([...entries], [], 'Unexpected files in ' + (dir || '.'))
}
compare('')
console.log({ files, aliases, omitted })
JS
)
```

At this revision expect 2,041 regular files including the manifests,
lockfile, checker inputs and recorded evidence, and 3 relative TLA
aliases (those still read directly by `scripts/pairing.test.mjs` and
`scripts/flight/wire.mjs` without `-DTLA-Library`). pnpm 12.14.0 omits
relative symlinks in the isolated install. The check compares file
contents and link targets, excluding the package manager's
`node_modules` directory. Run the selector example to check actual
tool execution. A file match alone cannot establish platform support.

Use the [installed source tree](../README.md#pin-the-proofs) for examples
with relative JavaScript imports, including offline grading, and for
CLI and adapter sessions. It retains the links and installs the kit and
harness dependencies. For historical evidence use the recorded checkout,
React pin and invocation even if a similar launcher exists today.
[LLP 0094](0094-flight-ordered-terminal.explainer.md#verification-and-completion)
separates a current model check, an archived pin replay and a release run.
