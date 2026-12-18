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
[docs](../conformance/docs-index.md), [test](../conformance/test-index.md),
and [source](../conformance/source-index.md) indexes. Keep external links in
those indexes.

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
  ['../public/contracts/ExternalStoreContract.tla',
   '930141a5989e12c182a78b7ef91c92428ff27044dbb292c263656cecaf2048ad'],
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

Save scripts that import `react-tla` inside the consumer project. Node
resolves the package from the script's directory, so a script stored
elsewhere can fail with `ERR_MODULE_NOT_FOUND` even when launched from
the project. You can also pass the script on standard input to
`pnpm exec node --input-type=module` from the consumer directory as below.

For trace replay, `reactTlaRevision()` from `react-tla/host-replay` reads
`HEAD` in a clean Git checkout. Outside a checkout it checks `gitHead` in
`package.json`, then [react-tla.sha](../react-tla.sha). `git archive`
fills that file through `export-subst`. A staged `pnpm pack` writes the
same 40-character commit with
[`scripts/pack-stamp.mjs`](../scripts/pack-stamp.mjs) before packing
([Q106](0003-sources-and-rulings.explainer.md#q106)). The repository
manifest still has no `version`. Omit `reactTlaRevision` when the stamp
is that commit. Pass it only when the install does not identify one
([rule 6](#check-your-own-library-model)).

Under [Q90](0003-sources-and-rulings.explainer.md#q90), the package exposes a
root entry point (`react-tla`), focused subpath exports with TypeScript
declarations, `react-tla/contracts/*.tla`, `react-tla/environments/*.tla`,
`react-tla/SKILL.md`, and the `react-tla` command-line binary. Use a
[source workspace](../README.md#pin-the-proofs) for suites that require a
built React checkout (`--source main`, `--strict`, `libraries`, `gate`,
`self-test`, `leaf-mutants`, `api-coverage`).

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
const pinned = new URL('public/contracts/' + name, import.meta.resolve('react-tla/package.json'))
const contract = readFileSync(pinned)
assert.equal(createHash('sha256').update(contract).digest('hex'),
  '930141a5989e12c182a78b7ef91c92428ff27044dbb292c263656cecaf2048ad')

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
import { run } from './kit/replay/run.mjs'
const { version, trace } = await run({
  source: 'release', mode: 'production', hostMode: 'mutation',
})
console.log(version, trace)
```

[LLP 0004 B1–B2](0004-conformance-and-verification.explainer.md#b1-the-kit-controls-adapter-steps)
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
Generated steps can also use `commit`. For `lanes` and `root-schedule` the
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

The [kit](../kit/replay/run.mjs) accepts a local file URL as the second argument
to `run` for a release empty root, queue fixture, generated queue batch
(`cases`), release leaf fixture (`leaf`), or release leaf batch (`leafCases`).
Pass `expectedVersion` alongside the local URL when checking a custom React
version string on the `ready` handshake (omitting it checks against the
harness release version). The [fixture grader](../kit/reporting/report.mjs) accepts the
URL (and optional `expectedVersion`) after the strictness argument, and
`replay` and `explore` in [explore.mjs](../kit/replay/explore.mjs) accept it for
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
import { run } from './kit/replay/run.mjs'
import { gradeFixture } from './kit/reporting/report.mjs'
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
write observations on stdout before replying `{"op":"stepped"}`. Use one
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

From an [archive consumer](#use-the-checker-from-a-local-archive), run
both projections from [LLP 0005 B6](0005-composition-contracts.explainer.md#b6-name-the-observation-projection-of-a-rewrite-claim).
Neither needs a React build. The declared runtime version must match the
handshake. Run each command even though each exits 1.

```sh
adapter=$(pnpm exec node --input-type=module -e "import { sequentialQueueAdapterPath } from 'react-tla'; console.log(sequentialQueueAdapterPath)")
pnpm exec react-tla conformance --adapter "$adapter" --adapter-version sequential-1 --leaf update-queue --strict --mode production --host mutation --report every.json
pnpm exec react-tla conformance --adapter "$adapter" --adapter-version sequential-1 --leaf update-queue --strict --mode production --host mutation --projection drained --report drained.json
```

- **Every frame** gives 24 checks, 11 PASS and 13 FAIL. The sequential
  `rebase` jumps from `""` to `"1234"`, skipping `"13"`.
- **Drained** gives 23 checks, 22 PASS and 1 FAIL. The separate retention
  check drops out. `discard-render-adjustment` still fails because the
  yield already published `"12"` and clearing the adjustment cannot restore
  `"1"`. This projection still requires model acceptance of the trace.

The sequential queue cannot leave a render attempt uncommitted, so
neither [tested translation of `yield`](../kit/adapter-protocol.test.mjs)
passes all 23 drained checks. A `yield` that runs no work fails the four
fixtures that inherit an adjustment from an uncommitted attempt
([R-003](0010-update-queue.explainer.md#r-003)) — `eager-after-yield`,
`eager-after-discard`, `eager-with-base-identity` and
`separate-deferred-classes`. Running pending work on `yield`, as the
sequential example does, fails only `discard-render-adjustment`.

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
import { library, tree } from './public/public-contracts.mjs'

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
and choices only, with the [trace limit](0004-conformance-and-verification.explainer.md#r-129).

### Capture release commits

From an [archive consumer](#use-the-checker-from-a-local-archive), use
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
pnpm exec node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { captureReleaseTrace, checkModule, replayWordTrace } from 'react-tla'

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
[consumer rules](#check-your-own-library-model) for a library claim.

For more steps, retain the reducer dispatcher in a closure and supply a
synchronous `steps(s)` callback. After mount settles, call
`s.dispatch('transition', () => add(2))` (also `'sync'` or `'default'`),
`s.yield()` to let concurrent work run up to a render yield, `s.flush()`
for one round, or `s.drain()` to record a drained row. The helper finishes
with a drain and unmounts off the record. Set `mode: 'development'` to
repeat in development.

## Grade saved conformance reports

Pass the full check ID to `pnpm exec react-tla explain` to see the area,
run command and owning rule's proof. For example, use
`update-queue/eager-after-yield/release/production/mutation`. A fixture
name alone can refer to several areas and gives hints on the unknown-key path.

From a prepared checkout, capture the exit status with the report.
Keep the path and status together when moving the result to another
project. A signal or missing status cannot pass.

```sh
report=$(mktemp)
code=0
pnpm check conformance --strict --mode both --host both > "$report" || code=$?
```

Use the installed proof revision you chose independently for grading.

The third argument to [evaluateGate](../kit/reporting/allowed.mjs) is an ordered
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
import { evaluateGate } from './kit/reporting/allowed.mjs'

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
still apply. Inspect the retained `FAIL` rows alongside
`summary.allowedFailureClasses` and `summary.allowedWitnesses`. This checks reported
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
import { evaluateGate } from './kit/reporting/allowed.mjs'
import { adjustmentCheck, gradeFixture } from './kit/reporting/report.mjs'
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
[known failure](0010-update-queue.explainer.md#r-002). Inspect both gates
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

### Replay an allowed witness

From the [archive consumer](#use-the-checker-from-a-local-archive), list
every witness of [R-158](0010-update-queue.explainer.md#r-158) in
[allowed.json](../conformance/allowed.json). JSON serialization preserves
the complete sequences and counter positions in all four scopes.

```sh
pnpm exec node --input-type=module <<'JS'
import allowed from 'react-tla/allowed.json' with { type: 'json' }
console.log(JSON.stringify(allowed.find(row => row.id === 'R-158').scope, null, 2))
JS
```

Replay one production mutation case on release without a React build.
Choose the complete word **and** its position. For new words,
`positionsFor(sequence)` from `react-tla` enumerates positions.

```sh
pnpm exec node --input-type=module <<'JS'
import { replay } from 'react-tla'
import allowed from 'react-tla/allowed.json' with { type: 'json' }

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

Release 19.3.1 prints `release ["","1","41","41"]`. For the main half,
run `pnpm build react` in the pinned source checkout and repeat the second
block there with `variant.source = 'main'` before the loop. Expect
`main ["","1","41"]`. Keep the repeated final frame for the **every frame**
comparison. A **drained** comparison sees `"41"` on both builds.

### Test a patched npm `react-reconciler` bundle via `--adapter`

`RTLA_MUTATED_BUNDLE` in [harness/adapter/load-react.mjs](../harness/adapter/load-react.mjs)
stays restricted to `--source main` (a built React checkout). To inject a
fault into the installed npm `react-reconciler` release bundle without building
React from source or editing `node_modules`, write a patched copy and a thin
`--adapter` wrapper in a temporary directory and run `pnpm exec react-tla conformance` from the consumer project.
Resolve assets relative to the exported manifest once. The harness is
internal. For the release loader use
`await import(new URL('harness/adapter/load-react.mjs', import.meta.resolve('react-tla/package.json')))`.
A bare package subpath for that file is outside the exports map. Use
`captureReleaseTrace` for the supported consumer capture interface.

This recipe applies the `drop-replay-copy` edit from
[mutants/react/make.mjs](../mutants/react/make.mjs) to npm
`react-reconciler.production.js` and delegates the protocol to
[harness/adapter.mjs](../harness/adapter.mjs):

```sh
(
set -eu
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
pnpm exec node --input-type=module - "$scratch" <<'JS'
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = process.argv[2]
const base = import.meta.resolve('react-tla/package.json')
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
pnpm exec react-tla conformance --adapter "$scratch/adapter.mjs" --leaf update-queue --strict --mode production --host mutation --report "$scratch/report.json" || status=$?
pnpm exec node -e 'for (const row of require(process.argv[1]).reports.flatMap(r => r.checks)) if (row.status === "FAIL") console.log(row.id, row.proof?.key, row.finding)' "$scratch/report.json"
exit "${status:-0}"
)
```

Expect exit 1 with four unexpected failures (`rebase`, `interrupt`,
`silent-transition-commit`, and `eager-with-base-identity`) while the known
[R-002](0010-update-queue.explainer.md#r-002) retention finding stays allowed.

## Check a bounded rewrite

Can one bit replace a stored snapshot in a listener's change test?
Try this in the [consumer directory](#use-the-checker-from-a-local-archive)
with the default native checker. Leave `REACT_TLA_ENGINE` and
`TLA_CHECKER` unset. Model the decision at
[LLP 0019 B3](0019-external-store.explainer.md#b3)
and the [read at B1](0019-external-store.explainer.md#b1). Use only
`Request` and `Reads` from the [public boundary](../public/public-contracts.mjs).

Start with either saved snapshot. The caller supplies two successive
notifications, each with either current snapshot. At each notification
it reads the same stable getter, observes the returned token and the
decision to request work, then saves the current token before the next
notification. Saving is a caller premise. A request does not promise
immediate publication. The two tokens represent distinct Object.is classes.
Exclude throws, silent writes and subscription changes. The
[silent-store disagreement](0019-external-store.explainer.md#r-001) stays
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
const pinned = new URL('public/contracts/' + name, import.meta.resolve('react-tla/package.json'))
const contract = readFileSync(pinned)
assert.equal(hash('sha256', contract),
  '930141a5989e12c182a78b7ef91c92428ff27044dbb292c263656cecaf2048ad')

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

## Check your own library model

Follow these eleven rules when checking a library model against `react-tla`
contracts so finite checks do not produce false or overstated proofs:

1. **Grade through `checkModule` and `consumerVerdict`; never pipe a verdict through the shell.**
   Invoke the checker through `checkModule` in [scripts/checker.mjs](../scripts/checker.mjs)
   (`react-tla/checker`) and grade the results with `consumerVerdict` in
   [scripts/check-report.mjs](../scripts/check-report.mjs) (`react-tla/mutants`).
   Do not read a verdict through a shell pipe (for example `everystate ... | grep ...`
   or `| tail ...`), which masks non-zero exit codes unless `pipefail` is set and
   can mistake error output for a pass. The scratch shell block in
   [LLP 0329](0329-library-selector-store.explainer.md#check-a-caller-outside-the-workspace)
   prints the `checkModule` output and preserves its exit status. Use
   `consumerVerdict` to grade a consumer claim.
2. **Pair every property with a planted fault and every model with a witness.**
   The pristine model must pass all properties. For each property, run a
   planted fault (mutant) separately with a config that names that property
   alone and require a trace that violates it. Even when one mutant breaks
   two properties, supply one fault run per property.
   Supply at least one multi-state reachability witness (exit `12`, trace longer
   than one state) per model so vacuous or one-state models cannot pass. See
   [Isolate a caller's mutant](#isolate-a-callers-mutant). A detected fault
   shows sensitivity to that fault at this bound. It cannot show that the
   property is strong enough. For example, a range check can catch overflow
   while allowing an incorrect in-range value. There is no mechanical guard
   against a weak property.
3. **Keep React's publication choices and class distinctions for every-frame claims.**
   Do not filter or collapse which pending classes or publication orders a React
   contract may choose. Keep abstract priority and deferred class labels as fine
   as React's own lanes so interleavings between distinct classes stay reachable;
   see [LLP 0010 Model](0010-update-queue.explainer.md#model) and
   [R-008](0010-update-queue.explainer.md#r-008).
   Set `projection` to `'every frame'` or `'drained'` per
   [LLP 0005 B6](0005-composition-contracts.explainer.md#b6-name-the-observation-projection-of-a-rewrite-claim).
   Omitting it gives `claim.projection` of `not stated`.

   In `UpdateQueueEnvironment`, use `Env!PublishAny(boundary, adjustments)`
   to offer every non-empty class set. This over-approximates React's
   lane order ([LLP 0010 B7](0010-update-queue.explainer.md#b7)).
   `Env!Publish` without `Env!PublishAny` requires `callerChosenClassSets`.
   The claim covers only the publication choices you model.
   `Env!Drain` publishes all classes. Without either publication operator,
   it requires `drainedProjectionOnly` and `projection: 'drained'`. Such a
   claim says nothing about intermediate frames.

   In `UpdateQueueClassSelection`, use `Env!ReserveAny` to offer every
   admissible root and entanglement choice before `Env!Publish`
   ([LLP 0010 B9](0010-update-queue.explainer.md#b9)).
   `Env!Reserve` without `Env!ReserveAny` requires `callerChosenReservation`.
   The claim covers only the reservations you model.

   The audit scans exact names for each alias in the declaring module
   and its direct and indirect local importers. It scans from the module
   header to `====`, skips comments and strings, and allows whitespace
   around `!`. A prime directly after the name makes `Env!Publish'` a
   different reference. An importer that reuses the alias can satisfy the
   scan. Check reachability and guards yourself. Even an unused reference
   counts, and a hand-written enumeration needs the premise.
4. **Use the contract as the library's environment, not as a promise of React's schedule.**
   Direction of use: the React contract is the environment of your library model.
   A contract relation states what React *can* do, not what React *will* do. Your
   library must stay safe under every behaviour the contract permits; progress
   claims require an explicit environment or fairness premise. See
   [LLP 0005 B2](0005-composition-contracts.explainer.md#b2-discharge-assumptions-before-checking-a-composition)
   and [LLP 0010 B7](0010-update-queue.explainer.md#b7-standard-react-scheduling-environment-for-updatequeuecontract).
5. **Model queue steps and replay writes or state the replacing premises.**
   When composing with `UpdateQueueContract` (directly or through
   `UpdateQueueEnvironment` / `UpdateQueueClassSelection`), model both
   `Calculate` and `AcknowledgeNoops` transitions, or record and justify the
   explicit premise that replaces them (`noRenderAdjustments` for `Calculate`,
   `noFinishedIdentityNoops` for `AcknowledgeNoops`). See
   [LLP 0010 B2](0010-update-queue.explainer.md#b2) for state-dependent
   no-ops and [B6](0010-update-queue.explainer.md#b6-record-calculations-before-submission)
   for calculations.
   For each mount replay instance of `StrictModeContract`, use `Alias!Window` to model
   store writes between subscription cleanup and the second setup on a
   development Strict Mode mount. Without that reference, declare and
   justify `noReplayWindowWrites` (no store writes in that gap).
   An instance used exclusively for the four B6 observations makes no B5 claim.
   `Alias!NoWindow` alone requires the premise. The same alias and importer
   scan as in Rule 3 applies. See [LLP 0024 B5](0024-strict-mode.explainer.md#b5-account-for-store-writes-between-cleanup-and-the-second-setup).

   Pass the pristine consumer modules as `modelFiles` (directory or array
   of paths, excluding staged contract and environment copies) to
   `consumerVerdict`. It runs [`auditPublicBoundary`](../public/public-contracts.mjs)
   and fails for every remaining `requiredPremises` entry. Supply
   `declaredPremises` as an array or Set of IDs, or a plain object mapping IDs to
   `true` or non-empty justifications. For `callerChosenClassSets` or
   `callerChosenReservation`, describe the choices included in the claim
   under Rule 3. Review the justifications yourself.
   `claim.premises` lists declared IDs and `claim.notices` includes any
   cross-contract composition notice. Omitting `modelFiles` fails unless you
   set `skipBoundaryAudit: true`. Use that option only without model files
   and keep `boundary not audited` in `claim.caveats`. Combining the skip
   with files or passing a non-boolean fails.
   The replay helpers check one recorded run. Their accepted
   claims report `real trace replay` as evidence and include the caveat
   `premises not applicable: trace replay`.
6. **Record commit, React version, profile, bounds and engine with every claim.**
   State a passing result as `checked at bounds`. It gives no unbounded proof.
   Give each property a non-empty `statement` alongside its `name` to record
   it in `claim.statements`. Include the catalogue's `claim.reactPin`,
   `claim.nonGuarantees` by contract and `claim.reactTlaRevision`. A dirty
   or unidentified package gives a null revision and the caveat
   `react-tla revision unknown`. Record the source commit separately in that case.

   Record the boundary audit or the explicit skip under Rule 5. Neither
   extra profiles nor replay evidence waives the `modelFiles` requirement.
   `claim.profiles` counts the pristine run plus optional `alternates` at
   other bounds. Each alternate must finish cleanly with at least two
   distinct states. Attach its config as `run.config` to check the same
   property declarations. Verify the bounds yourself and record each run's
   counts, as `claim.states` covers only the first run. One profile adds
   `single profile` to the caveats.

   Pass an accepted `replayWordTrace` or `replayLibraryTrace` result as
   `replay` for `claim.evidence` of `model + real trace replay`. The grader
   checks the result object for consistency with the pinned release version,
   final checker counts and, for word replays, the tampered-word run.
   A rejected or inconsistent result fails the grade. Omitting it gives
   `model only` as evidence and a caveat. Keep the caveats with the verdict.

```text
Claim: <library and property name>
Property in plain words: <what the user can observe>
Property kind: <safety | progress (fairness premise: ...)>
Projection: <every frame | drained>
Premises and limits: <justifications, notices, non-guarantees and caveats>
react-tla commit: <40-hex Git SHA>
React pin: <catalogue SHA>
React version: <loaded version, build source, mode, host mode>
Profile: <config / profile name>
Bounds: <domain sizes, step/word limits, generated and distinct states>
Engine: <everystate 0.4.7 | legacy tla-ts 0.0.10 | TLC version>
Negative controls: <one planted fault per property + reachability witness(es)>
Evidence: <model only | model + real trace replay>
Trace replay (if supplied): <real build trace count, ending in drained>
Verdict: checked at bounds
```

7. **Label each property as safety or progress and name every progress fairness premise.**
   Mark every checked property explicitly as **safety** (invariant or action
   property) or **progress** (temporal/liveness property). Whenever a property
   asserts progress, state the exact fairness or service premise (`WF`, `SF`, or
   environment scheduling assumption) it depends on; with deadlock checking off,
   stuttering stays allowed unless ruled out by fairness. See
   [LLP 0329](0329-library-selector-store.explainer.md#verification-and-completion)
   and [LLP 0329 B3](0329-library-selector-store.explainer.md#b3-a-caller-can-write-and-drain-at-zero-exploration-budget).
8. **Justify the code-to-model mapping and replay real traces to drain.**
   Check `claim.traceOrigin` alongside the evidence in Rule 6. A value of
   `captured in this process` identifies the unchanged `captureReleaseTrace`
   rows replayed by this kit. It cannot establish that the captured component
   is the code you ship. Code that alters the kit's modules can defeat the mark.
   Copied rows, rows from files or other tools, and copied replay results
   count as `supplied by caller` and carry `trace origin not verified`.
   Without accepted replay evidence the value is `none`. Verify the run and
   its correspondence to your model.
   Explain why your code corresponds to the modeled state, actions and domain
   encoding. Replay traces captured from real React runs rather than relying on
   synthetic sequences alone, and require each replayed trace to end in a
   `drained` row: a legal prefix passes safety checks without proving a complete
   run. See [LLP 0329 B4](0329-library-selector-store.explainer.md#b4-apply-every-captured-input-and-frame-in-order)
   and [Capture release commits](#capture-release-commits) for a runnable replay.
9. **State reliance on `OBSERVED`, `UNDOCUMENTED`, or `REACT-BUG` classifications.**
   This project, not the React team, assigns source tags and ruling verdicts
   ([LLP 0003 B1](0003-sources-and-rulings.explainer.md#b1-grade-by-source),
   [LLP 0003 Rulings](0003-sources-and-rulings.explainer.md#rulings)). If your
   library depends on behaviour tagged `OBSERVED`, ruled `UNDOCUMENTED`, or
   covered by a `REACT-BUG` ruling, say so explicitly in your claim.
10. **Run the trace replay again on your own React version.**
    Passing against this repository's pinned React release does not transfer to
    another React version. Re-capture and replay your traces on the React
    version you ship (recording the loaded version alongside the `react-tla`
    revision, as `replayLibraryTrace` in [kit/host-replay.mjs](../kit/host-replay.mjs)
    does for the pinned release).
11. **Use a minimal `Word` + cursor + `NeverAccepted` trace-model template.**
    Replay update-queue traces through `UpdateQueueClassSelection`.
    `replayWordTrace` rejects `UpdateQueueEnvironment` with
    `permissiveReplayEnvironment`. Its `PublishAny` can still be used in
    safety exploration. It admits any non-empty class subset.
    Class selection rejects deferred-first `rebase` and, with the
    [Q108 replay premise](0445-transition-schedule.explainer.md#b2), the
    tampered `interrupt` word `["", "1", "12"]`. The original
    [Q76 result](0010-update-queue.explainer.md#b9) remains scoped
    to the private reservation action.

    For every-frame replay, let a publication with `value' = value`
    consume requests without advancing the trace cursor
    ([LLP 0010 B2](0010-update-queue.explainer.md#b2)).
    Offer `ReserveAny`, `Abort` and `Publish` in `UpdateQueueClassSelection`.
    If sync arrives during a deferred reservation, abort and reselect.

    The runnable example below checks a three-step Suspense content-reveal trace
    (`RevealTrace`) against `SuspenseContract!ShowContent` through
    `checkModule` and `consumerVerdict`. `Word` holds the captured steps,
    `cursor` walks `1..Len(Word)`, `NeverAccepted` (`cursor <= Len(Word)`) is
    violated at exit `12` with a multi-state trace when the full word is
    accepted, a planted fault violates the safety invariant
    `RevealRequiresReady`, and a tampered word that attempts to reveal content
    before settling is rejected (`NeverAccepted` holds with exit `0`):

```sh
pnpm exec node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { withScratch } from 'react-tla/kit/host-replay.mjs'
import { checkModule } from 'react-tla/scripts/checker.mjs'
import { consumerVerdict, modelVerdict, stageProfile } from 'react-tla/scripts/check-report.mjs'

const contractName = 'SuspenseContract.tla'
const contract = readFileSync(
  new URL('public/contracts/' + contractName, import.meta.resolve('react-tla/package.json')),
)

const goodWord = `<<
  [kind |-> "settle"],
  [kind |-> "reveal", view |-> "content", identity |-> 1],
  [kind |-> "drained", view |-> "content", identity |-> 1]
>>`

const tamperedWord = `<<
  [kind |-> "reveal", view |-> "content", identity |-> 1],
  [kind |-> "settle"],
  [kind |-> "drained", view |-> "content", identity |-> 1]
>>`

const traceModule = (word, revealGuard) => String.raw`---- MODULE RevealTrace ----
EXTENDS Naturals, Sequences
VARIABLES cursor, ready, screen

Boundary == INSTANCE SuspenseContract
  WITH Identities <- {1}, observation <- screen

Word == ${word}

Init ==
  /\ cursor = 1
  /\ ready = FALSE
  /\ screen = [view |-> "fallback", identity |-> 1]

Step(row) ==
  CASE row.kind = "settle" ->
      /\ ready' = TRUE
      /\ UNCHANGED screen
    [] row.kind = "reveal" ->
      /\ ${revealGuard}
      /\ screen' = [view |-> row.view, identity |-> row.identity]
      /\ UNCHANGED ready
    [] row.kind = "drained" ->
      /\ ready
      /\ screen = [view |-> row.view, identity |-> row.identity]
      /\ UNCHANGED <<ready, screen>>

Next ==
  /\ cursor <= Len(Word)
  /\ Step(Word[cursor])
  /\ cursor' = cursor + 1

Spec == Init /\ [][Next]_<<cursor, ready, screen>>

RevealRequiresReady == screen.view = "content" => ready
NeverAccepted == cursor <= Len(Word)
====
`

const guard = 'Boundary!ShowContent(screen, [view |-> row.view, identity |-> row.identity], ready, 1)'
const safetyCfg = 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT RevealRequiresReady\n'
const acceptCfg = 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT NeverAccepted\n'

withScratch('reveal-trace-', dir => {
  function runTrace(name, source, cfg) {
    const home = join(dir, name)
    stageProfile(home, 'RevealTrace', source, cfg, { [contractName]: contract })
    return checkModule('RevealTrace.tla', 'RevealTrace.cfg', home)
  }

  const pristine = runTrace('pristine', traceModule(goodWord, guard), safetyCfg)
  const fault = runTrace('fault', traceModule(tamperedWord, 'TRUE'), safetyCfg)
  const accepted = runTrace('accepted', traceModule(goodWord, guard), acceptCfg)
  const rejected = runTrace('rejected', traceModule(tamperedWord, guard), acceptCfg)

  const grade = consumerVerdict({
    pristine,
    pristineConfig: safetyCfg,
    modelFiles: [join(dir, 'pristine/RevealTrace.tla')],
    properties: ['RevealRequiresReady'],
    faults: { RevealRequiresReady: fault },
    witnesses: [{ name: 'NeverAccepted', run: accepted }],
    minStates: 4,
  })
  assert.equal(grade.pass, true, grade.expected)
  assert.equal(grade.verdict, 'checked at bounds')
  assert.deepEqual(grade.claim.assumptions, ['SuspenseContract'])
  assert.equal(modelVerdict(rejected).pass, true)
  console.log(JSON.stringify({ verdict: grade.verdict, states: grade.states, rejectedTampered: true }))
})
JS
```

For repeated consumer replays, `replayWordTrace` in
[kit/host-replay.mjs](../kit/host-replay.mjs) (`react-tla/host-replay`,
companion to `replayLibraryTrace`) packages those four runs — pristine,
property faults, `NeverAccepted` acceptance witness, and tampered-word
rejection — together with `loadedReactVersion` vs `expectedReactVersion`
checking (a different React version is never treated as a match, Q84),
terminal `drained` row enforcement, `pristineConfig` verification, and
`consumerVerdict` grading.

Omit `reactTlaRevision` for a clean Git checkout (`HEAD`), a
`git archive` install, or a staged `pnpm pack` whose `react-tla.sha`
is the 40-character commit ([Q106](0003-sources-and-rulings.explainer.md#q106)).
Outside a checkout a valid `gitHead` takes precedence over the stamp.
Uncomment the option below only when the install does not identify a
commit, and set it to the original 40-character lowercase Git SHA.
Replay rejects dirty checkouts and mismatched revisions.

```js
import { checkModule } from 'react-tla/scripts/checker.mjs'
import { replayWordTrace } from 'react-tla/kit/host-replay.mjs'

const result = replayWordTrace({
  model: 'RevealTrace',
  renderModule: word => traceModule(word, guard),
  safetyConfig: safetyCfg,
  acceptConfig: acceptCfg,
  properties: ['RevealRequiresReady'],
  faults: { RevealRequiresReady: (_word, tampered) => traceModule(tampered, 'TRUE') },
  rows: goodRows,
  tamperedRows,
  modules: { 'SuspenseContract.tla': contract },
  checkModule,
  reactVersion: loadedReactVersion,
  // reactTlaRevision: packedCommit,
})
```

`replayWordTrace` checks the TLA+ word and controls mechanically, but
JavaScript-to-TLA+ semantic projection — such as `Object.is` snapshot token
mapping ([R-161](0329-library-selector-store.explainer.md#r-161)) and `inc`
class attribution — remains a caller-justified obligation under Rule 8.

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
| [scripts/check-report.mjs](../scripts/check-report.mjs) | `stageProfile`, `mutantVerdict`, `modelVerdict`, `consumerVerdict`, `stateCounts` (also `react-tla/mutants`) |
| [kit/host-replay.mjs](../kit/host-replay.mjs) | `withScratch`, `reactTlaRevision`, `replayLibraryTrace`, `replayWordTrace` (also `react-tla/host-replay`) |
| [kit/reporting/allowed.mjs](../kit/reporting/allowed.mjs) | `evaluateAllowList`, `evaluateGate` (also `react-tla/gate`) |
| [kit/replay/run.mjs](../kit/replay/run.mjs) | `run`, `releaseAdapterLeaves` (also `react-tla/run`) |
| [kit/reporting/report.mjs](../kit/reporting/report.mjs) | `gradeFixture`, `adjustmentCheck`, `report`, `runReport`, `adapterAreas`, `allAreas` (also `react-tla/report`) |

The root exports `captureReleaseTrace`, `replay`, `positionsFor` and
`sequentialQueueAdapterPath` under [Q93](0003-sources-and-rulings.explainer.md#q93).
Read the full allowance data from `react-tla/allowed.json`.

The private ESM package exposes a unified root entry point (`react-tla`,
[public/api.mjs](../public/api.mjs)), the `react-tla` binary
([bin/react-tla.mjs](../bin/react-tla.mjs)), the language-neutral NDJSON
adapter protocol schema (`react-tla/adapter-protocol.schema.json`) and helpers
(`react-tla/adapter-protocol`), the contract catalogue
(`react-tla/contract-catalogue.json`), the public boundary checker
(`react-tla/public-contracts`), programmatic proof lookup
(`react-tla/explain`), and the shipped agent skill (`react-tla/SKILL.md`).
Under [Q90](0003-sources-and-rulings.explainer.md#q90), its `exports` map
exposes the semantic subpaths above with TypeScript `.d.ts` declarations along
with `react-tla/contracts/*.tla`, `react-tla/environments/*.tla`, and
`react-tla/tree/*`. Its `files` allow-list ships `react-tla.sha`, `bin/`, `skills/`, `public/`,
`llp/`, citation indexes, bound evidence, and runtime helpers without
committed reports, unfiled bug drafts, or `docs/`. `evaluateGate` and
`react-tla explain` both run from a `files`-filtered tarball install. Other
helpers, engine installation paths and generated files remain internal. The
[contract boundary](../public/public-contracts.mjs)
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

At the current revision there are zero relative TLA symlinks in `tree/`
(earlier revisions carried relative aliases; at commit `4c37739a` the archive
held 2,041 regular files and 38 relative TLA aliases, which pnpm 12 omits in
isolated installs). The check compares file contents and link targets,
excluding the package manager's `node_modules` directory. Run the selector
example to check actual tool execution. A file match alone cannot establish
platform support.

Use the [installed source tree](../README.md#pin-the-proofs) for examples
with relative JavaScript imports, including offline grading, and for
CLI and adapter sessions. It retains the links and installs the kit and
harness dependencies. For historical evidence use the recorded checkout,
React pin and invocation even if a similar launcher exists today.
[LLP 0094](0094-flight-ordered-terminal.explainer.md#verification-and-completion)
separates a current model check, an archived pin replay and a release run.

<!-- Ruling records -->

## Pairing review rulings

These P1–P11 dispositions assess the pairing reports and their LLP
proof limits at repo commit `361399f5e431bc7790d75fc1aec8342e40932244`
and the current [React pin](../react.sha). Historical checks retain
their recorded React revisions and profiles. The [LLP index](../README.md#llp-index)
locates numbered documents. The [bound table](../conformance/bound-table.tsv)
and [R-127–R-129](0004-conformance-and-verification.explainer.md#r-127) identify configured properties, fixtures
and exact checked bounds.

- **Existing ruling** applies a decision within its existing scope.
- **Open limit** records a missing proof or observation at the named
  boundary. The associated model or replay retains its finite credit.
- **Mismatch** records an evidenced disagreement, its Q4 classification
  and any correction.
- **Deferred change** gives an acceptance or scope proposal and the
  evidence needed for a separate decision.

Check library state safety against caller premises, action enablement
and publication at the stated bounds. For React bug detection, compare
pinned observations with the contract and classify disagreements under
[Q4](0003-sources-and-rulings.explainer.md#q4). Edge cases retain their exact build, host, program
and witness conditions. Rewrite equivalence needs matching admitted
inputs, mapped observations and service in both implementations. Library
verification needs a stepwise correspondence for its calls and state
and a justified bound or explicit checked-bound ruling under Q60 and Q69.

Rows group related cases with the same disposition. Inherited obligations
retain their earlier disposition. A source-only argument, an injected
negative control and a pinned React observation carry distinct evidence.

- [P1 core and host contracts](#p1--core-and-host-contracts)
- [P2–P4 Flight wire, transport, producers and service](#p2p4--flight-wire-transport-producers-and-service)
- [P5–P6 return, rendering, framing, streams and replies](#p5p6--return-rendering-framing-streams-and-replies)
- [P7 host platforms, React APIs and library contracts](#p7--host-platforms-react-apis-and-library-contracts)
- [P8–P10 Flight capture, streams and mixed roots](#p8p10--flight-capture-streams-and-mixed-roots)
- [P11 final-tree lift](#p11--final-tree-lift-s38)

### P1 · Core and host contracts

Pinned source, upstream test locations and historical documentation are indexed in the [source index](../conformance/source-index.md), [test index](../conformance/test-index.md) and [docs index](../conformance/docs-index.md).

#### S01 · Foundations

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.01 · LLP 0000 B3, importable contracts | Existing ruling | [`llp/0000-boundaries.explainer.md`](0000-boundaries.explainer.md), [`llp/0005-composition-contracts.explainer.md`](0005-composition-contracts.explainer.md) B1–B2, [Decisions](0003-sources-and-rulings.explainer.md#decisions) Q48/Q69. [`tree/l5/library-contracts/SelectorStore.tla`](../tree/l5/library-contracts/SelectorStore.tla) and the library contracts listed by LLPs 0329/0330 show the independent consumer pattern. Each consumer owns its inputs, state and scheduling premises. |
| P1.02 · LLPs 0001/0003/0004, grading and provenance | Existing ruling | [`scripts/check-suite.mjs`](../scripts/check-suite.mjs), [`kit/reporting/report.mjs`](../kit/reporting/report.mjs), [`kit/reporting/changed.mjs`](../kit/reporting/changed.mjs), [`conformance/allowed.json`](../conformance/allowed.json), [Rulings](0003-sources-and-rulings.explainer.md#category-counts) R-156/R-158. The P1 integrated strict gate (`pnpm check gate --mode both --host both`) ran on the tree at `8ea491de9c5a29fe1048d12b95fd3ca589eed553` and recorded 10,629 rows (8,492 PASS, 2,120 SKIP, 17 FAIL), with zero unexpected failures, unused allowances or report drift. The 1,541 witnesses comprise R-002 render-adjustment retention once in each of eight configurations (8), R-158 generated queue differences 382 per release mode and host (1,528), and five main production mutation witnesses, one each for Q64 surplus next, Q65 late pipe, R-093 Map alias, R-093 Set alias and R-096 Blob/FormData alias. The S01 child's initial Noop parser misses were an artifact-copy dependency failure, resolved in its rerun. Per-change evidence covers the selected affected leaves. A release root-gesture capability skip consumes no allowance. |
| P1.03 · LLP 0002, guarded evidence and Q69 | Existing ruling | [`llp/0002-using-llp-in-react-tla.guide.md`](0002-using-llp-in-react-tla.guide.md), [bound audit](0004-conformance-and-verification.explainer.md#bound-audit), [`conformance/bound-table.tsv`](../conformance/bound-table.tsv) and R-127/R-129 provide exact-profile evidence. Pairing and reference validation check structure. A consumer needing reachability must exercise the antecedent, and one needing a cutoff must justify the lift. |
| P1.04 · LLP 0005 B3, queue prefix and acknowledged IDs | Existing ruling | [`tree/l0/update-queue/QueueClassRefinement.tla`](../tree/l0/update-queue/QueueClassRefinement.tla) `#ClassInclusionMatches` checks resulting IDs after enabled publication. The configured wrapper permits three IDs over sync/d1/d2 and uses full prefix and empty adjustments. Scratch baseline passed at 416 distinct states. The existing skip-selected-class mutant is caught. |
| P1.05 · LLP 0005 B3, queue publication enablement | Deferred change | Removing the already-acknowledged branch in [`public/contracts/UpdateQueueContract.tla`](../public/contracts/UpdateQueueContract.tla) `#Publish` leaves the `acknowledged ⊆ chosen` guard intact. Submit d1, publish d1, then offer sync-only. The fault disables the last publication and `ClassInclusionMatches` still passes at 365 distinct states. Scratch `∀ included ∈ SUBSET Classes: ENABLED Publish(included)` passes the baseline and catches the fault at 10 distinct states. Preserve the existing postcondition and add a separate guard-specific obligation with the same fault if approved. This probe covers full boundaries and empty adjustments. Partial prefixes, nonempty adjustments, explicit no-op acknowledgements, and result values require their own premises/checks. S02 consumers cannot derive action availability from this invariant. |
| P1.06 · LLP 0005 B4, root selection | Existing ruling | [`tree/l0/lanes/LaneSelection.tla`](../tree/l0/lanes/LaneSelection.tla), `LaneSelection.cfg` and `LaneSelection.alt.cfg` check requests and unentangled enabledness, including all eligible roots in the alternate. The caller supplies entanglement. The states reached under R-127 establish availability at those bounds. Selection progress needs fairness. |
| P1.07 · LLP 0005 B5, Scheduler dependency | Existing ruling | [`tree/l0/scheduler/ScheduleBoundary.tla`](../tree/l0/scheduler/ScheduleBoundary.tla) and `ScheduleBoundary.cfg` check the sync gate, minimum expiration, yielding and retention on continuation for two ready tasks, immediate/normal and clock 0–3. The `Continue` step can return control even after expiration. The S03 package and root seams carry the extra ready/delayed, FIFO and host-flush obligations. |
| P1.08 · LLP 0005 B2/B5, two-way composition | Open limit | [`tree/l0/root-schedule/RootScheduleContract.tla`](../tree/l0/root-schedule/RootScheduleContract.tla) abstracts queue and clock. [`tree/l0/scheduler/ScheduleBoundary.tla`](../tree/l0/scheduler/ScheduleBoundary.tla) has no root Scheduler-window simulation. Compose with the specified direction of assumptions. Rewrite equivalence needs matching public actions in both directions, including idle and callback windows if callers observe them. |

#### S02 · Queues, lanes and concurrent updates

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.09 · LLP 0010 B2–B3/B6, queue publication API | Existing ruling | [`public/contracts/UpdateQueueContract.tla`](../public/contracts/UpdateQueueContract.tla) lines 38–75 gives calculation inventory, exclusive prefix, acknowledgement coverage, adjustment order and retention. `UpdateQueueRefinement.tla` checks the hook projection. Pinned `packages/react-reconciler/src/ReactFiberHooks.js#updateReducerImpl` and `packages/react-reconciler/src/__tests__/ReactIncrementalUpdates-test.js:555` support ordered rebase. Q11 resolves priority upstream. Consumers choose a cut covering already acknowledged IDs, including finished no-ops. |
| P1.10 · LLP 0010 B5/B6, runtime identity publication | Existing ruling | Existing React release bug R-158, corrected for `useState` at the refreshed pin (see [R-166](0010-update-queue.explainer.md#r-166) for `useReducer`). The generated word-position matrix records 382 one-extra-trailing-publication cases per release mode/host. See [pin refresh](0090-flight.explainer.md#pin-refresh-evidence), [`conformance/pin-refresh-bound-evidence.ndjson`](../conformance/pin-refresh-bound-evidence.ndjson), [`conformance/allowed.json`](../conformance/allowed.json), [`llp/0010-update-queue.explainer.md`](0010-update-queue.explainer.md). R-002 separately permits its exact render-phase adjustment ordering finding. Consumers comparing release publication counts must retain these exact qualifications. |
| P1.11 · LLP 0010, trace and refinement range | Open limit | [`tree/l0/update-queue/TraceUpdateQueue.tla`](../tree/l0/update-queue/TraceUpdateQueue.tla) and [`tree/l0/update-queue/TraceUpdateQueue.trace.cfg`](../tree/l0/update-queue/TraceUpdateQueue.trace.cfg) require a full-reaching witness. The generated N=5 budget and script alphabet, fixture values, and two-/three-class configs constrain evidence. S02 child ran 12 profiles and 39 mutants, with the 382 release witnesses per variant. The child did not rerun the entire generated matrix. R-158 replaces named Plan 12 counts and proves no arbitrary queue/adjustment or reverse-availability cutoff. |
| P1.12 · LLP 0011 B3–B4, fresh work versus pinged work | Open limit | Modeled projection difference. In [`tree/l0/lanes/lanes.ts`](../tree/l0/lanes/lanes.ts) an unsuspended or pinged symbolic lane competes in the same eligibility set. Pinned `packages/react-reconciler/src/ReactFiberLane.js:243` checks fresh non-idle work before pinged work. For higher pinged with lower fresh, priorities can differ; the one-ping fixture does not distinguish them. This is a known abstraction seam, without a new React-bug ruling. Keep Q33 suspended sync out of this leaf, and use a discriminating pinned word and separate refinement if a consumer needs the precise tie. |
| P1.13 · LLP 0011 B8–B9, transition-lane projection | Existing ruling | [`tree/l0/lanes/LanesRefinement.tla`](../tree/l0/lanes/LanesRefinement.tla), [`tree/l0/lanes/LaneSelection.tla`](../tree/l0/lanes/LaneSelection.tla) and [`tree/l0/lanes/checks.mjs`](../tree/l0/lanes/checks.mjs). R-011/R-012 distinguish genuine stutter, counter wrap and pre-render evidence for entanglement from disappearing-lane inference. Main current-pin lane reports contain passing generated rows. Four claims and two modeled transitions support the projection. Consumers retain independent deferred work absent supplied entanglement. |
| P1.14 · LLP 0011, exact runtime lane reach | Open limit | [`llp/0011-lanes.explainer.md`](0011-lanes.explainer.md) B2/B8 describes out-of-bound third simultaneous transition, supported in-bound stutters and ten-bit runtime wrap controls. The runtime walk samples reachable observations rather than proving all lanes/masks, deadline schedules or the converse of `LanesRefinement`. |
| P1.15 · LLP 0041 B4–B7, fixed-input resume comparison | Existing ruling | [`tree/l1/concurrent-updates/ConcurrentUpdates.tla`](../tree/l1/concurrent-updates/ConcurrentUpdates.tla) `#ResumeEquivalent`, `ConcurrentUpdatesContract.tla#Publication`, and `TraceUpdates.tla#NeverAccepted` in the same directory. The ledger fold compares the same hook cut, included classes and earlier receipts, and the observed resumed/uninterrupted witness records `[1]`. The restart witness publishes `[3]`, then `[1,2,3]`. R-074 records historical windows and stamped current reports have the named fixtures independently. |
| P1.16 · LLP 0041, scheduling under rewrite | Open limit | [`tree/l1/concurrent-updates/ConcurrentUpdates.cfg`](../tree/l1/concurrent-updates/ConcurrentUpdates.cfg) and its alternate check the bounded one-root chain and projected steps. A rewrite altering selections, receipt eligibility, hook cut or intermediate publish opportunities needs its own comparison; another forward simulation into the same contract leaves those choices open. |

#### S03 · Scheduler, root schedule and progress

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.17 · LLP 0012 B7, final Scheduler log | Deferred change | The P12 [`tree/l0/scheduler/TraceScheduler.tla`](../tree/l0/scheduler/TraceScheduler.tla) `#LogPrefix` checks prefixes and enforces equality on intermediate fixture resets only. In scratch the final `schedule-during-callback` fixture without the second callback completed at 70 distinct states; child `73264ea46f6123486c738c46120b8edd1e30db6b` rejects it at `LogPrefix` and both pass the 72-state clean script. Preserve the checked name and deadlock check; consider adding final-cursor equality and the negative. The runtime [`tree/l0/scheduler/drive.mjs`](../tree/l0/scheduler/drive.mjs) and generated `generated.mjs#LogsMatch` evidence already checks exact published-mock logs, including the final drain in generated words. |
| P1.18 · LLP 0013 B6, alphabet independent of replay | Deferred change | [`tree/l0/root-schedule/TraceRootSchedule.tla`](../tree/l0/root-schedule/TraceRootSchedule.tla) `:253` uses `ok => …`; its cfg also checks `ScheduleTraceAccepted` and initializes `ok = TRUE`. Both versions catch the scratch unknown operation at stock-style initialization. A separate settled synthetic init with `ok = FALSE` and only `WellTyped` shows vacuity in base and rejection by child `6edddc5130595a2a6b99ff88546cac516b2c0b68`. Both pass the 135-state scripted run. Make `WellTyped` unconditional if intended as a standalone check. This adds no observed invalid acceptance in the shipped two-invariant profile. |
| P1.19 · LLP 0013 B6, generated input exclusions | Existing ruling | [`tree/l0/root-schedule/GeneratedScheduleInput.tla`](../tree/l0/root-schedule/GeneratedScheduleInput.tla), [`kit/replay/word-guards.mjs`](../kit/replay/word-guards.mjs), [`kit/replay/word-guards.test.mjs`](../kit/replay/word-guards.test.mjs), [`kit/replay/leaves.mjs`](../kit/replay/leaves.mjs) and [`tree/l0/root-schedule/root-schedule.test.mjs`](../tree/l0/root-schedule/root-schedule.test.mjs). The generated grammar independently checks disabled words and the four enabled words with the `transition/flush/continue` prefix described in LLP 0013. Alphabet typing, generator grammar and observed legality are distinct checks. The mixed two-root authored fixture flushes one sync root and schedules one concurrent root. |
| P1.20 · LLP 0012 B1–B8, library Scheduler versus package | Existing ruling | [`tree/l0/scheduler/SchedulerContractRefinement.tla`](../tree/l0/scheduler/SchedulerContractRefinement.tla), `SchedulerLibrary.tla`, `SchedulerGeneratedCases.tla` and `generated.mjs`. Forward projection maps nulled tasks to free slots, plus independent caller delay and expired-start checks. R-021–R-023 retain exact existing controls. Pinned `packages/scheduler/src/forks/SchedulerMock.js:193` and `packages/scheduler/src/SchedulerMinHeap.js#compare` corroborate continuation/yield and tie by ID. The primary package model checks its two-task clock domain; generated mock logs check user-blocking work across 781 words, 451 valid and 330 independently excluded per shown row. |
| P1.21 · LLP 0012, hosts and timeout scaling | Open limit | The model tick priorities preserve same-start expiration order. Different start times need mock evidence at concrete timeouts; native/postTask host entry points and production host-time scheduling remain outside the mock comparison (R-150). Consumers invoking external timing or fairness need the host premises. |
| P1.22 · LLP 0013 B7–B8, gesture cutoff and callbacks | Existing ruling | Q50 and R-031–R-040/R-043 constrain [`tree/l0/root-schedule/RootScheduleContract.tla`](../tree/l0/root-schedule/RootScheduleContract.tla) and `HostSchedule.tla`. Current pinned reports exercise the gesture-capable build and release rows account for no gesture export. Detailed stepped RR histories in LLP 0013 retain the f732f2ad70f3 stamp. `ReactFiberRootScheduler.js:229,483` at the current pin supplies the local walk and callback-identity context. A detached task and a tracked node are distinct, including when another task runs before the detached callback. |
| P1.23 · LLP 0013, projected root scheduling | Open limit | [`tree/l0/root-schedule/RootScheduleRefinement.tla`](../tree/l0/root-schedule/RootScheduleRefinement.tla) and the separate `HostSchedule.tla` window checks do not supply reverse inclusion or arbitrary host words. One- and two-root fixtures, detached task witnesses, and bounded generated words preserve the stated event-window premises. Uses outside the current ordinary vs experimental cutoff domains would require a new decision. |
| P1.24 · LLP 0046, starvation liveness | Existing ruling | [`tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.cfg`](../tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.cfg) and alternate, R-075, `TraceStarvation.tla`. Primary and alternate sample one Scheduler task, zero delay, respectively two/three offers and two/four age ticks. Finite receipt witnesses use the full-word `NeverAccepted` marker. Liveness relies on finite arrivals, weak service fairness, advancing expiry and continuously runnable/completable work. Idle has the additional yield-quiet premise. |
| P1.25 · LLP 0046, extended liveness schedules | Open limit | [`tree/l1/lanes-scheduler-work-loop/StarvationContract.tla`](../tree/l1/lanes-scheduler-work-loop/StarvationContract.tla), the two configured profiles and R-075 leave indefinitely suspended work, permanent yield, unbounded traffic and arbitrary task delays outside the conclusion. Forty fixture witnesses from the child confirm sampled observations, not those liveness scenarios. |

#### S04 · Render, commit and reconciler

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.26 · LLP 0014 B7–B9, caller and attempt cap | Existing ruling | [`tree/l0/render-phase/RenderPhaseContract.tla`](../tree/l0/render-phase/RenderPhaseContract.tla) specifies `Start`/`Restart` sizes/classes and Boolean yield. `RenderPhaseContractChecked.tla#AttemptBoundIsExact` checks existential attempt enablement below the cap and closure at it, including actual successor increment. `TraceRenderPhase.tla` checks flag and deadlock through a finite script. The pinned work-loop source has the separate sync/concurrent walk paths. |
| P1.27 · LLP 0014 B9, every caller choice | Open limit | [`tree/l0/render-phase/RenderPhaseContractChecked.tla`](../tree/l0/render-phase/RenderPhaseContractChecked.tla) existential checks allow losing one choice while another remains enabled. A client that requires all class×size alternatives needs a per-input check. B8 replay sizes and attempt exclusions stay within their templates. |
| P1.28 · LLP 0015 B6–B7, commit availability and endpoint | Existing ruling | [`tree/l0/commit-phase/CommitPhaseContractChecked.tla`](../tree/l0/commit-phase/CommitPhaseContractChecked.tla) `#CommitBoundRespected`, `CommitPhaseContractCaller.tla`, `TraceCommitPhase.tla`. Direct begin receives distinct ordered IDs and passive Boolean; the wrapper restricts new begins but allows owed settlement at the cap. The scripted check requires fairness, final cursor and exact observations. R-051 retains the mutation/passive boundary. |
| P1.29 · LLP 0015/0040, callback order and completion | Open limit | [`tree/l1/render-commit/RenderCommit.tla`](../tree/l1/render-commit/RenderCommit.tla) `#RefinesPublicCycle` and its trace provide forward action and sampled publication/effect/paint evidence. Caller supplies callback identities, coverage and dirty decisions. Passive progress needs a drain/service premise. The full insertion lifecycle, view-transition animation and wider cross-root effect scheduling have no coverage here (R-123). |
| P1.30 · LLP 0040 B3/B4, atomicity during cleanup | Existing ruling | [`tree/l1/render-commit/RenderCommit.tla`](../tree/l1/render-commit/RenderCommit.tla) `#AtomicAtPublication`, R-003/R-071–R-073. Observe whole settled publication and layout; mutation cleanup can see an intermediate raw view. A library claiming atomic reads must use the settled view or account for the mutation-window exception. |
| P1.31 · LLP 0060 B1/B4/B11, joint observations | Existing ruling | [`public/contracts/ReconcilerContract.tla`](../public/contracts/ReconcilerContract.tla), `ReconcilerCaller.tla`, `Reconciler.tla`, `TraceReconciler.tla`. Fixed zero-budget caller uses five children and checks rejection of retired tokens. The sealed-ticket comparison uses the same prefix/class, prior visible tree and admitted context/current store. Runtime replay compares intermediate publications and callback groups through completion. Four fixtures per host and mode are stamped in the local reports. |
| P1.32 · LLP 0060 B8, idle antecedent | Open limit | [`tree/l2/reconciler/Reconciler.cfg`](../tree/l2/reconciler/Reconciler.cfg) has sync/transition input samples; `Reconciler.alt.cfg` adds idle. Only alternate can produce an idle receipt obligation. The temporal premise also needs finitely many arrivals, eventual stable store/readiness and no continuing idle yield, with the stated service/expiry fairness. Do not use the primary as idle progress evidence. |
| P1.33 · LLP 0060 B1/B3/B6, reusable root guarantees | Open limit | [`tree/l2/reconciler/RootTreeBoundary.tla`](../tree/l2/reconciler/RootTreeBoundary.tla) and `Reconciler.tla#RefinesPublic` support bounded next-step projection and separately check sampled offers outside sealed mutation. Receipt eligibility, completed frame construction and callback obligations are caller inputs. Broader tree topology, multi-root schedules, INV-HOST and INV-WIRE need other models. |

#### S05 · Effects, refs and context

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.34 · LLP 0016, dependency/cleanup semantics | Existing ruling | [`tree/l0/effects/EffectsContract.tla`](../tree/l0/effects/EffectsContract.tla), `EffectsRefinement.tla`, `TraceEffects.trace.cfg` and `checks.mjs`. Q43/Q45 and R-061 distinguish omitted deps and require closing passive through `Passive` even with no passive events. Forward refinement covers three slots and deps 0–2, with a separately explored alternate contract. Direct callers supply placement kinds and dependency vectors. |
| P1.35 · LLP 0017, ref lifetimes | Existing ruling | [`tree/l0/refs/RefsContract.tla`](../tree/l0/refs/RefsContract.tla), `RefsRefinement.tla`, `TraceRefs.trace.cfg`; `packages/react-reconciler/src/ReactFiberCommitEffects.js#safelyDetachRef` at pin. Consumer reserves `clear`, supplies disjoint identity and handle domains, starts with `InitialHandle` in the handle set and checks actual mode transitions. An attached host lifetime can carry no ref value. R-072 qualifies mutation cleanup observation. |
| P1.36 · LLP 0017, all ref schedules and modes | Open limit | The concrete algorithm projection limits registrations to three, with one host attachment and no retarget into imperative mode. Longer public words remain possible; they need a consumer proof. Generated outside-word/self-test evidence does not establish reverse availability or arbitrary callback cleanup behavior. |
| P1.37 · LLP 0018, nearest provider and joint publish | Existing ruling | [`tree/l0/context/ContextContract.tla`](../tree/l0/context/ContextContract.tla), `ContextRefinement.tla`, `TraceContext.trace.cfg`, `packages/react-reconciler/src/ReactFiberNewContext.js#readContextForConsumer` at pin. Supply lower-parent IDs and per-ID role/context and value vectors. Project offer-only changes as stutter and commit as joint nearest-provider publish. Store tear and progress belong to other nodes. |
| P1.38 · LLPs 0016–0018, replay and replacement equivalence | Open limit | The three `*Refinement.tla` relations above are one-way at configured bounds. `checks.mjs` per leaf stages finite witnesses with `WellTyped` and `NeverAccepted`. Child focus reports 16 ordinary profiles, 57 mutants and 136 release checks. Current-pin committed rows are independent evidence; the child did not rerun main. A rewrite must demonstrate matching caller-directed work and observed callbacks if those are contractual. |
| P1.39 · LLP 0042, mutation/layout/passive observation | Existing ruling | [`tree/l1/effects-refs/EffectsRefs.tla`](../tree/l1/effects-refs/EffectsRefs.tla) `#EffectReader`, its primary/alternate configs, `TraceEffectsRefs.trace.cfg`. The model checks window/order and projected handoff, while replay checks actual callback values. Both profiles use one layout and one passive effect with a shared dependency. Layout-settled can coexist with owed passive; consumers promising post-passive views supply a drain. |
| P1.40 · LLP 0045, frozen context capture | Existing ruling | [`tree/l1/context-propagation/ContextPropagation.tla`](../tree/l1/context-propagation/ContextPropagation.tla) checks `CapturedPrefix`, `FrozenPrefix`, `ContextHandoff`, `ChildAgreement`, `Atomic`, `RefinesPublic`; trace template even at zero offer budget uses explicit host steps. Library-facing consistency and next commit ID do not derive queue order or topology. Prove those on the producing side. |
| P1.41 · LLPs 0042, 0045 and 0060, report attribution | Mismatch · documentation | Documentation provenance mismatch corrected by `37979c74`. Historical `conformance/reports/grey-box-f732f2ad70f3-{development,production}.json` and refreshed `conformance/reports/grey-box-bd1b10d8245d-{development,production}.json` each carry eight PASS rows per mode for each of effects-refs, context-propagation and reconciler, four per host. Release reports give their own source. The source anchors retain their original revision. Neither a link to the current pin nor a child passing result establishes a row without its report stamp. |

#### S06 · External stores, Suspense, transitions and Activity

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.42 · LLP 0019, store read/compare boundary | Existing ruling | [`public/contracts/ExternalStoreContract.tla`](../public/contracts/ExternalStoreContract.tla), `ExternalStore.tla`, `packages/react-reconciler/src/ReactFiberHooks.js#pushStoreConsistencyCheck`, `ReactFiberWorkLoop.js:1703` at pin, and the indexed `useSyncExternalStore#caveats` docs establish the observation inputs. `throws` is a comparison result, not a successful read. R-001 classifies silent-store tear as UNDOCUMENTED. Caller provides registered reads, notifications and retry scheduling. |
| P1.43 · LLP 0043, frozen receipt cut | Existing ruling | Landed factual correction in [`llp/0043-external-stores.explainer.md`](0043-external-stores.explainer.md) B4. [`tree/l1/external-stores/ExternalStores.tla`](../tree/l1/external-stores/ExternalStores.tla) allows a deferred submission after admission; mutation acknowledges only the frozen cut and the late request remains pending. Replay staged at `TraceExternalStores.trace.cfg` uses explicit actions and can exceed explorer counters. R-001 continues to qualify cross-read agreement. |
| P1.44 · LLP 0043, broader store agreement | Open limit | [`tree/l1/external-stores/ExternalStores.cfg`](../tree/l1/external-stores/ExternalStores.cfg), alternate, and `ExternalStoresContract.tla` cover a same-root subscriber pair and supplied notification, consistency samples and sync handoff. Child verified that an appended disabled action fails replay. The resulting coherent publication predicate supplies neither cross-root atomicity nor perpetual screen freshness. |
| P1.45 · LLP 0020, unknown Suspense tag | Deferred change | [`public/contracts/SuspenseContract.tla`](../public/contracts/SuspenseContract.tla) `:16–28` is a conjunction of implications, so an unknown kind makes all clauses true and `Offer` can record it; `Next` enumerates five legal tags. The landed LLP expressly obligates callers to validate tags and supply readiness. If contract ownership of tag validity is approved, add a shared tag domain guard and a negative direct-caller check, preserving the current legal event domain and initial internal idle record. |
| P1.46 · LLP 0020, suspension scope and time | Open limit | [`tree/l0/suspense/Suspense.cfg`](../tree/l0/suspense/Suspense.cfg) and `SuspenseContract.alt.cfg` plus current stamped host reports support bounded identity and visible fallback/content observations. `ReactFiberBeginWork.js:2434` at pin and the indexed Suspense caveats give the runtime seam. A caller supplies blocker identity, retries, readiness and release timing. No general reveal, fairness or arbitrary suspension graph follows. |
| P1.47 · LLP 0021, deferred/optimistic/Action inputs | Existing ruling | [`public/contracts/TransitionsContract.tla`](../public/contracts/TransitionsContract.tla) and primary/alternate cfgs, `packages/react-reconciler/src/ReactFiberAsyncAction.js#entangleAsyncAction`, `ReactAsyncActions-test.js:129,216` at pin. The caller supplies optimistic integer additions, classifies initial/urgent/other deferred input and owns Action history and membership. Folds leaving sample values are outside exploration and legal imported folds still need consumer evidence. |
| P1.48 · LLP 0022, Activity paired observations | Existing ruling | [`public/contracts/ActivityContract.tla`](../public/contracts/ActivityContract.tla) and cfgs, `ReactFiberBeginWork.js:672`, `packages/react-reconciler/src/__tests__/ActivityStrictMode-test.js:35,59` at pin. Caller supplies prior effective visibility, lifecycle lists, same-child ordered foreground updates and coordinated paired update timing. Offscreen is selectable, while dispatch/completion use foreground tokens. The paired observation supplies no standalone scheduler or general tear-freedom proof. |
| P1.49 · LLP 0044, completion and progress provenance | Open limit | [`tree/l1/suspense-transitions/SuspenseTransitions.tla`](../tree/l1/suspense-transitions/SuspenseTransitions.tla) gates readiness and derives completion at mutation from the result ticket. The broader `SuspenseTransitionsContract.tla` consumes caller-provided work and completion provenance. Its two explorers sample fixed base/preview/delta and blocker cohorts; R-129 and current reports cover selected quiet checkpoints and full witness words, without forcing the next publication or broader rewrite equivalence. |

#### S07 · Error boundaries, Strict Mode and keyed reconciliation

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.50 · LLP 0023, per-window offers and input ownership | Existing ruling | [`tree/l0/error-boundaries/conformance.mjs`](../tree/l0/error-boundaries/conformance.mjs) and `conformance.test.mjs` now check every scoped fault/recovery/reset with zero explorer depth and complete fixture windows. Landed `a2491062` covers impossible offers and stray observations. Caller supplies nearest-first path, report, expected healthy value and key-reset premise. `ErrorBoundaries.tla` explores two ancestors and a retry. |
| P1.51 · LLP 0024, complete Strict windows | Existing ruling | [`tree/l0/strict-mode/conformance.mjs`](../tree/l0/strict-mode/conformance.mjs) and `conformance.test.mjs`, landed `ab9c8daa`. Replay checks order and complete operation windows at zero exploration, using caller-supplied ordinary layout/passive lists and strict/development flags. Q15 still limits scope. `StrictModeContract.tla` examines the dev replay projection. |
| P1.52 · LLP 0025, retired lifetimes across requests | Existing ruling | [`tree/l0/child-reconcile/conformance.mjs`](../tree/l0/child-reconcile/conformance.mjs) and `conformance.test.mjs`, landed `4083eb41`. Tracks earlier retirement and rejects a token resurfacing after intermediate removal, plus out-of-window observations. `ChildReconcile.tla` models one mutation transaction and `ChildReconcileContract.tla#Allows` admits a single projected observation. A library sequences earlier frames and lifetime history; persistence comes from completed host projections. |
| P1.53 · LLPs 0023–0025, coverage outside finite scopes | Open limit | Primary/alternate configs and 104 historically equivalent reports support the existing fixture matrix. Nine exact-base focused unit tests passed during P12. Arbitrary nested error retries, broader replay semantics and arbitrary child reorder/lifetime histories require a new argument. No S07 allowance was introduced. |

#### S08 · Host configuration and consumers

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.54 · LLP 0070, host settled versus raw view | Existing ruling | [`llp/0070-host-config-contracts.explainer.md`](0070-host-config-contracts.explainer.md) B1/B5 and R-072 tie the shared noop state to reset/settled publication and preserve partial raw reads during mutation cleanup. Test renderer and DOM each have their own mutation grammar. Future calls can distinguish same end tree with different allocation, retirement, order or proposed child sets. |
| P1.55 · LLP 0071, Noop replay endpoint | Open limit | [`tree/l3/noop/TraceNoop.tla`](../tree/l3/noop/TraceNoop.tla) `#NeverAccepted` accepts a nonempty, fully consumed closed construction-only word. [`tree/l3/noop/conformance.mjs`](../tree/l3/noop/conformance.mjs) grades observed prepare/reset against commits separately. R-127 credits mode-specific explorer and 11/32-call direct words. A caller needing proof of a specific commit must supply/verify that commit; requiring a reset in the generic replay would change its admitted construction-only domain. |
| P1.56 · LLP 0072 B5, duplicate Test Renderer frame identities | Deferred change | [`tree/l3/test/TraceTestHost.tla`](../tree/l3/test/TraceTestHost.tla) compares sets of IDs and each referenced node. The same ID and record can appear twice. Scratch Activity development and production accepted both good and duplicated frames at base, and `ebcd268e019c25de67f0e8ab7b7fd627d860c041` with `Unique(e.ids)` preserves good acceptance (33 states to marker) and rejects duplicate (one state). Add that guard and child negative control if complete frame identity is required. P12 documentation removes the blanket corrupted-word rejection claim. Release public JSON never exercises private identity frames. |
| P1.57 · LLP 0073, ordinary DOM mutation | Existing ruling | [`tree/l3/dom/DOMHostContract.tla`](../tree/l3/dom/DOMHostContract.tla), `DOMHostCaller.tla`, `self-test.mjs`, and pinned `ReactFiberConfigDOM.js:420,453,530` in `packages/react-dom-bindings/src/client/`. Primary/alternate enumerate narrower values than the 20-call caller's attribute/display restoration; the Activity observation independently exercises trimmed display. Host uses mutation; resources, singleton, hydration, portals and optional animation/gesture stay with their own entry points. |
| P1.58 · LLPs 0070–0073, rewrite coverage | Open limit | R-127 credits nine focused configured profiles and R-129 finite host words; S08 child reported 27 named mutants and 56 fixtures. Public release wrappers embed their reconcilers. Exact host replacement requires per-call simulation with consistent identity history and the same callback/commit windows. A matching end tree cannot establish it. |

#### S09 · Resources, singletons, hydration and Fizz

| Item | Disposition | Evidence and consumer implication |
| --- | --- | --- |
| P1.59 · LLP 0074, resource metadata and observation | Existing ruling | [`tree/l3/dom/DOMResourcesContract.tla`](../tree/l3/dom/DOMResourcesContract.tla), `DOMResourcesCaller.tla`, `resources-self-test.mjs`, `packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js#getResource` at pin and R-076. Read `state.published` for settlement while `Snapshot(state)` can expose live writes. The zero-budget caller checks each enabled step of its 24-call word. Public head markup cannot detect ownership-count divergence, demonstrated by the pinned drop-acquire-count negative. |
| P1.60 · LLP 0074, resource scope | Open limit | The supplied document/cache identity and serialized attempt delimit the resource contract. Multiple concurrent pending roots, adoption, CSS execution/effects and broader metadata ordering need their own correspondence. R-076 only qualifies raw vs settled head observations. |
| P1.61 · LLP 0075 B5, singleton binding completeness | Deferred change | [`tree/l3/dom/TraceDOMSingletons.tla`](../tree/l3/dom/TraceDOMSingletons.tla) `:9–11` tests true binding membership against `host'.acquired`. Scratch stamped owner-document traces in both modes accept the original, a removed false html entry, and an extra false div entry, all reaching the 23-state witness at base. Child `69564caf28e0a015f1d32a77026f913f3076b61f` adds `DOMAIN f.bound = DOMAIN host'.nodes`; only the original reaches the marker. Adopt the exact domain and both controls if consumer contract requires complete observations. R-077 authorizes Activity release/reacquire and a raw read qualification, not sparse binding evidence. |
| P1.62 · LLP 0075, singleton ownership | Existing ruling | [`tree/l3/dom/DOMSingletonsContract.tla`](../tree/l3/dom/DOMSingletonsContract.tla), `DOMSingletonsCaller.tla`, `singletons-conformance.mjs`, pinned `ReactFiberConfigDOM.js:4942,5000,5051` in `packages/react-dom-bindings/src/client/`, and `packages/react-dom/src/__tests__/ReactDOMSingletonComponents-test.js`. Fixed three document nodes, head-only scoped insertion, layout acquisition and distinct live/settled snapshots. Release checks public DOM without private binding calls. |
| P1.63 · LLP 0076, hydration receipt and recovery | Existing ruling | [`tree/l0/hydration/HydrationContract.tla`](../tree/l0/hydration/HydrationContract.tla) / [`tree/l0/hydration/HydrationCaller.tla`](../tree/l0/hydration/HydrationCaller.tla), [`llp/0076-hydration.explainer.md`](0076-hydration.explainer.md) B4–B6, pinned `packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4074` and R-078. Caller owns match/disposition classification, readiness and selected order. Pinned replay checks original node identity, mutation/recovery and evidence of settlement before delivery. Callback timing alone supplies no settled-witness criterion. |
| P1.64 · LLP 0076, replacement hydration correspondence | Open limit | Eight fixture words and the configured size/order bounds do not cover arbitrary traversal, mismatches, browser navigation or interactions. A replacement must map initial DOM identities and map every internal step to an admitted projected step or stutter, with availability evidence where required. |
| P1.65 · LLP 0077, Fizz order/control and transport | Existing ruling | [`tree/l4/fizz/FizzStreamContract.tla`](../tree/l4/fizz/FizzStreamContract.tla), `FizzStreamCaller.tla`, `self-test.mjs`; `packages/react-server/src/ReactFizzServer.js:6343,6731` and boundary writers `packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js:4722,5039,5251` at pin. Separate chunk and external-action budgets, terminal end versus opening failure, and addressed continuations are verified within configured words. No release-private writer comparison. |
| P1.66 · LLP 0077, Fizz rewrite and availability | Open limit | [`llp/0077-fizz-streaming.explainer.md`](0077-fizz-streaming.explainer.md) B8 leaves tree correspondence at resume, postponed openings, abort racing delivery, resource order and general eventual output open. One-way append/order simulation leaves readiness and admitted input availability beyond the credited words. Client receipt belongs to LLP 0080. |
| P1.67 · LLP 0080, composed receipt and settlement | Existing ruling | [`tree/l4/fizz-hydration/FizzHydrationContract.tla`](../tree/l4/fizz-hydration/FizzHydrationContract.tla) and its primary/alt/caller configs. Independent server projection, stable ordered receipt prefix, disposition and caller mismatch set govern consumer `Offer`. The single-region alternate reaches at most two chunks despite configured MaxChunks 4. The explorers omit client pause and cap deliveries per region. Public actions allow pause/repeat where enabled. R-127 credits 36,856 / 946 / 20 distinct states; R-129 credits the 16 pin/release fixture rows. |
| P1.68 · LLP 0080, reverse step availability and interaction scope | Open limit | [`llp/0080-fizz-hydration.explainer.md`](0080-fizz-hydration.explainer.md) B8 and [`tree/l4/fizz-hydration/FizzHydrationContract.tla`](../tree/l4/fizz-hydration/FizzHydrationContract.tla) leave arbitrary browser schedules, client event policies, navigation/early updates and EOF/service liveness outside. To establish replacement equivalence show that each required public action can reach a matching projected successor under the same premises, allowing internal steps. S09 child highlighted this boundary independently. |

### P2–P4 · Flight wire, transport, producers and service

Current React `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. Historical React `f732f2ad70f3334c7631b4cf7da413b0471521ea`. Source files were read from verified local React Git revisions. The package documentation describes experimental bindings; it supplies no wire, scheduler or arrival-order guarantees. Webpack package README (`packages/react-server-dom-webpack/README.md@bd1b10d8245d`) · React client README (`packages/react-client/README.md@bd1b10d8245d`).

- **Producer and capacity.** The source allocates and emits the repeatable or self iterator start, follows the progress and error routes, and visits queues during a flush. The Node writer separates sampled write results from final buffer submission. A Node drain reattaches main flow. Historical iterator producer (`packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`) · Current flush queue traversal (`packages/react-server/src/ReactFlightServer.js:8051@bd1b10d8245d`) · Current writer and final staging (`packages/react-server/src/ReactServerStreamConfigNode.js:203@bd1b10d8245d`) · Node drain handler (`packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:79@bd1b10d8245d`).
- **Decoder and observation.** The parser runs inside a chunk callback. The length branch needs a loop iteration beyond parsing the empty header; the byte-stream branch can apply partial bytes. EOF calls close separately. Iterator readers have local cursors and common stored cells; E fixes the existing suffix before the late done fast path. Check direct, native and reentrant registration claims against the actual resolve path. Current byte parser (`packages/react-client/src/ReactFlightClient.js:6189@bd1b10d8245d`) · Current close (`packages/react-client/src/ReactFlightClient.js:6570@bd1b10d8245d`) · Current iterator controller (`packages/react-client/src/ReactFlightClient.js:4096@bd1b10d8245d`) · Historical callback implementation (`packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`) · Node client read adapter (`packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@bd1b10d8245d`).
- **Constructors and pin changes.** The Map/Set and FormData constructors consume defined input values. Their source alone does not establish which author path was registered. The new well-formedness guard changes the ordinary long-string path and corresponding debug routes. The DEV error decoder changed the ordering of cause/aggregate handling, which is outside the fixed benign explicit-rejection projection. Current constructors (`packages/react-client/src/ReactFlightClient.js:2891@bd1b10d8245d`) · Historical DEV error decoder (`packages/react-client/src/ReactFlightClient.js:4276@f732f2ad70f3`) · Current DEV error decoder (`packages/react-client/src/ReactFlightClient.js:4276@bd1b10d8245d`) · Current long-string decision (`packages/react-server/src/ReactFlightServer.js:5306@bd1b10d8245d`).
- **Upstream tests and their limits.** The tests exercise async iterable lookahead, async abort, halt, hint deduplication, native typed arrays and lone-surrogate strings. The models and captures carry the specific partial orders and enrolled comparisons in the rows below. Iterator lookahead (`packages/react-server-dom-webpack/src/__tests__/ReactFlightDOMEdge-test.js:1114@bd1b10d8245d`) · Async abort (`packages/react-server-dom-webpack/src/__tests__/ReactFlightDOM-test.js:2405@bd1b10d8245d`) · Halt (`packages/react-server-dom-webpack/src/__tests__/ReactFlightDOM-test.js:3184@bd1b10d8245d`) · Hints (`packages/react-server-dom-webpack/src/__tests__/ReactFlightDOM-test.js:2076@bd1b10d8245d`) · Typed arrays (`packages/react-server-dom-webpack/src/__tests__/ReactFlightDOMEdge-test.js:949@bd1b10d8245d`) · Lone surrogates (`packages/react-server-dom-webpack/src/__tests__/ReactFlightDOM-test.js:3630@bd1b10d8245d`).

#### Dispositions

| Item | Slice and LLP | Disposition | Finding and evidence |
| --- | --- | --- | --- |
| F01 | S10 · [0090](0090-flight.explainer.md), [0093](0093-flight-wire.explainer.md) | Mismatch · documentation | Q70 satisfies Round 3 landing at the Q69 bounds with the admitted Q64/Q65 failures. General decoded arrival-order equality remains open. Updated the overview to say both. [Q70](0003-sources-and-rulings.explainer.md#q70-plan-9-landing) · [flight-wire-all-orders.md](0090-flight.explainer.md#wire-schedule-obligations). |
| F02 | S10 · [0091](0091-flight-server.explainer.md) | Open limit | One request/root and the configured reservation, retry, logical preparation and append-only delivery profiles. Nested ownership and payload reference correspondence, callback projection, drain liveness and a slots/events/attempts reduction need separate witnesses. Binary, hints, ledgers, module loading and nested call boundaries lie beyond the leaf. [flight-server-round-1.md](0091-flight-server.explainer.md#server-replay-evidence) · [FlightServer.tla](../tree/l4/flight-server/FlightServer.tla). |
| F03 | S10 · [0092](0092-flight-client.explainer.md) | Open limit | Replay distinguishes no row, buffered fragment, dispatched uninitialized model, initialized handle and late missing slot. It exercises retained ordinary errors and readable EOF at finite bounds. DEV idle initialization, other raw protocol families, broad lifecycle/stream semantics and action correspondence require their own checks. [flight-client-round-2.md](0092-flight-client.explainer.md#conformance) · [flight-client-round-2-audit-fixes.md](0092-flight-client.explainer.md#corrective-client-runs) · [FlightClient.tla](../tree/l4/flight-client/FlightClient.tla). |
| F04 | S10 · [0093](0093-flight-wire.explainer.md) | Existing scope | Fix author, external outcomes and source schedule before projecting. The two live settlement orders have captured producer traces. The early-child replay and the ordered decoder fixture redistribute captured rows for client evidence. Preserve same-ID ordinal and metadata, channel FIFO, atomic write pair and actual drain/pipe; a replay permutation does not establish producer realizability. [flight-wire-producer.md](0093-flight-wire.explainer.md#producer-placement-controls) · [flight-wire-decoder.md](0093-flight-wire.explainer.md#fixed-graph-controls) · [flight-wire-round-3.md](0093-flight-wire.explainer.md#wire-replay-results). |
| F05 | S10 · [0093](0093-flight-wire.explainer.md) | Open limit | A producer-decoder refinement for each legal completing pair needs the same authored instance and all selected observations. Different words can change outlines and IDs, so ID renaming alone is insufficient. Finish the transfer for committed own paths, pending and migrating waits, transferred/cyclic selection, cut-time identity and off-root blockers beyond the bounded graph, cycle, multi-petal and deferred-path models. [flight-wire-cycle.md](0093-flight-wire.explainer.md#cyclic-decoder-schedules) · [flight-wire-multicycle.md](0093-flight-wire.explainer.md#multi-cycle-controls) · [flight-wire-all-orders.md](0090-flight.explainer.md#wire-schedule-obligations) · [FlightWireDecoder.tla](../tree/l4/flight-wire/FlightWireDecoder.tla). |
| F06 | S10 · [0090](0090-flight.explainer.md), [0093](0093-flight-wire.explainer.md) | Deferred change | General final-tree correspondence, bundler/module calls and additional read syntax are separate contracts. Existing history-sensitive negative controls and fixed-input final-tree evidence preserve Q61/R-088; R-095 gives exact later serviced immutable list programs. Keep optional LLP 0162 B30–B46 frozen. [Q70](0003-sources-and-rulings.explainer.md#q70-plan-9-landing) · [R-088](0112-flight-ordinary-end-to-end.explainer.md#r-088) · [R-095](0093-flight-wire.explainer.md#r-095) · [flight-plan-9-post-completion.md](0090-flight.explainer.md#flight-audit-controls). |
| F07 | S11 · [0094](0094-flight-ordered-terminal.explainer.md) | Open limit | Ordered object-stream delivery and failure, single-shot ordinal outcomes, local cancellation and byte/BYOB progress have distinct projections. Preserve served prefixes, unread successors, concrete offsets, reader-supplied view shape, detachment/copy semantics and selected terminal. Settlement chronology cannot supply the iterator prefix. Scope broader cuts and mixed channels separately. [flight-wire-coverage-matrix.md](0093-flight-wire.explainer.md#wire-coverage-matrix) · [Plan 14b review of Flight checked bounds](0090-flight.explainer.md#plan-14b-review-of-flight-checked-bounds). |
| F08 | S11 · [0099](0099-flight-wire-value-eof.explainer.md), [0100](0100-flight-row-completion.explainer.md) | Open limit | The normal EOF and complete-row checks exercise fixed value leaves, split UTF-8, text and empty-row successors. Separate framing residue from writer debt and service. A weak or retained recipe needs demand and cleanup evidence. Extending to arbitrary grammar, cross-channel byte prefixes, truncation, cancellation or competing terminals needs a distinct projection. [flight-wire-all-orders.md](0090-flight.explainer.md#wire-schedule-obligations) · [flight-lifecycle-mutant-and-replay-coverage.md](0108-flight-lifecycle.explainer.md#lifecycle-controls). |
| F09 | S11 · [0101](0101-flight-ordered-completion.explainer.md) | Open limit | Finite ordered completion distinguishes a deferred recipe, an initialized writer, stream FIFO and iterator per-ordinal service. General multi-model sequences, independent prerequisites, terminal inputs, reader cuts and byte delivery require an occurrence-to-owner refinement. Terminal grant alone cannot initialize an earlier result or establish all calls settled. [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs). |
| F10 | S11 · [0102](0102-ordered-sequence-composition.explainer.md), [0105](0105-schedule-reduction.explainer.md) | Open limit | Fixed acyclic instance and certified rank/owner maps motivate a normal form and commuting local forks. Preserve enabledness and observations in context, including empty successors, ordered effects, keys and aliases, and matched certificates across producer words. Longer graph depth and arbitrary schedules, cyclic dependencies, indexed out-of-order settlement and drain beyond the finite profiles need their own checks. [flight-wire-all-orders.md § q60-reduction-test](0090-flight.explainer.md#q60-reduction-test). |
| F11 | S11 · [0108](0108-flight-lifecycle.explainer.md), [0262](0262-flight-transport-envelope.explainer.md), [0290](0290-flight-ordinary-transport-observation.explainer.md) | Open limit | The mixed interruption envelope models one ordinary slot and two opaque stream units. It separates receipt, grant, application, consumed cut and close. Row 74 separately witnesses supplied ordinary success, transmitted E and missing-slot EOF, including inline production path-D service. B5 of LLP 0262 checks 72 pairs with one FIFO certificate per pair and a fixed read program. BYOB offsets, DEV wrapper jobs and production callback action boundaries across an arbitrary turn remain outside that pair. [FlightTransportEnvelope.tla](../tree/l4/flight-transport-envelope/FlightTransportEnvelope.tla) · [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs) · [flight-plan-9-post-completion.md](0090-flight.explainer.md#flight-audit-controls). |
| F12 | S12 · [0096](0096-flight-wire-collections.explainer.md), [0243](0243-flight-addressable-collection-bound.explainer.md) | Existing scope | Ruling credits the fixed registered addressable Map/Set shapes and positive binary leaves at 312 schedules. Ordered list identity, keys, members and values use the checked roles. Wider nesting, alias and writer choices, other positive view sizes/kinds, zero-width definitions, cyclic or open-outline reads remain outside that bound. [flight-addressable-collection-row.md](0243-flight-addressable-collection-bound.explainer.md#addressable-collection-measurements) · [flight-wire-coverage-matrix.md](0093-flight-wire.explainer.md#wire-coverage-matrix). |
| F13 | S12 · [0097](0097-flight-wire-binary.explainer.md), [0177](0177-flight-definition-publication.explainer.md), [0293](0293-flight-binary-retained-path.explainer.md) | Open limit | Native kind, visible window, installed object and backing identity are separate. Reuse LLP 0177 only at its fresh own-slot profile, with actual naming inventory and transport prerequisites. The single 93-byte retained-model-path replay does not cover cross-recipe carriers, retries, weak/lazy/status and ancillary pre-install routes. Establish install-before-read or handle actual replacement of a pending native map entry. [Q69 dispositions for producer rows 52, 54, 55 and 81](0098-flight-wire-constructors.explainer.md#q69-dispositions-for-producer-rows-52-54-55-and-81) · [flight-wire-coverage-matrix.md](0093-flight-wire.explainer.md#wire-coverage-matrix). |
| F14 | S12 · [0098](0098-flight-wire-constructors.explainer.md), [0285](0285-flight-fresh-file-metadata.explainer.md) | Existing scope | Fresh Blob/FormData content fits two exact authors; raw receive-generated File metadata has two authored inputs and two clock samples. R-182 checks both inputs against the raw received fields at early and late demand. Keep the R-096 completed null-versus-alias discrepancy and R-097 metadata classification. Broader part service and alias constructors, partitions, File roles, consumers, clocks or mixed lifecycles remain open. [Q69 dispositions for producer rows 52, 54, 55 and 81](0098-flight-wire-constructors.explainer.md#q69-dispositions-for-producer-rows-52-54-55-and-81) · [R-096](0245-flight-native-constructor-row.explainer.md#r-096) · [R-097](0245-flight-native-constructor-row.explainer.md#r-097). |
| F15 | S12 · [0247](0247-flight-mixed-collection-row-bound.explainer.md) | Existing scope | Positive evidence covers nine registered-home products, two writer orders and 54 replays, with Promise keys/members and distinct equal-result handles. The bare-first Map/Set aliases contradict broader written admission under R-093. Preserve both FAILs. Other constructor aliases, open ancestors, writer homes and demand schedules need a matching registration simulation. [flight-mixed-collection-row.md](0247-flight-mixed-collection-row-bound.explainer.md#mixed-collection-measurements) · [flight-collection-row-boundary.md](0096-flight-wire-collections.explainer.md#collection-row-boundary) · [R-093](0096-flight-wire-collections.explainer.md#r-093). |
| F16 | S12 · [0133](0133-flight-date-symbol.explainer.md) | Open limit | Date/symbol evidence fixes valid native Date placements, registry keys or sentinel roles and the checked owner/import histories. B8 also checks bare, record and array placements of a nonfinite Date. Broader visitation schedules, authored alias Dates and other symbol roles need their own projection. R-092 does not erase arrival-order identity. [flight-date-symbol-row.md](0133-flight-date-symbol.explainer.md#shared-shell-measurements) · [flight-ordinary-date-symbol-bound.md](0133-flight-date-symbol.explainer.md#date-and-symbol-traces) · [Authored Date round trip (historical R-092)](0133-flight-date-symbol.explainer.md#authored-date-round-trip-historical-r-092). |
| F17 | S12 · [0180](0180-flight-empty-placement.explainer.md) | Open limit | Keep empty-placement safety and owner/successor reduction scoped to the stated alphabet and matching proof. Check actual successor receipt and transport service separately. Normal EOF with a comma-only final residual is not an empty occurrence grant; do not generalize fixed placement to every producer, stream or sole/final row. [flight-wire-all-orders.md](0090-flight.explainer.md#wire-schedule-obligations) · [0100-flight-row-completion.explainer.md](0100-flight-row-completion.explainer.md). |
| F18 | S13 · [0095](0095-flight-debug-sideband.explainer.md), [0109](0109-flight-development-resources.explainer.md) | Open limit | Split clean-end counts and diagnostic resource/accounting checks cover fixed endpoint roles, initialization and readiness. ID, recursion, deferred work and size reserves, per-destination placement, ledger/tee/bidirectional paths and preservation of producer resources through the client need separate source correspondence. [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs). |
| F19 | S13 · [0113](0113-flight-ordinary-development.explainer.md), [0114](0114-flight-ordinary-profiling.explainer.md) | Open limit | Main-only ordinary diagnostics and timing can be erased only with the checked reader, ledger and replay guards; keep DEV schedules and IDs separate. The non-null forwarded async-sequence diagnostic profile gives a fixed admitted graph, not existence of such graphs for all Node workloads or broad forwarded-graph service. [flight-wire-all-orders.md](0090-flight.explainer.md#wire-schedule-obligations) · [flight-wire-coverage-matrix.md](0093-flight-wire.explainer.md#wire-coverage-matrix). |
| F20 | S13 · [0115](0115-flight-ordinary-warning-replay.explainer.md), [0116](0116-flight-ordinary-replay-profiling.explainer.md), [0118](0118-flight-ordinary-async-diagnostic.explainer.md) | Open limit | Warning/replay, combined profiling and forwarded async diagnostic cases use their own fixed graph, clock and ready prerequisites. Other arguments and wrapper/cause graphs, time ordering, reentrancy, error/abort, ledgers, split routes and completed render/source correspondence stay open. [flight-wire-coverage-matrix.md](0093-flight-wire.explainer.md#wire-coverage-matrix) · [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs). |
| F21 | S13 · [0119](0119-flight-split-greeting.explainer.md), [0120](0120-flight-split-writable.explainer.md), [0121](0121-flight-split-late-debug.explainer.md) | Open limit | Fixed greeting and late debug tests distinguish publication, reader timing, replay and end. Abstract sampled capacity is not arbitrary writable/reader scheduling. Additional promise, timing, ledger, deferred, value-before-replay and cross-endpoint schedules remain open. [flight-wire-coverage-matrix.md](0093-flight-wire.explainer.md#wire-coverage-matrix) · [flight-split-halt-pressure.md](0124-flight-split-halt-pressure.explainer.md#node-writable-pressure). |
| F22 | S13 · [0122](0122-flight-split-debug-halt.explainer.md), [0123](0123-flight-split-halt-detachment.explainer.md), [0124](0124-flight-split-halt-pressure.explainer.md) | Open limit | Sampled halt is conditional source derivation. Escaped inline M and a completed outlined pair produce different debt at detachment; a trailing unsampled false is a control. Check healthy write completions, real drain vs scheduled flush, marker dispatch and both reader EOFs together for runtime transfer. React's halt test exercises an incomplete async iterable, not those split-writable cuts. [flight-split-halt-pressure.md](0124-flight-split-halt-pressure.explainer.md#node-writable-pressure) · [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs). |
| F23 | S13 · [0167](0167-flight-dev-production-noninterference.explainer.md) | Open limit | Matched ready/callback logs and free completed outcomes are finite abstract checks. Retaining affected + witness slot needs a violation-preserving restriction of readiness edges, keys, ID renaming, diagnostic allocations/metadata and the ordered logs/queues. IndInit and OneStep check the stated finite configurations. Check Implied beyond them separately. Reentrant DEV Promise reactions versus production synchronous fulfillment callbacks rule out generic callback-order transfer. [FlightDevProdNoninterferenceInduction.tla](../tree/l4/flight-wire/FlightDevProdNoninterferenceInduction.tla) · [FlightDevProdNoninterferenceInduction.cfg](../tree/l4/flight-wire/FlightDevProdNoninterferenceInduction.cfg). |
| F24 | S13 · [0239](0239-flight-complete-endpoints.explainer.md), [0244](0244-flight-split-joint-service.explainer.md) | Open limit | Complete endpoint and joint-service evidence is fixed to its captured author, per-endpoint delivery and designated ledger/role programs, including only the recorded build modes. Wider reader absence or interruption, late or interleaved publication, diagnostics, pressure, endpoint responsibilities and arbitrary joint service need separate transfer. [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs) · [flight-wire-coverage-matrix.md](0093-flight-wire.explainer.md#wire-coverage-matrix). |
| F25 | S14 · [0112](0112-flight-ordinary-end-to-end.explainer.md), [0134](0134-flight-producer-word-certificate.explainer.md) | Open limit | The preselected producer certificate checks admission, ownership, accounting, atomic pairs, ordered grant and complete outcomes only in finite profiles. General ordinary and mixed comparison needs a pre-schedule author-to-word relation, including actual registered homes, DEV diagnostic renaming, non-accepting/pressure writer, every drain/pipe cut, nested dependencies and the complete designated call program. [Q69 dispositions for producer rows 52, 54, 55 and 81](0098-flight-wire-constructors.explainer.md#q69-dispositions-for-producer-rows-52-54-55-and-81) · [flight-wire-all-orders.md](0090-flight.explainer.md#wire-schedule-obligations) · [FlightWordCertificate.tla](../tree/l4/flight-wire/FlightWordCertificate.tla). |
| F26 | S14 · [0117](0117-flight-mixed-collections.explainer.md) | Existing scope | Two fixed successful mixed-collection words and the later LLP 0247 product give scoped credit. R-093 admissible bare-first cases witness identity loss despite preserved iteration. Changing the author's admission by excluding them is a ruling decision. [flight-closed-outline-bound.md](0117-flight-mixed-collections.explainer.md#closed-outline-measurements) · [Q69 dispositions for producer rows 52, 54, 55 and 81](0098-flight-wire-constructors.explainer.md#q69-dispositions-for-producer-rows-52-54-55-and-81) · [R-093](0096-flight-wire-collections.explainer.md#r-093). |
| F27 | S14 · [0189](0189-flight-inline-tokens.explainer.md), [0199](0199-flight-plain-text-bound.explainer.md) | Open limit | Inline tokens and two accepting-writer text schedules support exact row, owner and late service projections. Outlined text is a scalar definition, not the result owner. Additional roles, token placements, text lengths or grammar and non-accepting producers need matching author and byte/service evidence. [flight-ordinary-profiles.md](0133-flight-date-symbol.explainer.md#five-ordinary-profiles) · [flight-wire-coverage-matrix.md](0093-flight-wire.explainer.md#wire-coverage-matrix). |
| F28 | S14 · [0264](0264-flight-ordinary-terminal-evidence.explainer.md) | Mismatch · documentation | Terminal antecedent witnesses: the replay deliberately withholds the final newline and demonstrates subscription service on complete E, then drains callbacks before normal EOF, then subscribes late. The model separately admits a pending registration crossing Close. Changed the verification text to distinguish these witnesses. If that concrete transfer is needed, add an isolated cross-close match with source-legal callback placement; DEV and production can have different cuts. [replay.mjs](../conformance/flight/flight-promise-rejection/replay.mjs) · [FlightPromiseRejection.tla](../tree/l4/flight-wire/FlightPromiseRejection.tla). |
| F29 | S14 · [0264](0264-flight-ordinary-terminal-evidence.explainer.md) | Open limit | Accepted abort has one prepared/published scalar sibling and two users of the shared revived error in the concrete profile. The queued/unwritten pressure cut belongs to LLP 0108 B9. Explicit rejection has two independent fixed error/digest sites. Broader abort partitions, scalar definitions, received versus outstanding error classes, error identity/stack/cause, larger or coupled siblings, diagnostics and arbitrary partitions require new matched evidence. [replay.mjs](../conformance/flight/flight-promise-rejection/replay.mjs) · [FlightAcceptedAbort.tla](../tree/l4/flight-wire/FlightAcceptedAbort.tla). |
| F30 | S14 · [0327](0327-flight-lone-surrogate.explainer.md) | Existing scope | R-157 and the public replay cover nested short/long lone, paired and ASCII strings and the projected caller action. Current server checks well-formedness before the ordinary nested-string text outline; debug sites have separate gates. Arbitrary malformed UTF-16 and debug roles do not acquire full correspondence from the finite check. [plan-14c-pin-refresh.md](0090-flight.explainer.md#pin-refresh-evidence) · [R-157](0327-flight-lone-surrogate.explainer.md#r-157) · [pin-refresh.mjs](../scripts/flight/pin-refresh.mjs). |
| F31 | S10–S18 · [0090](0090-flight.explainer.md), [0093](0093-flight-wire.explainer.md), [0327](0327-flight-lone-surrogate.explainer.md) | Open limit | Old pin evidence transfer: R-156 reruns exact enrolled findings, R-157 supplies the narrow string discrepancy and controls. Archived generators, case policies and host/build provenance must travel with individual historical claims. Current source byte framing and iterator branches corroborate their local logic, but error constructor ordering and long string routes changed across the pins. No blanket replay or evidence migration. [plan-14c-pin-refresh.md](0090-flight.explainer.md#pin-refresh-evidence) · [R-156](0090-flight.explainer.md#r-156) · [R-157](0327-flight-lone-surrogate.explainer.md#r-157). |
| F32 | S15 · [0110](0110-flight-iterator-service.explainer.md), [0126](0126-flight-iterator-producer.explainer.md) | Open limit | Successful single-shot iterator refinement needs actual writer, slot recipe, writer release, close, reservation and demanded result service premises before indexed comparison. Archived wrappers/ledgers, DEV profile alternatives, deferred storage/forwarding, nested registration and callback windows are finite and profile-specific. Broad service and reentrant input, array returns, other roots, splits, hints and renditions outside named profiles require their own mapping. [flight-single-shot-bound.md](0126-flight-iterator-producer.explainer.md#single-shot-measurements) · [Q69 finite ruling for iterator attachment and callback order](0126-flight-iterator-producer.explainer.md#q69-finite-ruling-for-iterator-attachment-and-callback-order) · [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs). |
| F33 | S15 · [0130](0130-flight-repeatable-iterator.explainer.md) | Open limit | Repeatable X generalizes only after independent reader cursor, shared retained cells and all served sites are projected. General successful/rejecting forms, authored Date alias and DEV extensions, other writers and read programs remain open. Q64 observes a surplus reject/done difference even with identical bytes. [react-bug-q64-draft.md](../conformance/react-bug-q64-draft.md) · [R-105](0090-flight.explainer.md#r-105) · [FlightRejectingX.tla](../tree/l4/flight-wire/FlightRejectingX.tla). |
| F34 | S15 · [0130](0130-flight-repeatable-iterator.explainer.md) | Deferred change | Fixed-ordinal defense B11 is a different proposed machine with canonical surplus cells and one rejecting ordinal. No checked replay of that proposal was found. The B8 archive and B10 model intentionally witness the incumbent receipt-time behavior. Clarified this in B11. A model/replay of a candidate can be separate; pin, comparison or repair acceptance belongs to the owner. [flight-wire-coverage-matrix.md § q63-rejecting-repeatable-iterable](0093-flight-wire.explainer.md#q63-rejecting-repeatable-iterable) · [react-bug-q64-draft.md](../conformance/react-bug-q64-draft.md) · [FlightRejectingX.tla](../tree/l4/flight-wire/FlightRejectingX.tla). |
| F35 | S15 · [0131](0131-flight-sync-self-iterator.explainer.md) | Open limit | Synchronous self and distinct iterable captures prove the stated two producer forms under immediate/deferred pipe and one bounded local service program. Wider sync branches, producer schedules, model/wire and rendering transfer outside the documented bound are open. [flight-wire-coverage-matrix.md](0093-flight-wire.explainer.md#wire-coverage-matrix) · [0132-flight-sync-distinct-iterable.explainer.md](0132-flight-sync-distinct-iterable.explainer.md). |
| F36 | S15 · [0141](0141-flight-observation-service.explainer.md) | Open limit | One-cell observation service separates demand, registration, J1 adoption and J2 continuation. NativeContinuation detects inline J2 within its configured FIFO. Additional registrations, real checkpoints and cross-cell E loop, broader assimilation and reentrancy and every-size progress need a concrete correspondence or separate bound. [flight-plan-9-post-completion.md](0090-flight.explainer.md#flight-audit-controls) · [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs) · [R-108](0090-flight.explainer.md#r-108). |
| F37 | S16 · [0135](0135-flight-flush-cut.explainer.md), [0136](0136-flight-rejecting-x-flush.explainer.md), [0137](0137-flight-sampled-capacity.explainer.md) | Open limit | Flush-cut and sampled-capacity states characterize stop placement and per-cut length inequalities. They require concrete first/succeeding queue choices, outstanding length, host write service and reattachment. Whole-run realizability, general flush interleaving, other writables/ledgers/splits and capacity-stopped Rejecting X beyond Q65 need separate evidence. [flight-sampled-capacity.md](0137-flight-sampled-capacity.explainer.md#node-writable-sampling) · [react-bug-q65-draft.md](../conformance/react-bug-q65-draft.md) · [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs). |
| F38 | S16 · [0138](0138-flight-late-pipe-owed-item.explainer.md), [0272](0272-flight-rejecting-x-owed.explainer.md) | Existing scope | Q65 prompt and late words put the nonempty null respectively before and after E. The three designated post-EOF calls show the counted difference. The abstract late-pipe scripts and owed-site checks are separate finite evidence. Other owed counts, alternate producers and failure/close families are excluded. [react-bug-q65-draft.md](../conformance/react-bug-q65-draft.md) · [Decisions](0003-sources-and-rulings.explainer.md#q65) · [FlightLatePipeWitness.tla](../tree/l4/flight-wire/FlightLatePipeWitness.tla) · [FlightRejectingXOwed.tla](../tree/l4/flight-wire/FlightRejectingXOwed.tla). |
| F39 | S16 · [0136](0136-flight-rejecting-x-flush.explainer.md), [0138](0138-flight-late-pipe-owed-item.explainer.md), [0139](0139-flight-rejecting-x-induction.explainer.md), [0140](0140-flight-rejecting-x-receipt.explainer.md), [0272](0272-flight-rejecting-x-owed.explainer.md), [0277](0277-flight-rejecting-x-framing.explainer.md) | Open limit | Final-empty concrete producer: the checked EOF residual is an abstract control. The parser can stop past the comma with no row dispatch and E can already have discharged the selected demands. Need an actual author/cut leaving a final empty owed item, its publisher/writer and, for full dispatch, real successor input or a verified different dispatch path. Ordinary EOF and service do not supply one. [Q69 dispositions for producer rows 52, 54, 55 and 81](0098-flight-wire-constructors.explainer.md#q69-dispositions-for-producer-rows-52-54-55-and-81) · [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs) · [FlightRejectingXOwed.tla](../tree/l4/flight-wire/FlightRejectingXOwed.tla). |
| F40 | S16 · [0139](0139-flight-rejecting-x-induction.explainer.md), [0140](0140-flight-rejecting-x-receipt.explainer.md) | Open limit | Every-size receipt and settlement: source cases explain dense cells during E, partial delivery and late reads; finite configs cover only their owed cuts and schedules. Need certificate-backed publication/receipt, fairness for the actual host, complete-row dispatch, suffix/work termination, grants and all issued registrations. Q64 and Q65 rule out using this per-run result as pair equality. [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs) · [react-bug-q64-draft.md](../conformance/react-bug-q64-draft.md) · [react-bug-q65-draft.md](../conformance/react-bug-q65-draft.md). |
| F41 | S16 · [0277](0277-flight-rejecting-x-framing.explainer.md) | Existing scope | Arbitrary positive byte partitions are covered at the offset quotient for the three exact complete archived words. Keep singleton entry ends, within-interior stutters, finite consumption and archival offsets. Stopped/final-empty and general words, arbitrary producer grouping and host observations require different lifts. [FlightRejectingXFraming.tla](../tree/l4/flight-wire/FlightRejectingXFraming.tla) · [react-bug-q64-draft.md](../conformance/react-bug-q64-draft.md) · [react-bug-q65-draft.md](../conformance/react-bug-q65-draft.md). |
| F42 | S16 · [0278](0278-flight-rejecting-x-callbacks.explainer.md), [0288](0288-flight-rejecting-x-two-calls.explainer.md) | Open limit | Passive checkpoints: four archived demand schedules with two registrations, then a separate fixed two-calls-per-reader model with atomic offers and two registrations. Native runs queue J1/J2 and preserve designated FIFO; actual Node turn and checkpoint placement, exact generator-to-published prefix, intervening jobs, arbitrary registrations and reentrant E remain open. A mixed job witness or two-native same-offer witness gives abstract reachability only. [FlightRejectingXTwoCalls.tla](../tree/l4/flight-wire/FlightRejectingXTwoCalls.tla) · [flight-plan-9-post-completion.md](0090-flight.explainer.md#flight-audit-controls) · [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs). |
| F43 | S17 · [0142](0142-flight-ordinary-hints.explainer.md) | Open limit | Fixed ordinary hint flush and erasure profiles retain the order only under stated priority/acceptance and bounded size; establish no-hint author admissibility, actual regular word and both host executions, especially repeated capacity cuts, before generalized erasure. Dedup, late hints, additional shapes and new hint effects need separate coverage. [R-109](0090-flight.explainer.md#r-109) · [Hint demand bound](0143-flight-iterator-hints.explainer.md#q69-ruling-for-llps-01430144). |
| F44 | S17 · [0143](0143-flight-iterator-hints.explainer.md) | Open limit | Iterator hint erasure/re-split uses disjoint row namespaces, a positive byte partition and checked empty successor. Broad source transfer needs exact hint dispatch/dedup, regular re-split at matching schedule boundaries, demand and retention, full normal close and certified no-hint author. Other word families, arbitrary callbacks and final-empty dispatch are excluded. [R-109](0090-flight.explainer.md#r-109) · [Hint demand bound](0143-flight-iterator-hints.explainer.md#q69-ruling-for-llps-01430144) · [flight-plan-9-post-completion.md](0090-flight.explainer.md#flight-audit-controls). |
| F45 | S17 · [0144](0144-flight-generator-hints.explainer.md) | Open limit | Later hint admission needs request context of every resumed job (request-owned unit representation where enabled), pending-task test, dedup and close accounting. The afteryield control reaches a later job after flush and refutes a global hints-first extrapolation even at the byte bound. First-entry admission and Gap=2 evidence do not supply later context or dispatch. [R-109](0090-flight.explainer.md#r-109) · [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs). |
| F46 | S17 · [0144](0144-flight-generator-hints.explainer.md) | Deferred change | Whether INV-WIRE retains hint dispatch timing is explicitly undecided. With later request-context admission and close unestablished, preserve the current projection and leave timing acceptance open. [0144-flight-generator-hints.explainer.md](0144-flight-generator-hints.explainer.md) · [flight-wire-coverage-matrix.md](0093-flight-wire.explainer.md#wire-coverage-matrix). |
| F47 | S17 · [0145](0145-flight-iterator-scalar-return.explainer.md), [0146](0146-flight-publication-block.explainer.md) | Open limit | Scalar return, terminal service and minimal publication-block checks use exact writer/terminal pair shapes and flush boundaries. Extend only with proven full prefix admission, accepted writes, service and no stranded debt, including multi-block fragmentation and empty successors. Terminal-ready and surplus-ready remain separate. [R-109](0090-flight.explainer.md#r-109) · [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs). |
| F48 | S17 · [0147](0147-flight-iterator-record-return.explainer.md), [0148](0148-flight-iterator-long-text-return.explainer.md) | Open limit | Record and outlined text return checks retain their own writer closure, split layouts, arrival and demand bounds; leaf identities and return wrappers are owner-specific. Arbitrary record layout, text lengths and cuts, non-accepting pressure and same-author hint-erased whole-run realization are not implied by local split steps. [R-109](0090-flight.explainer.md#r-109) · [Q69 finite ruling for callbacks on successful record-yield returns](0154-flight-iterator-record-yields-long-text-return.explainer.md#q69-finite-ruling-for-callbacks-on-successful-record-yield-returns) · [Owed return bound](0152-flight-iterator-record-yields-scalar-return.explainer.md#q69-ruling-for-llps-01520154). |
| F49 | S18 · [0149](0149-flight-iterator-record-long-fields.explainer.md), [0150](0150-flight-iterator-record-yield.explainer.md), [0151](0151-flight-iterator-record-yields.explainer.md) | Open limit | Long fields and one/multiple record yields share publication-block and callback machinery only where exact writer and regular occurrence roles match. Arbitrary fields/ordinals, writer ordering, aliases, multi-block cuts, varied registration sets and callbacks, close and every-size delivery require matching source cases and checker bounds. [R-109](0090-flight.explainer.md#r-109) · [Long-field callback evidence](0149-flight-iterator-record-long-fields.explainer.md#q69-finite-ruling-for-callbacks-on-the-llp-0149-long-field-return) · [flight-record-yield-callback-evidence.md](0150-flight-iterator-record-yield.explainer.md#record-yield-callback-measurements) · [flight-wire-round-3-evidence.md](0093-flight-wire.explainer.md#flight-verification-runs). |
| F50 | S18 · [0254](0254-flight-demand-render.explainer.md), [0267](0267-flight-record-yield-render.explainer.md), [0269](0269-flight-text-yield-return-render.explainer.md) | Open limit | Demand/render transfer is at actual Flight callbacks and later serviced submission of the same frozen list to React. Retain submission order, selected renderer registrations, reserve/fast forms, pending terminal and EOF. The recorded 108 direct-text/72 record-yield runs and seven graphs are bounded. Arbitrary bytes, additional registrations, staging, reentrancy, render schedules and generalized Q61 need direct correspondence. [README.md](0254-flight-demand-render.explainer.md#renderer-measurements) · [replay.mjs](../conformance/flight/flight-demand-render/replay.mjs) · [R-095](0093-flight-wire.explainer.md#r-095). |
| F51 | S10–S18 · [0090](0090-flight.explainer.md), [0105](0105-schedule-reduction.explainer.md), [0167](0167-flight-dev-production-noninterference.explainer.md) | Deferred change | Q60 needs a violation-preserving map from all legal completing pairs for safety, or a separate preservation argument for fair noncompletion. Finite exhausting, passing larger examples, source prose, and reaching a guard do not provide that map. Q69 allows explicit checked-bound rulings; Q70 preserves their recorded bounds and the existing failure categories. Do not spend bounded credit on general equality. [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) · [Q70](0003-sources-and-rulings.explainer.md#q70-plan-9-landing) · [flight-wire-all-orders.md § q60-reduction-test](0090-flight.explainer.md#q60-reduction-test) · [plan-12-bound-audit.md](0004-conformance-and-verification.explainer.md#bound-audit). |
| F52 | S10 · [0093](0093-flight-wire.explainer.md) | Open limit | Fixed-graph and cyclic checks do not cover all legal decoder frame shapes. Reuse the branch-local source projection only with a matched owning writer and ordered prefix. New multi-cycle/cut cases need the actual wait migration, detach/rebind, handler ownership, external witness and closing observation, not just the final graph. [flight-wire-multicycle.md](0093-flight-wire.explainer.md#multi-cycle-controls) · [flight-wire-all-orders.md](0090-flight.explainer.md#wire-schedule-obligations). |
| F53 | S12 · [0096](0096-flight-wire-collections.explainer.md), [0247](0247-flight-mixed-collection-row-bound.explainer.md) | Deferred change | The proposed registered-home admission would exclude the same shared constructor when first published bare. That would change the allowed author domain. R-093 covers the two currently admitted pairs and cannot be replaced by the positive registered-home product. [flight-collection-row-boundary.md](0096-flight-wire-collections.explainer.md#collection-row-boundary) · [R-093](0096-flight-wire-collections.explainer.md#r-093). |
| F54 | S15 · [0130](0130-flight-repeatable-iterator.explainer.md), [0141](0141-flight-observation-service.explainer.md) | Deferred change | Q63 retains every serviced call in the designated program. Dropping surplus/late calls, comparing only the common fulfilled prefix or treating status, notification order or allocation as automatically erased would change the selected contract. Preserve the exact current R-105 dispositions while broader behavior is checked. [Decisions](0003-sources-and-rulings.explainer.md#q63) · [R-105](0090-flight.explainer.md#r-105). |
| F55 | S16 · [0278](0278-flight-rejecting-x-callbacks.explainer.md), [0288](0288-flight-rejecting-x-two-calls.explainer.md) | Open limit | For a future checked host lift, pair atomic byte offers with Node's actual checkpoint schedule, including externally queued jobs. Introduce explicit host-turn transitions in an isolated model only with source-backed placement. The present abstraction permits extra checkpoints and only logs the selected two observers, so its FIFO safety cannot prove host reachability. [FlightRejectingXTwoCalls.tla](../tree/l4/flight-wire/FlightRejectingXTwoCalls.tla) · [flight-plan-9-post-completion.md](0090-flight.explainer.md#flight-audit-controls). |
| F56 | S18 · [0254](0254-flight-demand-render.explainer.md), [0267](0267-flight-record-yield-render.explainer.md), [0269](0269-flight-text-yield-return-render.explainer.md) | Deferred change | Any move from exact serviced frozen-list replay to additional Q61 renderer read programs or a generic equivalence across pending or rejected submissions changes the claimed domain. Keep the existing R-095 admission and existing read syntax. Record missed registrations or submit-order faults as check requirements when a new program is proposed. [R-095](0093-flight-wire.explainer.md#r-095) · [README.md](0254-flight-demand-render.explainer.md#renderer-measurements). |
| F57 | S10 · [0093](0093-flight-wire.explainer.md#model) | Deferred change | Bind each wire observation word to its expected fixture and schedule before projection. The launcher passes the schedule to the producer process, then uses the returned word name to choose initial publications. It starts a `live-*` word with no publications and other words with slots 0, 1 and 2 published. It inserts a publication on the first fragment for an unpublished slot. An explicit word-to-fixture binding and a swapped-word negative control would change which inputs the launcher admits. Preserve the existing replay and evaluate that strengthening separately. [Wire launcher](../scripts/flight/values/wire.mjs) · [Wire observer](../harness/flight/flight-wire.mjs). |
| F58 | S14–S15 · [0117](0117-flight-mixed-collections.explainer.md), [0126](0126-flight-iterator-producer.explainer.md) | Mismatch · documentation | The named historical replays use the `f732f2ad70f3` source and artifact stamps from `d5a96215^`. The current dispatcher runs in the refreshed repository and its loader checks that tree's pin. Corrected the three support reproduction blocks to use the archived direct launchers for that evidence, retaining current commands for model checks. [Closed outline](0117-flight-mixed-collections.explainer.md#reproduction) · [Single shot](0126-flight-iterator-producer.explainer.md#reproduction) · [Iterator callbacks](0126-flight-iterator-producer.explainer.md#reproduction-and-results). |

### P5–P6 · Return, rendering, framing, streams and replies

In this section, **old** refers to historical React
`f732f2ad70f3334c7631b4cf7da413b0471521ea` and **current** refers to
the [React pin](../react.sha). **Client** and **Server** are the
React Flight client and server source files under the corresponding
`packages/react-client/src` and `packages/react-server/src` paths.
**NodeClient** and **NodeServer** are the webpack Node Flight bindings.
**NodeStream** is `packages/react-server/src/ReactServerStreamConfigNode.js`.

#### S19 · return certificates

01. **Open limit — scalar return family outside the fixed profiles.** LLP 0152 B1–B10 separates reservation/debit, submission, destination close, FIFO receipt and dispatch. `FlightIteratorReturn` `WriterWithDone`/`WriterBeforeDone` and `FlightReturnCertificate`/`FlightReturnDemand` `RTerminates`/`RetRefines` are the 982/2,445/4,241-state R-109 checks. The source outline/serialization and flush branches are Server:2049, 3468, 3504, 4732, 8148, 8211, 8261, 8357@old. Preserve the admitted scalar and ledger/hint restrictions. A generalized row-to-cell result needs a composed producer/transport/decoder check including submission and receipt as different events.
02. **Open limit — scalar split induction, image and liveness.** LLP 0152 B11–B14, `FlightReturnSplit{Certificate,Induction,Relation,Demand}` check `SReservation`, `SListenerLaw`, `SInd`, `SIndListenerLaw`, `SRel`, `RSRefines` and the configured RSM invariants in the R-108 profiles. Standalone `SFairSpec`/`SServiceSpec` variants have the exact high/low demand and omitted fairness controls in B14. Client:325, 785, 2664, 4096–4210@old distinguish first state-changing attachment, pending resolve listener and initialization via the writer. An every-size extension needs action/image preservation with that attachment distinction and service at the mapped guards.
03. **Open limit — record return split and authored graph scope.** LLP 0153 B10–B14, `FlightRecordReturn{Certificate,Demand,SplitCertificate,SplitInduction,SplitDemand,SplitRelation}`. R-109 records 3,132/5,744 certificate/demand states, 17,688 split certificate states, 89,266 step states and 18,180 relation states for the record profiles. B14’s standalone concrete record fairness profiles cover the stated demand and service. Server:4216–4226, 5038, 5250 and Client:2664, 4207@old bind definitions to the writer and writer to the terminal. Extend only after checking prefix registration, definition-before-use and source/attachment/service mapping. The admitted fresh flat record does not cover repeated, aliased, nested or cyclic values, general holders or delivery of callbacks.
04. **Open limit — concrete long-text split completion.** LLP 0154 B10–B11, `FlightRecordReturnSplitDemand` `QSMTerminates`, `QSMFair`, `QSMDrained`, `QSMTransport` have no `RetText` concrete temporal profile. R-109’s alternate split certificate (16,202 states) and induction (88,598 states), the alternate demand refinement and `record-return` text `STerminates`/`SDrained`/`text-split-relation` are the actual evidence. The script generates the concrete temporal cases from the record split at lines 525–538 and the text cases at lines 641–652. Server:4332, 6214, 7813 and Client:325, 3763, 4207@old give the text-definition and lazy terminal path. Proposed extension needs text concrete service/demand profiles and omitted-attachment/service controls, followed by an every-size argument only if sought.
05. **Existing ruling — long-text domain at the refreshed pin.** R-157, LLP 0327 and `scripts/flight/pin-refresh.mjs` record escaped JSON preservation for the long unpaired-surrogate author at current versus lossy raw-text emission in release 19.3.1. Server:4593 and :5306@current add the well-formed guard. Server:4332 and :5250@old describe the historical text route. Preserve LLP 0154’s long-text authored domain and this existing pin/release distinction. Any larger malformed-string domain needs its own checked semantics.

#### S20 · surplus, layout and live transfer

06. **Open limit — every-size surplus safety and reentrant callback service.** LLP 0155 B2–B10/B13, `FlightSurplusNext` and `FlightSurplusNextInduction` `SurplusInd`/`SafetyLaws`. R-109 gives 88,646 states each for one record item and up to three calls with record or text writer. Client:723, 785, 4096, 4176, 4207@old separates synchronous list wake, reserved extra loop and already closed fast path. Verify program-order availability, buffer roles, identity and returning reentrancy under P1–P6 before projecting to arbitrary programs, listener counts or attachment schedules.
07. **Open limit — composed surplus completion and split projections.** LLP 0155 B11–B18, `FlightSurplus{Yield,Return,RecordReturn,TextReturn}` and split/owed modules from P0. B12–B17 propose safety, split-image completion and fairness maps for plain/record/text/yield. B18 checks `ReturnOwnership`, `CompletedProgram`, `ExcludeMixedCompletion` for one item plus four owed calls with scalar, inline record, one-definition record and text return. The archived 95849cd9 replay in the owed-return runbook observes controller cases, while Client:4096–4230@old supplies source ordering. Preserve the fixed mixed-route witness. The larger result needs producer, controller and caller service maps that preserve owed sites jointly with transport drain.
08. **Open limit — latch-time wake witness for surplus.** LLP 0155 B7/B18. The mixed-route control exercises a pre-attached reserved surplus and a fourth call after the close loop. It does not place a new call inside that cell’s wake. Client:4143–4183, 4207@old writes the latch before wake and increments the close-loop write cursor before resolving the extra. For a concrete reentrant claim, add an observation of a call within the terminal or reserved-extra wake with its own fast-path result and subsequent loop completion. This is distinct from the Node import latch in item 23.
09. **Open limit — every-size live client refinement.** LLP 0176 B2–B5/B8/B11–B12. Historical client simulation uses the dispatched-word premise. Finite `FlightEntryTransportLive` `Transport`/`TransportSteps` exhaust 795/145 states (R-110). Keep the archived text-prefix and plain-return producer evidence separate from client simulation, reachability and liveness. Client:5859, 6188, 4096–4230@old supplies dispatch/controller boundaries. An extension needs a live-step checker over the actual client image with read-order, word/index and demand guards.
10. **Open limit — every-size producer-word/layout and transport relations.** LLP 0176 B6–B10, LLP 0178 B2/B4–B7, LLP 0179 B2–B6. Historical `PInv`/layout derivations and checked instances cover partition/owner/ID and prefix predicates at fixed widths. R-109 and R-110 do not generalize `LiveWord`, submitted row IDs, decoded rows, column width/`DefId` or live-count entry transport. Server:2049, 3468, 4216, 4332, 8001@old supplies item, writer and flush steps. A smaller witness must preserve submitted-ID order, each producer registration and the exact placement of the return definitions. Use separate counterexamples for zero-width record and the text definition path.
11. **Open limit — pinned actual producer/source transfer and byte slicing.** LLP 0155 B19 `FlightRecordYieldSlices` `SlicePrefix`/`ExcludeSliceWitness`; LLP 0176 B5/B8, LLP 0178 B7, LLP 0179 B6. The recorded byte slicing keeps the four B18 producer words and selected landmarks, including a 2,732-byte partial return body. Server:8001–8357, Client:6188–6339 and NodeClient:72–91@old distinguish submission, writable result, slices, dispatch and EOF. Transfer requires a producer/transport projection preserving word identity and independently sourced closure, read and dispatch histories. Fixed byte windows do not settle producer publication, all schedules, callback delivery or liveness.
12. **Deferred change — every-arrival-order credit.** R-108–R-110 retain exact Q69 checked profiles. LLP 0152–0155 and 0176–0179 all retain a Q62 limitation. The R-109 split/induction profiles and R-110 transport checks do not provide a Q60 bound. Keep the present acceptance requirement and treat any proposal to accept broader Round 3 credit from finite checks alone as a project decision under Q62/Q66/Q69. The current pin’s parser text comparison in item 25 does not supply that credit.

#### S21 · callbacks and renderer composition

13. **Existing ruling — quiescent renderer domain and continued service.** LLP 0111 B1–B5, `FlightQuiescentRender` `Observations` and `OwedRender`; Q54 archive at `de1068dc`, older abstract fixture at `3667f2af`. R-088 limits the render domain to fixed render inputs without history retention. ReactFiberThenable.js:122, ReactFiberThrow.js:257, ReactFiberWorkLoop.js:4916/5145 and ReactFiberCommitWork.js:1909@old ground use/retry/commit. Preserve Q61 and exact Q64 outcomes. The conditional renderer result leaves general producer/decoder schedule coverage and stream/error/cancellation/module/sideband composition open under LLP 0093/0162.
14. **Open limit — arbitrary evaluated-host composition.** LLP 0237 `FlightEvaluatedHost` is a two-call, three-element, 141-byte word (306 states each safety/liveness, 852 mounts). LLP 0248 `FlightPictureLazy` and `FlightEvaluatedHostBridge` add fixed lazy formats and 12 successful authors, with 24 public mounts and 24 matched probed traces on bridge provenance `94582d7c` (1,321 states each config). Server:2398, 4226, 4621, 7741; Client:1014, 1337, 2664, 3045@old. Model arbitrary nesting, multiple suspended targets/retries, key/slot and format contexts before crediting them. Client reads, broader host props/namespaces, active ledger and additional renderer inputs need distinct premises.
15. **Open limit — mixed-pair callback fixture bounds.** LLP 0253 `FlightMixedSitePairs` and `Selection`, `Order`, `Delivery`, `Complete`, `JobState` and the site-pair oracle exercise the exact two-site orders with registered peers and distinguish live callback sequence from appended native jobs. R-095/R-105 and LLP 0156/0157 record the successful programs. Client:325, 723, 785, 4176, 4207@old provide the registration/wake boundary. A violation-preserving reduction for longer observer lists and composed registration/adoption is still required.
16. **Open limit — fixed immutable-list and serviced callback regimes.** LLP 0270 `FlightServicedList`, 0275 `FlightServicedAlternate`, 0279 `FlightServicedMain` and LLPs 0160/0161. The archived production relay preserves explicit receipt, service and frame sampling for four exact list programs (31 positive runs), the two alternate schedules (216 distinct states each) and the main covered order/adoption schedules (14 single-shot plus 20 repeatable runs). Client:4199/4207/4176 and ReactFiberThenable.js:122@old. Broader callback interleavings, observer-list length, native adoption outside the prescribed registrations and other transport schedules require the original thenables, actual registration boundaries and service of jobs in the same run.
17. **Open limit — Blob/render stepwise conformance.** LLP 0271 B1–B4 `FlightBlobRender` and R-095 certify fixed successful serviced full-list profiles. The 54 production replays exercise the same captured families with pending and completed observations. Source boundaries include Server:4496 and Client:1014, 1337, 2664, 4176, 4207@old. A complete concrete step relation across registrations, Blob wait/wake, row receipt, C, EOF, native reactions and renderer retries remains open. Preserve values and allocations while mapping guarded steps and allowing hidden service only where justified.
18. **Open limit — joint demand/render/callback stepwise conformance.** LLP 0289 `FlightDemandCallbacks` zero/mixed configs (9,336/22,194 states) and 36 archived production replays at `04437cff` exercise joint completion for six cut witnesses. Client:325, 785, 1337, 4176, 4207 and ReactFiberThenable.js:122@old give attachment, settlement and renderer reads. Combined stepwise correspondence for broader writer/producer words, other demand/receipt schedules, registration interleavings, stopped consumption and original rejecting programs remains open. A successful relay or a check of the abstract conjunction does not bridge those programs.
19. **Existing ruling — retained rejecting renderer discrepancies.** Q64/Q65, R-088, R-095 and R-156 record the exact enrolled observation disagreements and successful conditional renderer correspondence. LLP 0111 B5, LLP 0166 Rulings, LLP 0289 Rulings and the original rejecting controls in the mixed-program evidence refer to them. The refreshed `scripts/flight/pin-refresh.mjs` preserves the selected disagreements on Node production. Preserve the existing allow-list scope. Any independent bridge needs pinned original submission, registration, read and primary commit for the rejecting programs.

#### S22 · scalar, Date–Blob and framing

20. **Open limit — scalar content reduction.** LLP 0165 B4/B6–B7 and LLP 0173 B10, `FlightScalarIndependence`/`FlightScalarIndependenceStep`, including configured wide/collapse controls. Preserve scalar equality/encoding classes and distinct symbol keys before removing contents, with completed agreement and family shape accounted for separately. Server:3454, 3572, 4732 and Client:3045, 3738@old give the relevant encoding/lookup cases. The finite step universe and fixed profiles do not yet discharge the wider source transfer or every-shape completion.
21. **Open limit — scalar caller, reserve, schedule, decoder and release reductions.** LLP 0169 B4–B5 `FlightScalarCallerCompose#CallerRefines`; LLP 0168 `FlightSymbolReserveRefine`, 0170 `FlightRefRelease`, 0171 `FlightScalarSchedule`, 0172 `FlightScalarDecodeCompose`. The local universes leave P1–P5, C1/C2/C4–C6, D1/P7/P8 and exact schedule embedding at `NF=1, NP=2` open where LLP 0173 B10 imports them. Server:951, 3454–3504, 3572, 4636, 5000–5031, 7733; Client:1337/2221/2357/2664/3738@old locate modeled statements. Establish preserving embeddings for live IDs, symbol equality, outstanding waits and queue/debt, then attach transport and source steps.
22. **Open limit — joined scalar F/G/H and four-field reduction.** LLP 0173 B4–B8/B10–B11, `FlightScalarRunJoin` and `FlightScalarRunWake`. The configured F/G joins cover fixed root/symbol/Promise shapes and distinct fairness groups. H at NF=4 and three keys exhausts all 81 inputs and checks `WaitCovered`, `WakeExact`, `ReleaseExact`, `RunAgrees` with the stated finite observations. Client:2221/2372/3738 and Server:7901/8001/8050/8148@old. A reduction must preserve Quiet/Done and supply forward padding to exactly four fields, with matching ID domain. The two-field join/schedule refinements and `EventuallyServed` do not extend to four fields from these checks.
23. **Open limit — concrete Node capacity-latch wake witness.** LLP 0173 B9. `FlightScalarRunWake.cfg` checks `NodeCapacity`/`WakeWitness` at NF=2, with exclusion control reaching import 1 backpressure, R reading skipped import 2, blocked root demand and drain wake. NodeStream:56, 67, 100, 195, 203, 211 and Server:8050/8148@old explain a directly written key longer than 1,365 UTF-16 units and the later buffered root. The model has neither byte lengths nor actual Writable results. A pinned concrete witness needs those inputs, pressure/drain, root pending subscription and final wake in one trace.
24. **Open limit — Date–Blob reductions and full pinned history.** LLP 0166 B2–B8, `FlightInlineDate{Compose,Step,Observe,Delivery}`. Checked delivery sizes are (1,2,2) and (2,1,2). B7 deletes unrelated work for a local completed-cell candidate, which can alter FIFO/accounting, and the B3 larger step embedding remains a candidate. At `e0dcdbed`, `check-flight-inline-date-source.mjs` executes supplied item/cell interfaces and `check-flight-inline-date-delivery.mjs` replays one item with two slots and controlled positive reads on old. Server:1993, :4496 and Client:1014, :1337 supply the charge/read/parse boundaries. Whole histories need an embedding preserving IDs, multi-slot multi-item interaction, debt and terminal demand; an item’s Blob may remain blocked after terminal settlement. Current launcher pin is different from those archives.
25. **Open limit — current pin/JavaScript framer relation.** LLP 0175 B1/B5 and `FlightLengthFrameStep#StepSquare`. Local `git show` comparison of the complete `processBinaryChunk` function through the next exported function boundary (excluding its declaration) yielded identical text SHA-256 `0ddff9c1dce09dc87a0b7075e402887c2df2b36d6c8440f6423c8fc41dce7973` at Client:6188@old and :6189@current, each using NodeClient:72–91. This verifies the loop text, not the outer dispatch helpers or a JavaScript-to-`Iter` refinement. An executable projection should compare saved ID/tag/length/state, buffered windows, consumed byte, and emitted dispatch at each pass, including a zero-length flush that reprocesses the successor byte.
26. **Open limit — general length-row step and run transfer.** LLP 0175 B2–B5, `StepSquare`/10 direct controls and `FlightLengthFrame` `RunFramed`/`RunComplete` for four two-row words with slices of 1–3 bytes. Client:6206–6339, 5461, 5992@old implement nibble folding, slice retention and buffer/dispatch. The affine/locality argument needs an explicit violation-preserving reduction under Q60, plus run composition including pending final empty rows. Definition-before-use, FIFO/stable slices/normal end, decode/revival and unrelated row kinds retain independent obligations under LLPs 0097, 0099 and 0100.

#### S23 · object streams, slots and cancellation

27. **Open limit — ordinary ready successors and development envelope.** LLP 0163 B6–B8, 0252 and 0263. `FlightObjectStream` (14 captures/56 replays), `FlightObjectStreamModels` (3,304 model states; 12 captures/48 replays) and `FlightObjectStreamDevelopment` (eight captures/48 replays per build) give the stated exact placements and production or B7 authors. Client:3980–4095@old distinguishes pending controller chain from wrapped DEV jobs and C registration from actual close. Larger owner trees/head positions, an arbitrary number of successors, DEV ready-model successors and exact internal debug/debt step correspondence remain open. LLP 0263’s hidden job conformance is public projection evidence.
28. **Open limit — same-holder and root-first Promise alias transfer.** LLP 0164 B2–B13 has no configured paired module. `MRQ/MRQD/MRQX/MRQXD/MRQXDE` evidence and source readings hold at their stated fixed captures, flags and partitions. Server:1699, 4732, 4997 and Client:1966, 2664, 3045@old ground dedupe and ID lookup. Check one task/ID/unit for each shared Promise, usable earlier registration, ledger unit and reference-set projection, full alias partition, all byte cuts and delivery/service before extending. Borrowed renderer work belongs to item 13/Q61 tracking.
29. **Open limit — empty direct text residual.** LLP 0291 `FlightObjectStreamEmptyText`, 24 captures and 96 replays including timing-on development, witnesses successor-first-byte dispatch for two suffixes and two Blob placements. Client:6272–6339 and 3980–4095@old. Retain the immediate/deferred read checkpoints. Other owners, including a production ready-model tail and the wider B7 contexts listed in LLP 0263, need a retained text item and correct service through terminal. Final empty at physical EOF is a separate framing case.
30. **Open limit — empty Uint8Array cuts and owned views.** LLP 0292 `FlightObjectStreamEmptyUint8` (221 states plus four completed-cut witnesses), archive `139ec0ce8` (24 successful C-followed replays). Client:5877–5886, 6272–6339@old. Archived live checkpoints observe the head read at comma/C, not an already pending second read. Nonfinal successor, earlier/later wakes, the second pending read and ready prefix/successor owned-view definitions from LLP 0263 need independent concrete traces. For owned definitions check initialization before model dispatch, correct definition identity and no additional stream effect.
31. **Open limit — partial slot and admitted Node prelude.** LLP 0273 `FlightPartialSlot` and R-103 preserve conditional receipt/EOF properties. NodeServer:438, Server:7991/8408/8472, Client:1539/6569@old give prelude/halt/EOF candidates. Supply an admitted exact author, which row gets fully written, an omitted reservation, prelude pull, normal EOF and both demand timings. A resumable interpretation also needs a continuation entry point and preservation of the original handles.
32. **Open limit — outcome/admission slot authors.** LLP 0282 `FlightOutcomeSlot` (3,330 distinct states and four exclusions), R-103. Server:1120–1127, 1699, 4621, 4997, 7741; Client:1966, 3045, 6569@old ground gate, reservations and retries. Weak accept/drop, ordinary/custom thenable outcomes, supplied-prefix EOF, multi-site alias classes and repeated contextual retries need authored occurrence-to-ID and runtime schedule evidence. LLP 0248’s successful lazy role contributes only its own already matched cases.
33. **Open limit — public reservation reachability.** LLP 0283 `FlightReservationService` (3,962 states; 13 controls), R-103 row 59. LLP 0093 B13 supplies the motivating same-array certificate and the captured definition-first word versus abstract reverse. Server:4226, 4621, 7741 and Client:2664@old are the reservation/retry/lookup boundary. Find a supported public author whose original reservation, winning address and successful retry actually realize the full certificate. Distinguish waiting for physical receipt from waiting for initialization.
34. **Existing ruling — consumed-prefix error vectors.** LLP 0281 `FlightObjectError`, archived `1898f5c1` driver in `dd0c8a86`, and R-094/R-104 compare the two completed serial programs. The early second read gets the ready second item while the late second read rejects after E clears the queue. Client:3980, 4259, 1539, 6569@old supplies error/closed guarding. Node v24.22.3 `internal/webstreams/readablestream` stores the error reference; repeated post-EOF rejection identity follows from native storage, with the archived predicate checking type/digest/message. Preserve the exact dispositions and evidence level.
35. **Open limit — general iterator application-error framing/service.** LLP 0284 `FlightIteratorApplicationError` reserved/unreserved profiles (19/15 states) and the `9e739783` fixture. Client:4096–4260 and :6569@old, LLP 0094 B2/B3. Other writers/frontiers/demand and every arrival-order comparison need complete producer words or a source-based framing argument with explicit bound. Keep reserved and unreserved vectors distinct.
36. **Open limit — exact cancel fulfillment result.** LLP 0286 `FlightObjectCancel#LocalDiscard` and `CompletedProgram` include undefined. The archived `3f7c2576` ordinary driver awaits cancel (tracked harness:155) and checks subsequent done without observing the returned value. Client:3980–4095@old creates the object ReadableStream without an underlying cancel callback. Local Node v24.22.3 `internal/webstreams/readablestream` :2328, :2491, :2837 supply close, queue reset and undefined. Existing model/source evidence supports the value; record it explicitly in a future replay if native-result conformance is sought.
37. **Open limit — effect-relative close cut for cancel.** LLP 0286 `FlightObjectCancel#TailAndEOF`/`ExcludeWitness`, 16 states and both modeled cut exclusions. Client:3980–4095 and NodeClient:79–91@old distinguish dispatch, local close and EOF. The archive sends tail release after submitting the preceding producer steps without an acknowledgement at the client effect, so it does not witness both effect-relative cuts. For matched runtime evidence log the actual close effect relative to the command and retain tail, EOF, cancel and final read.

#### S24 · client replies, invocation, form state and action results

38. **Existing ruling — finite ordinary, multipart and value-domain replies.** R-107, LLP 0294 `FlightOrdinaryReply` (20 states; four strings/eight decodes), LLP 0296 `FlightOrdinaryMultipart` (four states; one 19.3.1 production complete FormData record), LLP 0298 `FlightReplyValues` (21 states; 20 round trips across four builds). `ReactFlightReplyClient.js:201` and NodeServer:675@old give the complete-body API, separately from NodeServer:540/700 streaming ingestion. Pin replay provenance is `9f29778a`. Other argument domains, mixed constructor profiles, alternate bodies, partial/streamed arrivals and completion schedules require new evidence, with no transfer from these fixed bounds.
39. **Open limit — public webpack Node invocation and settlement correlation.** LLP 0295 `FlightServerActions` (1,183 states, five faults) issues three abstract slots with trusted resolved handlers and modeled effects/settlement. At both pins `ReactFlightActionServer.js:107–162` parses action selection and appends submitted FormData after bound args, and NodeServer exports this path alongside direct `decodeReply`. LLP 0300 replay invokes a selected local callable independently. Witness selection, request-to-slot and invocation-to-result association for actual overlapping equal requests, with permissions and normal delivery; extend to failures/cancel/retry only with a separate model/decision.
40. **Open limit — public Node result leg tied to the designated invocation.** LLP 0300 `FlightActionResult` `Receipt`/`CompletionAfterEOF`/`CompletedProjection`/`EventuallyObserved`/`OneByteSteps`, 344 states/seven controls. The Round 4 action-result runner at `9f29778a` gives eight captures/16 replays and starts after selection with empty manifests. NodeClient:72–94 and NodeServer:166@old (`renderToPipeableStream`) are the public result path. Join this leg to the original Node invocation and retain request/result identity before crediting invocation-to-result behavior. R-107 already covers the standalone bounded result projection.
41. **Mismatch · documentation — fixed abstract lengths versus fresh pinned development result words.** LLP 0300, `tree/l4/flight-action-result/FlightActionResult.tla` :18–21 fixes 73/67 for pin-dev pear/ready. The recorded archive reruns at unchanged bundle hashes report 72 or 73 and 68 or 69, respectively. `scripts/flight/replies/action-result.mjs` :54–57 logs fresh byte counts and digests. Client:6188 & NodeClient:79@old consume actual bytes, while DEV timing emission is serialized by Server:7498@old. LLP 0300 now calls the fixed lengths historical profile inputs. R-107 already limits credit to ordered result observations. Preserve the model and its independent passing projection. A proposed acceptance extension needs a length-indexed model and map from observed slices/EOF, or a Q60 violation-preserving cutoff that credits every admitted length, including the interior pear UTF-8 cuts.
42. **Open limit — pre-hydration public forms and destination state.** LLP 0297 `FormProgressiveEnhancement` (3,600 states, 12 faults) covers two distinct keys, one success per form, two user-data choices and four destination variants, assuming a resolved action. ReactFizzHooks.js:670/689 and ReactFlightActionServer.js:107/163@old/current supply key/signature and postback decode. The local React `ReactFlightDOMForm-test.js` at :146, :453, :673, :766, :871@old/current witnesses plain action before hydration, state reuse, signature mismatch and permalink/navigation in Browser/Edge. The repo indexes `Docs useActionState#useactionstate` and the historical fixtures in [form evidence](../conformance/docs-index.md#form-progressive-enhancement-evidence). The open runtime bridge is a real React-produced Q18-compatible form submission before hydration, selection of its action, and an observation of the destination render and independent form.
43. **Deferred change — bundler-specific form manifest resolution.** Q18/Q73 and R-107 bound the Node correspondence target. LLP 0295/0297 and the cross-binding React form tests do not authorize widening it. A trusted resolved callable is sufficient for the current finite abstract checks and does not manifest-resolve a public form. Keep binding-specific integration outside the existing contract and seek approval for any explicit expansion.

### P7 · Host platforms, React APIs and library contracts

React source evidence here uses `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
unless a historical revision is named. Bare reconciler filenames are
under `packages/react-reconciler/src/`. DOM event files are under
`packages/react-dom-bindings/src/events/`. React Native source refers to
`f10676275fa7b6e0c56632e6b0fe6742b1887c09`. **G** refers to the checked-in
fixtures and reports validated by the P7 gate at `9adfb216`.

| ID / LLP | Obligation | Disposition | Pinned source, model, replay or ruling evidence | Outstanding proposal or evidence needed |
| --- | --- | --- | --- | --- |
| S25-01 / 0301 B1–B3 | Persistence draft to immutable revision and publication | Open limit | RN `uimanager/UIManager.cpp:195–222` and `mounting/ShadowTree.cpp:337–491` under `ReactCommon/react/renderer`; React `react-native-renderer/src/ReactFiberConfigFabric.js` child set and `completeRoot`; `FabricSurface` draft and whole-publication predicates; R-111. Fantom sees finished two-child, reversal, empty snapshots. | Relate discarded, interrupted and retrying mixed React/native drafts and hidden/nested descendants to sealed revisions. Observe both sides of the handoff and prepublication snapshot identity. |
| S25-02 / 0302 B1–B3 | Coalesced offers, obsolete offers and pulled-but-unapplied transactions | Open limit | RN `MountingCoordinator.cpp:39–101,185–196`; `OfferedRevision`, `OrderedMount`, caller and R-111. Fantom scripts and LLP 0302 supply one offer/pull/mount per committed observation; 20 identical cases across React pins and 24 positive/24 negative checks per pin. | Instrument offer, pull, base, pending and application independently. Drive reordered and coalesced offers and delay application under ordered-host premise. |
| S25-03 / 0302 B2–B3 | Native diff correctness and intermediate mounting | Open limit | RN `Differentiator.cpp:1617`, `MountingCoordinator.cpp:94`, `RCTMountingManager.mm:266` and Android `FabricUIManagerBinding.cpp:674,737–761`; `FabricSurface!MountedSnapshot` assigns the target projection; R-111. | Relate per-platform mutations, flattening, layout and intermediate views to the ordered transaction; use nested trees and retained identities. |
| S25-04 / 0301–0302 | Larger and independent surfaces, revision-branch and override paths | Deferred change | RN `ShadowTree.cpp:337–491`, `MountingCoordinator.cpp:78–196` and `ReactNativeFeatureFlagsDefaults.h:116–122`; R-111 limits one ordinary surface and no override. | Additional surfaces, revision-branch and override evidence, or a reduction preserving observations; no cutoff inferred from named profiles. |
| S25-05 / 0303 B2–B3 | Unpublished reset feeds a later nonempty patch omitting the key | Existing ruling | RN `UIManager.cpp:124–179`, `DynamicPropsUtilities.cpp:12–37`; `FabricProp!CandidateValues`, `PublishOrDiscard`; R-112 corrects empty-vs-nonempty raw patch. Fantom sees mounted blue during abandoned reset then the reset after an unrelated nonempty patch. | Preserve the three-way holder/candidate/committed distinction; the holder is inferred from later effects. |
| S25-06 / 0303 B1–B3 | Empty patch, write during candidate, multi-key and native failures | Open limit | RN `UIManager.cpp:124–179,462–511` patches holder and conditionally clones/commits; `FabricProp` has one scalar and one candidate; R-112. | Observe holder and candidate independently for empty versus unrelated patch, interleaved imperative writes, detached/stale nodes, native commit retry/failure and multiple keys/families with defaults. |
| S25-07 / 0304 B1–B3 | Native category priority escape and actual React lane | Existing ruling | Isolated runtime fault in `ReactFiberConfigFabric.js` `resolveUpdatePriority` at current pin changes continuous to default. `4c925173` records Fantom rejecting second fixed-policy lane in both modes, with legacy pair and other fixtures passing. `FabricEvents!PriorityUpdate` and `FabricEventLaneCaller!RequestAdmission`; R-113. The injected fault confirms sensitivity of the exact fixture. | Preserve observable per-callback lane and ambient priority; promotion to a real React issue requires an unmodified reproduction. |
| S25-08 / 0304–0305 B1–B2 | Event input eligibility and composition into broader scheduling | Open limit | RN `EventQueueProcessor.cpp:29–125`, `UIManagerBinding.cpp:127–182`; React `ReactFabricEventEmitter.js:18–61`, `ReactFiberWorkLoop.js` `requestUpdateLane`; R-113 and `FabricEvents` fixed/legacy cases. | Observe lost targets, missing and canceled payloads, ambient overrides, throwing or reentrant handlers, unmodeled legacy categories, additional listeners/plugins and transition/render-phase/out-of-callback lane paths separately. Prove ordinary/unique queue handoff to lane selection. |
| S25-09 / 0305 B3–B4 | Detached drain and service under arrivals | Open limit | RN `EventQueue.cpp:59–105` detaches the queue and orders state flush before events; `FabricEventQueue!DrainDetachedBatch` and zero-budget caller; R-114. Fantom observes unique replacement and kind barrier, while arrival during drainage is model-only. | Observe batch extraction, during-callback enqueue and following beat; cover longer words, overlapping beats, cancellation or exceptions during a detached drain, state pipe and accepted-event delivery under justified service assumptions. |
| S25-10 / 0304–0305 and coverage | Renderer event systems and credited extent | Existing ruling | Q17/Q55 and R-126 credit Fabric R-113/114 and DOM R-115–119. `tree/l5/api-coverage/react-api-coverage.md` renderer mappings. | Keep broader event paths outside that credit pending their own replay and source relationship. |
| S26-01 / 0306 B1–B4 | Listener registration topology and source-derived eligibility | Open limit | `DOMPluginEventSystem.js:346–460` guarded attachment; root/portal entry points in the DOM event source index; `DOMListeners`, R-115; 21 projected registrations and duplicate-document control in G. | Derive direct-target eligibility by element/kind; observe duplicate same-target invocation, document/container variants, unmount, listener order/identity/options and full kind matrix. |
| S26-02 / 0307 B1–B2 | Tracked input histories and Change extraction | Open limit | `DOMPluginEventSystem.js:102–175`, `plugins/ChangeEventPlugin.js:271–333`, `client/inputValueTracking.js`; `DOMPlugins!ChangeOnBubble`, R-116; seven-delivery fixture checks synthetic capture on native bubble. | Derive tracker flags from concrete edits and listener state, cover control types, fallback and emulated changes. Preserve typed order and both managed phases in a larger trace. |
| S26-03 / 0307 | Selection, before-input/composition, enter/leave, form action and simple-event breadth | Deferred change | `DOMPluginEventSystem.js:102–175` polyfill gates and `plugins/{SimpleEventPlugin,SelectEventPlugin,BeforeInputEventPlugin,EnterLeaveEventPlugin,FormActionEventPlugin}.js`; R-116, R-126. | Each plugin needs its own inputs, extraction/ordering oracle and pinned witnesses. |
| S26-04 / 0308 B1–B2 | General physical/logical routing and cross-root dispatch | Open limit | `DOMPluginEventSystem.js:589` container match, portal suppression and bridge; `DOMDispatchContract` uses supplied paths; R-117 and 15 G traces for plain/portal/nested/sibling/direct, three stop modes. `9f6079bb` uses configured sibling label. | Derive route from real Fiber/native paths, including trees beyond the fixture, different documents and portal nesting. Carry wrapper entry and empty-queue cases through to final delivery. |
| S26-05 / 0308 B2–B3 | Same-instance stop, handler failure and reentrant dispatch | Open limit | `DOMPluginEventSystem.js:266` checks logical-instance boundary before inspecting the stop bit; `SyntheticEvent.js:31–140`; `Stops`, `PhaseOrder` and `EventLifetime`; R-117. `ae9c56ea` checks original target by DOM object identity and currentTarget cleared. | Model multiple handlers per logical instance, native immediate stop and interleaved extractions; capture thrown handlers, error reporting and retained event identity. |
| S26-06 / 0309 B1 | Priority tables, wrapper restoration and override | Open limit | `ReactDOMEventListener.js:94–235,312–433`, `client/ReactDOMUpdatePriority.js:35`, `ReactFiberWorkLoop.js` lane selection; `DOMEventPriority` admitted alphabets; R-118. | Verify other kinds, nested wrappers, ambient priority restoration after throwing/reentrant calls and explicit/transition scopes. |
| S26-07 / 0309 B2–B3 | Cross-root flush and complete scheduler/restore correspondence | Open limit | `ReactDOMUpdateBatching.js:27–64`, `ReactFiberRootScheduler.js:165,310,620`; explicit modeled checkpoints, controlled exit and deferred selection; R-118 and G. Pinned replay has lane probe; release observes commit order. | Obtain roots/lanes and restore timing at each real opportunity, then prove scheduled flushes implement the model and justify eventual service. |
| S26-08 / 0310 B1–B3 | Hydration commitment-to-notification interval and replay service | Open limit | `ReactDOMEventReplaying.js:386–515,572–599`, `ReactFiberConfigDOM.js` hydration completion hooks; `DOMHydrationEvents` separates `Hydrate`, `Notify`, `Replay`; R-119. `46614d77` adds same-Scheduler callback before teardown of blocked cases. | Probe real commit and notification independently; test an input between them and prove actual rescheduling and delivery or stutter. A Scheduler turn is an opportunity, not a direct observation of Notify. |
| S26-09 / 0310 | Extra blockers, roots/containers and event replay families | Open limit | `ReactDOMEventListener.js` blocked dispatch, `ReactDOMEventReplaying.js:228,386,572`; R-119 gives one retained Suspense target, one container, click/mouse with fresh event identities. | Cover summed container lists, repeated native identities, blocked portal or replaced markup, second blocker, explicit hydration targets, focus/pointer/form queues. |
| S26-10 / renderer API map | Portal constructor validation and FB imperative event APIs | Deferred change | `tree/l5/api-coverage/renderer-api-coverage.md` and R-139; DOM `ReactDOMRoot.js`, `ReactDOMClientFB.js`, event handle/priority entries. | Separate API contracts for createPortal/container validation, explicit FB priority and event handle registration/disposal. |
| S27-01 / 0311 B1–B2/B6 | General queue scan, changing props and rebase domain | Open limit | `ReactFiberClassUpdateQueue.js:487–688`, `ReactIncrementalUpdates-test.js` class rebase; `ClassQueue` fixed-props merge/replace/append/force/capture projection; R-130. | Prove prefix/suffix and replay fold across general payloads, actual props histories and recursive scheduling, or introduce broader bounds. Validate force reapplication after skip and absent-callback histories. |
| S27-02 / 0311 B3, 0314 B4 | Callback ID order through publication/layout | Deferred change · model coverage gap | `ReactFiberClassUpdateQueue.js:755` clears pending then iterates in array order. LLP 0314 B4 records a publish reversal passing `ClassQueue.alt`, `ClassQueueCaller`, `ClassReconciler`. `CallbackPlan` is upstream of the mutation, `CallbackDelivery` compares sets, `ClassLayout` logs positions. Exact queue/composition replay has multi-callback words. | Carry an independent expected ID word from selection through delivery; add ordered multi-ID caller and reversal control at commit, retain exact observed callback order. |
| S27-03 / 0311 B3/B5 | Hidden callbacks and eventual publication/layout | Open limit | `ReactFiberClassUpdateQueue.js:739,755`, `ReactFiberCommitEffects.js:517–584`; R-130; blocking publication with retained suffix passes alternate safety but fails caller enabledness, per LLP 0311. | Model hide/reveal deferral and callback ownership; prove eligible work gets commit and layout service with a separate scheduler premise. |
| S27-04 / 0312 B1–B2 | Lifecycle input/authorship and mixed queue composition | Open limit | `ReactFiberClassComponent.js:839,915,1063` preparation and veto; `ClassLifecycle` one payload per attempt; R-131 and six G lifecycle words. | Relate prep/derived state and should-update decisions to real props/context/queue inputs under mixed replicas and priority, with actual callback invocation traces. |
| S27-05 / 0312 B2/B4 | Veto preserves visible host while updating instance and servicing callback | Existing ruling | `ReactFiberClassComponent.js` update-path field publication and `ReactFiberCommitEffects.js:517`; R-131 records the wrong modeled host-publication event and correction. Fixture sees updated instance with prior host on callback. | Keep logical instance and host events distinct when generalizing. |
| S27-06 / 0312 B6 | Required legacy update occurrence | Deferred change · model coverage gap | `ReactFiberClassComponent.js` legacy receive/update gates and modern lifecycle suppression; `ClassLifecycle!LegacyCallbacks` permits absent update events. LLP 0312 B6 and isolated removal of both events preserved primary and caller invariants. | Specify per-branch required occurrence, order and suppression including first mount versus update, state vs props/context changes, and React feature lanes. |
| S27-07 / 0312 B3 | Snapshot provenance and required phase events | Deferred change · model coverage gap | `ReactFiberCommitEffects.js:634` calls snapshot with previous props/state and later supplies stored result; `EffectOrder` checks equal recorded payload and order conditional on occurrence. Constant snapshot passed primary and caller; altered runtime snapshot rejected in six-word replay (R-131 and LLP 0312 B3). | Freeze independent old publication, validate user snapshot data projection and mandatory snapshot/didUpdate under trigger guards; keep pre-mutation host and callback-after-lifecycle distinct. |
| S27-08 / 0312 B5–B7 | Follow-up service and additional lifecycle topologies | Open limit | `ReactCompositeComponent-test.js` render-phase setState warning, `ReactIncrementalUpdates-test.js` callbacks enqueued by callback wait until later commit; `FollowUp` and named caller; R-131. | Relate admission/priority/service and commit order for several follow-ups and prove request provenance; add StrictMode, hidden lifecycles and throwing phases with error-boundary premise (LLP 0023). |
| S27-09 / 0313 | Nonenumerable own-key comparison asymmetry | Open limit · observed edge | `shared/shallowEqual.js:18–48` compares enumerable key-list lengths then `hasOwnProperty` and values on right. LLP 0313 B1 reports no render for `{x:1}` to object with enumerable `y` and hidden `x`, render in reverse, pin/release both modes and hosts. `ClassShallow` projected key sets omit the distinction; R-132. LLP 0313 limits its model to the projected enumerable record domain. | Extend asymmetric observation or explicitly constrain each proof to stable data records with all own string props enumerable. Add permanent regression fixture and independently test getters/proxy/identity/type gates when claimed. |
| S27-10 / 0314 B1–B3 | Joined class/root publication and independent acknowledgment | Open limit | `ClassReconciler!AcknowledgedFrame,RepreparedFrame,WholeFrame`; G all-callback fixture derives applied IDs from callbacks; internal root acknowledgments and normalized layout logs lack independent React probe. R-133 records separate historical guard correction. | Map actual instance state, host mutation, current root and callback-free ID selection independently; extend to mount/unmount, other children, commits across roots and passive work. |
| S27-11 / 0314 B2/B5 | Recursive submission allowed after seal in historical model | Existing ruling | R-133 records two-request `RepreparedFrame` failure and phase-guard fix, with reintroduced late-write mutant. React class source `ReactFiberClassUpdateQueue.js:487–688` describes same-scan append. | Preserve the cutoff relation and caller interruption; an equivalence proof still owes handling arbitrary interleavings. |
| S28-01 / 0315 B1–B3 | Arbitrary array traversal and public Children inputs | Open limit | `react/src/ReactChildren.js:155–360` `mapIntoArray`, count/forEach/toArray/only; `ChildrenTraversal` and R-134. `9adfb216` restores `empty` as configured name; fixture is top-level null. | Prove ordered recursion over all admitted finite arrays and special empty values; add direct undefined, Fragment to only, iterable/lazy/thenable completion and rejection branches. |
| S28-02 / 0315, 0325 | Faithful generated keys and path identity | Open limit | `ReactChildren.js` `escape`, `escapeUserProvidedKey`, `getElementKey`, `cloneAndReplaceKey`; `ChildrenContract`, `ChildrenMapping`; R-134/R-146. Replay grammar is only simple lowercase explicit keys and single-digit indexes; key-path negative control removes a nested segment. | Represent explicit empty key separately from absence, encode escaping for delimiters and base-36 indices, prove disjointness and round-trip validity; distinguish runtime element keys from abstract visit/non-element paths. |
| S28-03 / 0325 B1–B4 | Mapper replacement and multiple occurrences | Open limit | `ReactChildren.js:195–258` composes original and callback-result paths and recurses returned arrays; R-146 four replay shapes, four mutants, one callback occurrence per word. | Prove ordered flattening and no path collisions across several source occurrences, nested returned arrays and key changes. Record element ref/identity and state continuity separately. |
| S28-04 / 0316 B1–B3 | Refed grouping and absent vs explicit empty key | Open limit | `ReactChildFiber.js:1851–1859`; `FragmentNormalization`, R-135 and four unrefed runtime pairs. Refed branch, including defined null ref, currently reaches the model only; the key sentinel is empty string. | Exercise defined and null ref and explicit empty key with retained-instance/descendant probes; preserve the guard and identity mapping. |
| S28-05 / 0316 B2, 0315/0325 | Rewriting wrappers without changing descendant lifetime | Open limit | `ReactChildFiber.js` top-level unwrap and keyed sibling reconciliation; LLP 0025 `ChildReconcileContract` consumes one outer descriptor in `FragmentNormalization`; R-135. | Map retained outer identities to descendant state both directions, covering mixed sibling order, type/key changes, nested group depths and render/discard history. |
| S28-06 / 0324 B1–B3 | Active Fragment listener cleanup on full unmount | Open limit | `ReactFiberFragmentInstance.js:62`, DOM host `ReactFiberConfigDOM.js:3924–3938`; `FragmentListeners!LiveAttachment` models unmount, caller unmounts after once consumption (R-145). The isolated JSDOM observation below uses a live normal registration and two retained nodes. Both pinned and release dev/prod clear the ref and retain only the pre-unmount call. | Promote the scratch evidence to a permanent caller/replay with an explicit late-dispatch control. Preserve separate observations for live child deletion, explicit removal and whole Fragment unmount. [LLP 0324](0324-dom-fragment-listeners.explainer.md#rulings) records the targeted result. |
| S28-07 / 0324 B1–B2 | Props/options, multiple listeners and Fragment host topology | Open limit | `ReactFiberConfigDOM.js:3046,3894–3960`, `ReactDOMFragmentRefs-test.js` “adds an event listener to a newly added child”; single normal/once listener and direct dispatch in R-145. | Validate multiple callbacks/type/capture combinations, abort registration, nested host targets, native/reentrant propagation and once cleanup under those cases. |
| S28-08 / 0324 and renderer map | Other Fragment operations | Deferred change | `ReactFiberConfigDOM.js` `FragmentInstance` implementations and intersection cleanup; R-145 credits ref and listener word. | Add independent cases and contracts for focus, visibility, measurement, observer and portal behaviors if these operations enter scope. |
| S28-09 / 0317 B1 | Memo dependency arity/presence and hook cache lifetime | Open limit | `ReactFiberHooks.js:455` `areHookInputsEqual` (dev length diagnostic, compared prefix), updateMemo/updateCallback; R-136 equal arity when both lists are present. | Cover invalid changing arity/presence separately from ordinary omission; observe StrictMode invocation counts, hot reload and discarded/suspended cache lifetime. |
| S28-10 / 0317 B2–B3 | Memo component work source and comparator effects | Open limit | `ReactFiberBeginWork.js:478` scheduled work/context, ref and compare gates; `Memoization!ComponentDecision` and R-136. Fixture's work case combines dispatch and root update with no independent work-lane observation. | Separate local work, context, ref and parent props; capture comparator invocation order/side effects and retention across overlapping attempts. Require functional equivalence independently of optimization. |
| S28-11 / 0326 B1 | Static JSX singleton array projection | Existing ruling | `react/src/jsx/ReactJSXElement.js` static JSX path; R-155 corrects earlier flattened observation and adds brand and array shape to replay and invariant. R-147 bounds fields and cases. | Preserve same observation in historical archive and current-pinned builds; arity beyond singleton remains open. |
| S28-12 / 0326 B1–B3 | Constructor rewrite and brand/JS inputs | Open limit | `ReactJSXElement.js:291,610,770,897`; `ElementRecord` R-147/R-155. Public client replay covers ordinary fields, brand, one child and dev diagnostics for spread fixture. | Derive equivalence across JSX/create/clone inputs with override and spread order, coercion, defaults, special keys, descriptors, multiple children, server dispatcher, invalid-elements and warning/identity observations. Brand equality alone cannot establish authenticity. |
| S29-01 / 0318 B1/B4 | Effect Event cancel-to-publication correspondence and eventual service | Open limit | `ReactFiberHooks.js:2809–2843`, `ReactFiberCommitWork.js` event update in commit; `EffectEventCaller` cancels one attempt; R-137 replay holds a descendant and completes that update, observing body from insertion onward. | Add live discarded candidate branch with both retained wrappers, then prove publication progress only under explicit render/commit service assumptions. |
| S29-02 / 0318 B2–B3 | Multiple Effect Events, Activity and escaped references | Open limit | Same hook source plus reconciler commit and Activity; `4ef5bb8b` checks every render-call rejection in the word; R-137 one mounted hook, new wrapper token and shared implementation. | Prove ownership per hook/lifetime, invocation context, stable function-body mapping and boundaries through hide/reveal and unmount. |
| S29-03 / 0319 B1–B4 | Full ID correspondence and uniqueness domain | Open limit | `ReactFiberHooks.js:3584–3624`, `react-server/src/ReactFizzHooks.js:803`, tree-context/ID helpers; `UseId` tuple equality and R-140 two fixture shapes. | Map real server/client tree paths and occurrence/index counters, long encodings, hydration mismatches and other dispatchers; state the namespace/prefix and root-identity premise before claiming uniqueness. |
| S29-04 / 0320 B1–B3 | Outer act scope availability versus asynchronous drain progress | Open limit | `react/src/ReactAct.js:29,269`; `ActQueue` no fairness and `ActQueueCaller` fixed nested awaited scope; R-141 replay three effects in dev. | Map callbacks, continuations and resumed work to abstract jobs. Derive fairness/service with task and microtask boundaries, and a settlement premise for awaited scope. |
| S29-05 / 0320 B1–B2 | act overlaps, rejection, diagnostics and suspended continuations | Open limit | `ReactAct.js` scope depth checks, error aggregation and suspension-aware flush; R-141 leaves these open, production omits entry. | Add separate failure/return/continuation traces including queue recovery and duplicate calls, without changing the successful-job abstraction. |
| S29-06 / 0321 B1–B3 | Profiler timing attribution and callback service | Open limit | `ReactFiberCommitEffects.js:933–1020` and `ReactProfilerTimer.js`; R-142 and `21977929` actual published callback check. Two ordinary commits; production only passive work. | Observe nested timers, interrupted attempts, nested-update phase, optional callback fields and service ordering with independent time bases. Commit availability alone cannot guarantee callback delivery. |
| S29-07 / 0322 B1–B4 | Shared compiler cache and authored pairing premises | Open limit | `ReactFiberHooks.js:1210` copy/sharing policy; `CompilerCache` mounted shared alternate uses partial visits; R-143 replay covers only actual copy-on-write dispatcher. | Pin an actual sharing-enabled build and compare pre-mount versus mounted suspension. Derive fixed call order, arity, dependency completeness and paired writes from generated code before inferring equivalence. Dynamic size/hot reload need separate cases. |
| S29-08 / 0322 and package map | Compiler transform, diagnostics, compatibility and tooling | Deferred change | R-121/R-148; compiler workspace/package entries and source fixtures versus `react/compiler-runtime` useMemoCache model. | Independent observables for compiled program equivalence, diagnostic output, pre-native helper and tooling scope. |
| S29-09 / 0323 B2 | Old capture exactness | Deferred change · model coverage gap | DOM host `ReactFiberConfigDOM.js:2181` view-transition update boundary; `PublishedCapture` checks destination/types but never exact `before`; `CallbackPhase` uses emptiness. A scratch primary control substitutes a wrong nonempty prior value yet passes primary, alternate and caller. Runtime `observe.mjs` and matcher sample and check exact before/after. R-144. | Retain a separate sealed pre-mutation host field and compare exact old capture; add old-value negative replay and a nonempty-to-different-nonempty case. |
| S29-10 / 0323 B3 | Enter/exit occurrence, host timing and scheduler progress | Open limit | `ReactFiberCommitViewTransitions.js`, host transition lifecycle, `CallbackPhase` constrains only reported callback; R-144 mocked host work resolves, replay waits for both callbacks. | Check required callback occurrence under explicit successful transition premise, suppression/skip/error cases, nested capture, CSS/animation and overlap; model delivery service separately. |
| S29-11 / 0323 B4–B5 | Valid no-work gesture and strength of standalone property | Deferred change · model coverage gap | `react/src/ReactStartTransition.js:120–185`; current fixture observes one scope call and no new capture for `{currentTime:0}`; R-144. Scratch control rejects valid supported gestures but satisfies primary/alternate; caller rejects it on `CallerOutcome`. The caller and replay already cover one word. | Tie the action's validity input to the exact output if standalone credit is desired; preserve distinct scope-entry guard and returned cancellation observation. |
| S29-12 / 0323 B4 and LLP 0013 | Workful gesture timeline and animation-driven cancellation | Open limit | `ReactStartTransition.js:120–185`, DOM host `ReactFiberConfigDOM.js:2614`; R-127/LLP 0013 check a separate gesture lane admission profile, R-144 no-work entry. | Relate timeline state and scheduled lane to commits, animation, cleanup and cancel ordering under a real host. The no-work provider does not exercise timeline progression. |
| S30-01 / 0328 B1–B3 | Hook ownership, registration/event ordering and root provenance | Open limit | `react-devtools-shared/src/hook.js:208–319` publishes mutable registries, accepts arbitrary keys via `getFiberRoots`; `DevToolsHook` assumes admitted registered IDs and projects completed operations; R-159. | Establish ownership across extension and consumers, root/fiber token provenance, behavior at synchronous registration listeners, exception and reentrant handler boundaries. Compare relevant React outputs with and without instrumentation if claiming transparency. |
| S30-02 / 0328 B2–B5 | Reconciler callback schedule, priorities and complete invocation | Open limit | `ReactFiberDevToolsHook.js` and `ReactFiberWorkLoop.js` passive completion; `DevToolsHookTrace` accepts four supplied 16-row fixture words, with mode-specific assertions outside TLA. See P7 DevTools log. R-159; R-129 gives finite-word credit. | General oracle for interleaved roots, priority/capture, eligibility and effect/deletion scheduling; derive callback availability and service independently of the hook's receive steps. |
| S30-03 / 0328 B2–B5 | Post-commit after host-child deletion without passive user effect | Existing ruling | R-160 MODEL-ERROR in initial expected word. `ReactFiberFlags.js:122` includes ChildDeletion; `ReactFiberWorkLoop.js:4874` notifies after passive flush. P7 isolated deletion control rejects loss; actual a/c sequence includes unmount, commit and post-commit. | Preserve both attached and unattached cases and destination preservation; broaden passive schedules under a separate correspondence. |
| S30-04 / 0328 plus scope note | Real backends and frontend/transport | Deferred change | Q57 optional add-on; `react-devtools-shared/src/attachRenderer.js:29`, `src/backend/index.js`, backend Fiber/Flight/legacy branches; R-159 injects recording attachment. Plan 15 has no core dependency. | Separate late backend connection/initial operations, supported-version routing, real Fiber/Flight/legacy diffing, profiler data, console/settings/listener/bridge/front-end behavior and deployments. |
| S30-05 / 0328 B4–B5 | Rewrite correspondence and unbounded verification | Open limit | `DevToolsHookCaller!CallerAvailability`, `DevToolsHookTrace!Replay` compare delivered calls and projection; `hook.js:208–319` exposes registry point-in-time changes; R-159 finite only. | Provide stable identity mapping and match every observable point including reentry if admitted; supply library call specification and parameterized induction for renderer/root/token counts and histories. |
| S31-01 / 0329 B1–B2 | Equality adapter and coherence across different selectors | Existing ruling | R-161 MODEL-ERROR compares integer to reserved string sentinel in `ExternalStoreContract`; now injectively maps bits to off/on. `ReactFiberHooks.js:1945–1977` compares live getter to saved value and requests SyncLane; replay emits [1,0]. | Use leaf snapshot/read/request relations, not the equal-readers composition when functions select different fields. More selected values need a preserving domain map. |
| S31-02 / 0329 B1–B2 | Selector write/notification and publish correspondence | Open limit | `ReactFiberHooks.js:1945–1977`; `SelectorStore!Write,Present` and `ExternalStoreContract`; R-163 pinned batched words. Actual notifications, snapshot version and owed token retirement are assumptions/projection. | Prove each concrete step maps to write, publication or stutter. Preserve Object.is and read versions, justify atomic notification and frame projection, or model interleaving/stale-read retries. |
| S31-03 / 0329 B4 | Stale repeated frames and replay input completeness | Existing ruling | R-165 MODEL-ERROR corrected: `SelectorStoreTrace!Receive` always checks frame, while `drained` verifies observation and leaves `owed`. `replay.mjs` and P7 library logs reject forged repeat and altered drain. | Keep full frame capture/prefix coverage as fixture premise; passing enables supplied rows and cannot assert all owed tokens have drained. |
| S31-04 / 0329 plus LLP 0019 | Selector domain, subscriptions and wrapped implementation | Deferred change | R-001 silent-write boundary and R-152 wrapped shim; `use-sync-external-store/src/useSyncExternalStoreWithSelector.js` stores per-getter selection, `ReactFiberHooks.js:1945` is native reader. R-163 two mounted scalar subscribers. | Extend own case for cached objects and memoized identity, changing getter/subscription, silent writes, server snapshot/hydration, several roots and actual shim/selector package if in scope. |
| S31-05 / 0329 B3–B4 | Coalescing, revert and selector service | Open limit | `SelectorStore!ChangedReadersOwed` retains earlier tokens after revert; P7 reachability log witnesses both explorer profiles and valid trace prefix. `SelectorStoreCaller` availability and R-163 are finite facts. | Prove sampled notification/commit service and warranted coalescing with an explicit scheduler/fairness premise, including cases where selected values revert and no visible frame changes. |
| S31-06 / 0330 B4 | Pending guard attached to a publication | Existing ruling | R-162 MODEL-ERROR corrected using pre-drain peek from pinned replay; `CacheRouter!PendingUntilReveal` attaches to the incomplete publication, and ready-but-unrevealed pending frame is reachable in both profiles (P7 reachability log). React `ReactFiberHooks.js` useTransition and Suspense render hook. | Preserve consecutive peek and drain and do not turn the named drain condition into an invariant between settlements or publications. |
| S31-07 / 0330 B2/B6 | Navigate before first mounted content | Existing ruling | R-164 MODEL-ERROR corrected by guard. `CacheRouter!Navigate`, `CacheRouterTrace!Receive`, `replay.mjs` attaches router control in layout, and negative pre-mount word passes only with guard removed. Settlement before mount is separately possible in exploration. | Preserve distinct prerequisites for navigation and settlement. More root/router initialization strategies require own domain and fixtures. |
| S31-08 / 0330 B1–B4 | Update/settle/publish step correspondence and boundary identity | Open limit | `ReactFiberHooks.js` transition setter, `ReactFiberBeginWork.js` Suspense fallback/reveal; `CacheRouter!Present` plus `SuspenseContract`, `SuspenseTransitionsContract`, `TransitionsContract`; R-163 eight traces. Completion and work classes are inferred; replay derives boundary identity from fixture topology. | Project actual effective navigation and keyed promise readiness/settlement inputs, relate host frames and stutters at each step, independently justify completion, lane, started/unfinished sets and stable boundary identity. |
| S31-09 / 0330 B1/B3 | Router cache and request domain | Open limit | `CacheRouter!Settle,Present`, R-163 one monotone successful value per key. `replay.mjs` uses stable per-route promise and one Suspense boundary; latest-/obsolete-first settlement permutations and cache revisit. | Add generations to exclude stale overwrite or reveal, and check invalidation, retries/rejection, urgent navigation, replacement/nested boundaries, initial fallbacks and more route/state/schedule counts or reduction. |
| S31-10 / 0330 B5–B6 | Router eventual reveal, resource and retry service | Open limit | `CacheRouterCaller!CallerCanNavigate` checks enabled five steps; `CacheRouterTrace!ReplayRouter` checks legal prefixes and authored drains; R-163 and P7 prefix control. React Suspense path requires a ping and scheduler service after resource readiness. | Prove settlement, ping/retry and transition service separately, with assumptions for superseding intent and work admitted after readiness. A finite matching drain does not supply eventual reveal. |
| S31-11 / 0329–0330 and Plan 16 | General consumer verification and exact finite credit | Deferred change | Q69/R-163 and `public/public-contracts.mjs` check import paths and lexical boundary, never a semantic implementation refinement; [Plan 16 scope](0329-library-selector-store.explainer.md#public-contract-inventory) inventories public assumptions. | Require each new consumer to specify captures, observations and action simulation, prove preservation of domain assumptions, and justify finite bounds or reduction and service. Plan 16 grants no extra Flight credit. |

#### Targeted evidence for the platform dispositions

The Fragment probe used JSDOM, a fragment ref, and two button nodes.
It registered a normal native click listener through the ref, dispatched
once to the first button, unmounted with the registration live, then
dispatched to both retained DOM nodes. The listener log was `["a"]`
and the ref was cleared in development and production on both the
pinned DOM build and React 19.3.1. The model and gate keep their
existing fixture word.

The following controls used Everystate 0.4.7 on scratch copies of the
P11 model files with their existing configs. A passing altered model
identifies a gap in the named check rather than a React runtime failure.

| Item | Scratch edit | Result |
| --- | --- | --- |
| S27-02 | In `ClassQueue!Publish`, reverse `candidate.result.callbacks` when assigning `layout'`. | `ClassQueue.alt`, `ClassQueueCaller` and `ClassReconciler` pass at 25,117, 11 and 739 distinct states. |
| S27-06 | In `ClassLifecycle!RenderEvents`, remove the `will-receive` and `will-update` event branches. | Primary and caller pass at 276 and 13 distinct states. |
| S27-07 | In `ClassLifecycle!Seal`, supply `<<0>>` in place of the old props, state and host view when snapshot is due. | Primary and caller pass at 276 and 13 distinct states. |
| S29-09 | In `ViewTransitionCommit`, substitute `"wrong-old"` for each nonempty old capture while keeping empty capture unchanged. | Primary, alternate and caller pass at 417, 26 and 10 distinct states. |
| S29-11 | In `GestureNoWork`, yield `"reject"` whenever gesture support is on. | Primary and alternate pass at 278 and 26 distinct states. Caller rejects with `CallerOutcome` at position 9. |

### P8–P10 · Flight capture, streams and mixed roots

In this section, **H** names React `f732f2ad70f3334c7631b4cf7da413b0471521ea`
and **C** names the current [React pin](../react.sha). **Server** and **Client**
refer to `packages/react-server/src/ReactFlightServer.js` and
`packages/react-client/src/ReactFlightClient.js`. **NodeClient** refers to
`packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js`.
The browser, Node and DOM tests are `ReactFlightDOMBrowser-test.js`,
`ReactFlightDOMNode-test.js` and `ReactFlightDOM-test.js` under
`packages/react-server-dom-webpack/src/__tests__`. Models are under
[tree/l4/flight-wire](../tree/l4/flight-wire) unless another path is given.

#### S32 · Pressure projection, collections, same-cut callbacks and metadata

1. **Capture-role pressure projection (0192, 0193, 0241) — retain open.** Server H:8001 onward flushes imports/hints/regular rows and detaches on capacity; retry may insert a ledger row before the queued model suffix. `FlightCaptureRootPressure` checks 72 layout/write-vector/focal choices; `FlightCapturePressureRoles` checks 104 projected selections and the transport, client, no-post-close and service properties. The archive at `d5a96215^` and `capture-pressure-source` sample actual views in six schedules, including the root stop, late retry and last payment. Q48 conserves its modeled accounting, and Q69 credit uses the sampled roles. Prove a view-to-row map for all supported crossings, preserving accepted bytes, queue priority, retirement and drain, and couple that map to the full workload before broadening credit.
2. **Joint pressure and first-result/second-result ordering (0249 B5, 0276) — retain open.** Server H:8001 and Client H:1014, 2664 give flush order and lazy result dependencies. `FlightJointProduction#PressureReadiness` covers the four matched root-field-home words and permits the state with the first result owed and the second granted. `joint-production-source` samples the count after an event-loop turn at the short-definition cut; both archived positive writers and accepting controls complete (R-106 Row 81). Keep the exact cut as replay evidence and prove the transfer for additional field homes, release orders, sequence roles, partitions and pressure schedules with per-site dependency and callback logs.
3. **Bare-first shared Map and Set (0249, related 0238/0210 identity assumptions) — retain existing failures.** Server H:4346, 4371 and Client H:2891–2900 separate a bare constructor marker from an existing registered field path. BrowserTest H:1757, 2725 provides adjacent outline and Map cases. The tested bare-first and field-first orders converge on contents and differ in identity; the former can pass the written closed-outline admission test. R-093 and R-106 Rows 54/81 plus [producer dispositions](0098-flight-wire-constructors.explainer.md#q69-dispositions-for-producer-rows-52-54-55-and-81) give the concrete outcomes; R-156 replays the enrolled failures at C. Keep the registered-home model credit, prove the actual registration precondition or revise admission under a separate decision, and carry both Map and Set directions in any proof.
4. **Same-cut callback order (0238) — retain open.** Client H:723, 785 and 1014 give listener wake/ready paths; NodeClient H:72–91 gives the byte callback. `FlightJointRoot` checks three words, FIFO, projection and six grants under fairness. The archived Joint Root source launcher and current `joint-root-source` check indexed values and counts at each cut, then sort indices for the exactly-once check. Preserve the Q69 bounds and add a time-ordered, registration-tagged log if comparing order within a cut.
5. **Concurrent distinct metadata-alias registrations (0251) — retain open.** Client H:723, 2664, 5200 and 5327 are relevant to shared listener identity, owner resolution, debug and console replay. NodeTest H:1201 and 1295 exercise separate debug transport. `FlightMetadataLedgerBound` and `metadata-ledger-source` cover eight words, the two replay settings, endpoint readiness, and designated early/late demand with one projected Promise service role. The restored historical development launcher is `check-flight-metadata-ledger-source.mjs` in `d5a96215^`. Keep Q69's ancillary-role credit and test simultaneous registrations through both aliases, host readiness, shared result identity and one service event per registration through the main-end/late-total cut.
6. **Metadata host variants (0251) — retain open.** NodeClient H:111 passes an undefined temporary reference set while the Node server exposes the option at H:157 and 195 in `packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js`. The same ledger model and replay use ordinary outline lookups, the patched eight-word development family and no component-performance timing pair. Establish distinct writer and service correspondence for other ledger types, flags, producer orders and projections. A temporary-reference claim requires a separately admitted client boundary under Q18.
7. **Capture/addressable family generalization and renderer consumers (0188, 0192, 0193, 0210) — retain open.** Server H:1699 and Client H:1014, 1337, 2664 separate publication, initialization and path lookup. `FlightDensePromise`, `FlightCaptureFamily`, `FlightCaptureRootPressure` and `FlightAddressableDAG` plus the archived `d5a96215^` launchers give fixed alias, registry, close and service bounds, including rooted/floating first publication and delayed demand. R-088's renderer result is separate. Preserve the obligations for repeated subscriptions, other strings and larger arrays, distinct tasks, other graph shapes/homes and producer/ledger families, changed configurations and hosts, forwarding and active ledger use, reentry, wider byte partitions, abnormal or partial end and renderer demand. Prove each writer and owner/service projection and qualify actual renderer submissions before making a lift.
8. **Successful joint-production families beyond registration fragment (0249) — retain open.** Server H:1699, 1993, 4346 and 4371, Client H:2664 and 4096, and BrowserTest H:2183 provide the relevant Promise, outline and iterator source. The 52 ordinary table words and configured extra words, `FlightJointProduction` and matching `joint-production-source` supply finite coverage (R-106, R-153), with the symbol first in the ordinary words. Further DAG and outline orders, first-discovered nested Promises, Date/symbol positions and identities, long-text and binary reservations, return trees, sequence lengths, reader counts and call timing need compatible producer, retained service and (for rejection) E publication evidence. Match actual retained homes and admitted call vectors before increasing the family.

#### S33 · Native byte, sync and async sequences, and paired buffers

9. **Byte E at a fulfilled offset (0211, 0257) — retain open.** Server H:1872 onward and Client H:880, 3980–4070 route byte work and local error. BrowserTest H:2013 and NodeTest H:488 illustrate adjacent stream behavior. `FlightNativeByteProducer` and `native-byte-producer-source` check four successful authors, 177,159 default/minimum-one BYOB schedules and 457 controls on C, with the original H audit in `flight-wire-round-3-evidence.md`. R-094/R-102/R-104 and R-153 retain the error gap despite local E and interrupted EOF controls. Compare two concrete runs of the same reader program through E at the same fulfilled-byte offset, retaining all bytes, settled read shapes, errors and capability.
10. **Native byte cancellation and sibling effects (0257) — retain open.** Server H:1872–1992 and NodeTest H:488, 553 cover producer and transported cancellation paths. The successful native-byte model/replay owe a drain through C. The object-local cancellation model `tree/l4/flight-object-cancel/FlightObjectCancel.tla` and its historical Row 66 evidence cover a distinct post-close discard case (R-104). Establish the byte-specific cancel program, pending and later read settlements, producer propagation and sibling effects across normal and abnormal completion.
11. **Pending empty BYOB at C (0211, 0257) — retain open.** Client H/C:3980–4070 creates the byte controller and closes it; the H Node stream tests at 234 and 1392 cover different host paths. `FlightNativeByteProducer` permits BYOB call with remaining/queued bytes or after C, and the C replay's empty-pending pre-C read is default mode. R-104 explicitly retains the empty BYOB case. Establish native settlement after C and EOF for an admitted minimum-one empty pending read, then define the state and service behavior before considering other minima, capacities, views or live header/cross-row cuts.
12. **Joint async sequence trace (0250) — retain open.** Server H:1993 and Client H:4096, 6188 connect iterator writers, cell selection and concrete dispatch. BrowserTest H:2183 checks a narrower public stream. `FlightRecordYieldSlices`, `FlightMixedOwedMain`/ `FlightMixedIteratorSlices`, the B35/B37 Blob programs and their source cases at repository `746fe5b` and on C give separate exact framing and owed-call projections. R-105 and R-153 retain wider successful and rejecting correspondence. Capture a common native run with synchronized writer/block availability, parser cuts, calls, initialization, callbacks and EOF, and preserve per-reader and shared-cell service when broadening. Keep the Q64/Q65 counted failures.
13. **Sync iterative producer and identity extension (0240) — retain open.** Server H:4425 and 5167 and Client H:2664, 3045 anchor the iterator, outline and decode paths. The standalone `sync-iterable-bound` and `sync-iterable-source --row-bound` cover 28 initial profiles in the self and distinct recipes, including a retained cursor and the ordinary alias. LLP 0131 and the R-088 boundary preserve the wider premise separately. Require new writer/identity evidence for other graphs, reference placements, shapes, pressure and build configurations.
14. **Paired stream buffer isolation (0259) — open limit under R-100.** NodeClient H:72–91 forwards delivery views; Client H:3789, 3980 and 6188 process a binary view and enqueue it; NodeTest H:1392 covers a different Web Streams buffer-pool regression. The snapshot `cda79ba`, audit `7ad0398` and unintegrated `fa03a8e2` preserve two words, a 105-order abstract product, 243,750 states, ten faults and six witnesses, conditional on isolation. Copying one callback prefix once still leaves subviews sharing an allocation, so enqueue may detach retained sibling views. R-100/R-104 Row 70/R-153 record the boundary: automatic safety review stopped the delegated runtime check, the Q70 review accepted the data-ownership assumption as a boundary, and Row 70 earns no runtime credit. The conditional archive covers only the two captured words under isolation. Because that executable profile is outside landed ancestry, the landed corpus has no executable Row 70 checker. An admitted B1 lifetime/exclusive-storage contract or proof and a completed same-program trace of both native default drains are outside the recorded evidence.

#### S34–S35 · Mixed roots and repeatable readers

15. **Renderer and per-site grants at EOF-first (0156 B47, 0157 B29) — retain open beyond the exact relay.** Client H:4096–4255 provides the iterator controller and BrowserTest H:2183, 1206 and 1236 illustrate iterator and Promise consumers. The locally indexed React `Docs Suspense#caveats` gives adjacent rendering context. `FlightServicedAlternate` and its alternate, `9637fcccd3b7:docs/support/flight-demand-render/serviced-list.mjs` with `alternate-callbacks`, and R-105/R-088 cover selected submission/callback/commit programs and timings. Both exact alternate variants admit EOF before first demand. At that cut LLP 0162 B1's root-only capture contributes zero iterator positions. Require a separately serviced complete-list submission and per-site grant/registration-to-read/commit mapping for the requested causal cut. Preserve rejecting, other reader-program and host-effect exclusions.
16. **Hint execution context, order and erasure (0156 B12–B26) — retain source-only.** Server H:1129 resolves the request; H:6203, 4103 and 8050 give symbol allocation/import priority; `packages/react-dom-bindings/src/server/ReactDOMFlightServerHostDispatcher.js` H:41 is the hint entry. DOMTest H:1958, 2076 and BrowserTest H:1803, 1867 demonstrate narrower contexts. `FlightIteratorHintsFlush` (including gap) and `FlightHintResplit` under R-109 check fixed cases. The B13/B14 mixed proposals have no corresponding runtime probe. Establish P-ALS for post-suspension/off-root sites, KH ordering for root-method or alongside-`h` sites, malformed/leading-dollar dispatch semantics where admitted, and an actual writer/re-split and per-site observation map for the wider MH/MXH/MBH and ordinary/Blob/long-text/undefined/number/BigInt/Date/shared-Promise extensions. No host-effect lift.
17. **Default development null lookup and separate debug service (0156 B27–B36, 0157 B13–B19) — retain source-only.** Server H:7431 is the Promise reaction lookup, H:8239–8245 separates main and debug shutdown; NodeTest H:1201 and 1295 shows actual debug channel use, not the NL premise of this author. LLP 0114 B1/B4 gives a sufficient host setup and the open non-null branch. Mixed archives at `9637fcccd3b7` exercise fixed production author/reader programs (R-128/R-129), while the metadata model samples another patched development author. Demonstrate actual NL and DI for the named unpatched default profile, or prove the non-null/debug reaction and service cases; preserve independent counters and readiness for both endpoints.
18. **Mixed-root producer and ledger correspondence (0156 B2–B12 and B27–B39) — retain source-only transfer.** Server H:1390, 1446, 1471, 1993, 3433, 4496 and Client H:1337, 4096 expose shared state, tasks and read ownership. `FlightMultiHandle` and `mixed-iterators-source` check fixed main/alternate/zero producer and site facts; `9637fcccd3b7` retains the replay (R-105/R-128/R-129). Prove per-handle projection and positional ID/accounting where identical row records can recur, job isolation, and ledger flag J1–J6 with the same rows and waits. Treat authored ledger/cache effects, first-seen yield aliases, Date value/identity, mixed development metadata/Promise/Blob classes, live pressure, rejection/abort, and excluded endpoint/module/taint lanes as additional premises. Keep B27–B39 as class-specific proposals, including whole-return, shared and invalid Date boundaries.
19. **Reentrant fill and close loop (0156 B6, 0157 B4–B7) — retain open.** Client H:723, 1002, 1014 and 4096–4255 show synchronous wake before the writer advances, latch/terminal write, reserved suffix and fast paths. The B42/B44/B45 callback checks and `FlightRepeatableReaders` B9 cover fixed direct/assimilation programs or dispatch-boundary states; archive `9637fcccd3b7`, R-128/R-129. Relate every nested same- or sibling-handle call to the interrupted state, preserving the written cell, frozen length, independent cursors, served identities, later callbacks and restoration after wake. Non-returning or throwing callbacks need their own contract.
20. **Mixed iterator writer, framing and ledger projection (0156 B3–B5/B43, 0157 B3/B8/B25) — retain open.** Server H:1993 and 8001 produce and flush per-handle blocks; Client H:6188 parses byte slices, including an empty length row needing a successor byte. `FlightMultiHandle` counts whole rows, `FlightMixedIteratorSlices` checks the captured main words and `mixed-iterator-slices-source`/the archive exercise real cuts (R-109/R-128/R-129). Prove that concrete jobs, counters, physical views, pending units, drain and byte dispatch lower to per-handle whole-row projections with each definition installed before use. Include empty pairs, duplicate-record occurrences, UTF-8 splits, cross-row batches and relevant production/development writer variants.
21. **Initialization and callback service (0156 B7/B41–B46, 0157 B6/B23–B28) — retain open outside fixed programs.** Client H:723, 785, 1014, 1337, 4096 and BrowserTest H:2183 cover lazy recipe and stream behavior. `FlightMultiHandle` and `FlightRepeatableReaders` completion tag predicates omit full EOF/writable/init service. `FlightMixedOwed`/`FlightMixedOwedMain` add exact all-initialized obligations, with main recording served registration IDs and alternate folding passive service into dispatch/attach. `FlightMixedCallbacks`, `FlightMixedCallbackPair` and the site-pair launchers in `9637fcccd3b7` add selected log and native jobs (R-128/R-129). Prove actual service for each admitted call, direct registration and native job, including shared cells, delayed attachments, fast extras and EOF; require exact ordering independently where part of the observation.
22. **0157 B13, development MXD/MXD-P — retain source-only.** Server H:1993, 8001, 8239–8245 and Client H:4096 give start/ownership, flush, endpoints and cursor paths. B9 and archive `9637fcccd3b7` plus R-128/R-129 support fixed production bounds. Prove B2–B7 transfer under DX and each development flag/host/service profile, including late grants. The conditional and unpatched profiles have separate premises.
23. **0157 B14, arbitrary positive reader counts — retain source-only.** Client H:4096–4255 and BrowserTest H:2183 are the source anchors. B9 and B23–B29 replay fixed reader counts in `9637fcccd3b7` under R-105/R-128/R-129. Prove a reader-local cursor/alias and reentrant storage invariant plus owed service independent of count, including late readers.
24. **0157 B15, several development fields — retain source-only.** Server H:1993, 8001 and Client H:4096 route private controllers over shared allocation and queues. The fixed whole-row `FlightMultiHandle` and fixed repeatable archive programs (R-128/R-129) supply a comparison target. Prove a per-handle noninterference and shared-writer/endpoint invariant for k fields with positive counts.
25. **0157 B16, zero-reader development fields — retain source-only.** Server H:1993, Client H:4096 and 1563 separate continuing producer work, optional local demand and EOF. `FlightRepeatableReaders.zero.cfg` at the fixed B9 bound and archive cases leave development transfer open (R-128/R-129). Prove uncalled handles still drain and close under the same service assumptions without inventing a call or initialization debt.
26. **0157 B17, development root Blob/Date/symbol families — retain source-only.** Server H:4496 and 7431, Client H:2664, 2902, 3045 and NodeTest H:1201 supply host and metadata paths. `FlightRootBlobOwed` and the H root-Blob archive `bfff9d49` are fixed production evidence (R-105/R-128/R-129). Prove SB/MS, NL where applicable, Date-text/epoch and registry symbol observations, owner routing and cross-endpoint service before composition with the reader contracts.
27. **0157 B18, valid outcome Dates with repeatable readers — retain source-only.** Client H:3248's Date deserialization and H:4096 cell sharing ground the site-value and instance distinction. LLP 0126 B10 and `FlightRepeatableReaders` plus `9637fcccd3b7` bound the imported date/source and reader arguments under R-128/R-129. Prove freshness across distinct sites and sharing within the same handle/ordinal/path across readers, with host/date byte premises and completed-schedule preservation.
28. **0157 B19, outcome Dates with development root families — retain source-only.** Client H:2664, 3045, 4096 and Server H:4496, 7431 are the combined routing/lookup anchors. The H B17 source inventory and fixed production `FlightRootBlobOwed` / `FlightRepeatableReaders` profiles (R-105/R-128) bound the component evidence. Compose B17's root/host/endpoint proof with B18's outcome-slot Date relation and service, preserving the root and outcome alias partitions.
29. **0157 B20, production MXET/MXRET — retain source-only.** Server H:1993, 4496 and Client H:2902, 3045, 4096 give producer, constructor and reader boundaries. Root-Blob B37 and the `bfff9d49` H archive (R-105/R-128/R-129) check one fixed reader and no new per-slot Date alias law. Prove the B7 completed identity comparison and B6/B8 liveness for both production bases and the admitted root Blob debts.
30. **0157 B21, one X plus ordinary and outcome Date parts — retain source-only.** Server H:1993 and Client H:3045, 4096 give the same Date/cell routes. LLP 0156 B38 and the B9 zero/positive configurations and `9637fcccd3b7` archive (R-128/R-129) provide only the associated source cases and finite bounds. Map ordinary Date aliases and outcome-slot identity independently, then prove joint agreement and service for MXE1T and MXE1T0.
31. **0157 B22, one X plus root Blob and outcome Dates — retain source-only.** Server H:4496 and Client H:2664, 2902, 3045 and 4096 give the owner and cursor paths. LLP 0156 B39 and LLP 0159 B37, with `FlightRootBlobOwed` and `bfff9d49` (R-105/R-128/R-129), cover separate prose/finite components. Prove order/close and completed outcomes for MXRE1T/MXRE1T0/MX1RT/MX1RT0, including the zero-reader branch and host contingencies. The wider MX1 statement mentioned in B20 is unproved.

#### S36 · Iterator-site Blob outcomes

32. **Stable bytes and owner-local Blob construction/alias (0158 B1–B11) — retain open.** Server H/C:4496–4564 acquires the reader, accumulates windows and later retries the model. Client H/C:2664, 2902 and 4096 connect outlined dependencies, native construction and cells. `FlightOutcomeBlobOwed` B35 and historical `3b052d83` sample one whole yield plus a distinct whole return, each with one or two positive windows; the B35 replay has 48 runs, 24 fragmented projections (R-105/R-128/R-129). Prove host byte stability/ownership up to construction, one ready owner installation and one native instance at each designated site, dependent routing confined to that owner, and same-cell sharing versus distinct authored owners. Shared Blobs across slots/handles, File/subclasses/modified built-ins, failed/canceled reads, abort and unadmitted read/window shapes need their own contracts.
33. **Broader source families and footprint (0158 B12–B34) — retain source-only.** Server H:1993, 3433, 4496 and Client H:2664, 2902, 3045 and 4096 underlie the placement and Date/symbol/Promise transfer proposals. B35–B37 finite modules and archives `3b052d83`, `be844e8e`, `e370a16f` do not span the families enumerated in the LLP Model section. Keep the obligations for one or multiple Blob leaves, record returns, multiple/repeatable/zero-reader fields, mixed ordinary parts, Promise result leaves or whole results, Date identity across completed schedules, registry-symbol identity, and their stated compatible unions. B33 is an index of proposed footprints, and B34 still requires checked formal evidence and mutants under Q67. Prove the writer/host and owner/slot case once per constructor or interaction before computing family-level consequences.
34. **Common-run framing, callbacks and owed completion (0158 B35–B37) — retain open.** Client H:6188 and C:6189 mark the parser; H/C:723, 1014, 1337, 2902 and 4096 mark actual delivery and storage boundaries. `FlightOutcomeBlobOwed`, `FlightBlobOutcomeCallbacks` and `FlightOutcomeBlobSlices` model different event boundaries. The archived H source reports give 24 fragmented projected owed traces, 60 callback traces, and six landmark words respectively. The corrected slicing archive is `e370a16f`; `8e488018` has a fixture export/import mismatch. R-128/R-129 credit the stated predicates/traces. Build one correlated native trace across writer progress, owner IDs, framed byte availability, parser dispatch, calls, lazy initialization, listeners/native jobs and finish/EOF, with actual renderer submission where claimed. LLP 0271's archive `7f3295c9` supplies a separate selected render run. Preserve actual service and the same transport cuts in any rewrite comparison.

#### S37 · Root Blob fields and Promise results

35. **Root Blob writer, decoder, readiness and recursion (0159 B1–B19) — retain open.** Server H/C:1699, 4496 and H:8001 / C:8051 handle Promise, Blob and flush jobs. Client H/C:1337, 2328, 2664, 2891–2903 and 3045 implement initialization, reference waits, constructors and routing. `FlightRootBlobOwed` B37 and the H archive `bfff9d49` show direct-owner root grant versus independent Promise-result readiness, with C before root grant or Promise completion later (R-105/R-128/R-129). Prove pending-unit/flush and parser refinement, stable byte ownership, definition and owner installation, and the holder/list release induction under fulfillment and retry service. Keep every-word realizability open, as well as wider collection/holder placements, shared Blob/Promise constructors and host/failure/hint variants. Extend framing to long type text, empty windows, live pressure and other endpoints only with corresponding evidence.
36. **Root Blob leaf observation and authored Date identity (0159 B20–B28) — retain source-only.** Server H:4061 and 4332, C:4593 and 5306, plus Client H/C:3045 locate scalar tokens, text outline and the refreshed well-formedness guard. Use R-087 for record-only deletion and R-092 for its existing invalid-Date scope. The `FlightRootBlobSlices` B39 short-inline-type profiles and `9dd81ad6` H archive offer no nested leaf coverage. Prove long-text pair/placeholder and pending-charge rules at C, container-specific undefined behavior, numeric/key membership and BigInt rules, valid/invalid Date host and positional observations, and authored Date alias preservation. Keep nested invalid-Date authored round trip open separately.
37. **First-home and cross-holder aliasing (0159 B29–B36) — retain source-only.** Server H:1699, 4346 and 4371 select Promise tasks and collection lists; Client H:1337, 2328 and 2664 implement release and path lookup; BrowserTest H:2675, 2701 and 2725 exercise adjacent alias/collection behavior. The B37–B39 finite profiles, R-093/R-096 and R-106/R-156 are anchors, with failure classifications unchanged. A row-0 receipt alone does not establish initialized root, and receipt of a list alone does not establish readiness at its marker. Prove same-holder patch order, cross-holder first-home/path-read timing, ready one-time lists and shared Promise credit under actual byte cuts, batches and read orders. Preserve the input alias partition while keeping observed Date value rules separate.
38. **One root-Blob run refining B37–B39 and library/rewrite claims (0159 B37–B39) — retain open.** Client H:2664, 2902, 4096 and 6188 give owner dependencies, sequence driver and actual framing. `FlightRootBlobOwed` projects the grant into `FlightSurplusClient`; `FlightRootBlobCallbacks` observes second-yield demand and attachments; `FlightRootBlobSlices` has no application steps. Historical archives `bfff9d49`, `83e78e1c` and `9dd81ad6` preserve respectively owed, callback and framed-byte evidence. B38 checks six callback traces; B39 checks six normalized source words, 12,492 landmark edges and 12 projected traces. Under R-128/R-129 retain those scopes. Share a correspondence across concrete writer, parser, owner, demand, retained/fast ordinals, done/value presence, identity, service and EOF. Relate both implementations under the same admitted cuts and caller service for rewrite equivalence and preserve progress for each caller. Q60 wider justification and Q62 remain open.

### P11 · Final-tree lift (S38)

| Item | Disposition | Evidence and recorded scope | Applied change |
| --- | --- | --- | --- |
| P11.1 · History-free renderer domain and history-retaining counterexample | Existing ruling | [Q61](0003-sources-and-rulings.explainer.md#q61) and [R-088](0112-flight-ordinary-end-to-end.explainer.md#r-088). The sealed opposite-order pair agrees on completed values and the history-free DOM. A layout-effect renderer records reveal order, giving `1,2` and `2,1`. The fixture and domain distinction are in [LLP 0111 B5](0111-flight-quiescent-render.explainer.md) and [LLP 0162 B1, B8](0162-flight-final-tree-lift.explainer.md). | None |
| P11.2 · L1, completed equality over all legal schedules of the fixed program | Open limit | [LLP 0162 B8–B10](0162-flight-final-tree-lift.explainer.md#b9-the-reusable-rule) requires each call, complete decoded projection and observation under extra inert registrations. [R-128](0004-conformance-and-verification.explainer.md#r-128) credits exact profiles only. The [paired replay](0254-flight-demand-render.explainer.md#renderer-measurements) checks selected policies and byte cuts. Preserve the obligation for any library or rewrite that moves demand or submission. | None |
| P11.3 · L2/RJ, React work outside a Flight client step | Open limit | At React `bd1b10d8245d`, `ReactFiberWorkLoop.js`'s `attachContextPreservingListener` schedules the callback via a native Promise and settles without forwarding the wakeable value. It also has an explicit synchronous fallback without native promises or under the development act condition. The [paired replay](0254-flight-demand-render.explainer.md#renderer-measurements) checks container writes during synchronous input, while [LLP 0162 B3](0162-flight-final-tree-lift.explainer.md#b3-react-reads-a-chunk-and-registers-on-it) requires the property at every admitted React work boundary. | None |
| P11.4 · L1/L2 EX, all actual React registrations and deliveries | Open limit | [LLP 0162 B3](0162-flight-final-tree-lift.explainer.md#b3-react-reads-a-chunk-and-registers-on-it) distinguishes extra registrations from actual renderer work. `ReactFiberWorkLoop.js`'s `attachPingListener` and `attachContextPreservingListener` distinguish internal listener handling from the witness callbacks in [the paired replay](0254-flight-demand-render.explainer.md#renderer-measurements). Construct the registration and delivery correspondence before claiming callback coverage for an arbitrary schedule. | None |
| P11.5 · L3/RW/WS, stable fulfillment and non-mutating render reads | Open limit | Pinned `ReactFiberThenable.js` `trackUsedThenable` branches on status and returns the fulfilled value. [LLP 0162 B3–B4](0162-flight-final-tree-lift.explainer.md#b4-settled-values-do-not-change) separately requires renderer writes and settlement stability to be accounted for. The pinned `ReactUse-test.js` basic Promise and multiple-component cases exercise those reads without establishing stability under every registration and transport step. | None |
| P11.6 · L4, declared observation congruence and own-key exceptions | Open limit | [LLP 0162 B5](0162-flight-final-tree-lift.explainer.md#b5-congruence-of-the-declared-reads) and B45 distinguish an own dense index from `length` and prototype lookup. [R-087](0093-flight-wire.explainer.md#r-087) applies to plain-record fields and leaves array positions observable. Valid Date observation assumptions and native identity relations are separate premises. Preserve per-read preconditions before composing a library observation. | None |
| P11.7 · L5, finite renderer derivation | Open limit | [LLP 0162 B6](0162-flight-final-tree-lift.explainer.md#b6-the-finite-derivation) requires a finite derivation over admitted reads. A finite set of component definitions can recurse. The fixed ordinal lists in [LLP 0254](0254-flight-demand-render.explainer.md) and the `FlightDemandRender` profiles establish only their recorded derivations. | None |
| P11.8 · L6, concrete DOM commit realizes the derived tree | Open limit | `getHostSibling` and `commitPlacement` in pinned `ReactFiberCommitHostEffects.js` determine insertion relative to committed siblings and host parent. [LLP 0111 B5](0111-flight-quiescent-render.explainer.md) has a two-sibling observation. [LLP 0162 B7](0162-flight-final-tree-lift.explainer.md#b7-commit-correspondence-for-several-boundaries) retains a separate commit relation for each other admitted renderer shape. | None |
| P11.9 · Staggered/listener-issued and path-N demand, loop induction | Open limit | [LLP 0162 B16–B18](0162-flight-final-tree-lift.explainer.md#b16-staggered-and-listener-issued-demand) states the one-registration induction over the next ordinal before assuming equality of final counts. [R-095](0093-flight-wire.explainer.md#r-095) covers only its serviced immutable-list programs. General later submission and outcome-dependent program comparison need their own proofs. | None |
| P11.10 · Immutable later submission in the checked programs | Existing ruling | [R-095](0093-flight-wire.explainer.md#r-095) and [LLP 0269](0269-flight-text-yield-return-render.explainer.md). The observed fixed program retains the actual reserved and fresh surplus chunks through one complete-list submission and primary commit. Post-submission author writes fall outside [LLP 0162 B8](0162-flight-final-tree-lift.explainer.md#b8-equal-final-trees). | None |
| P11.11 · Erasure/re-split for hinted joint, mixed and leaf-bearing words | Open limit | [LLP 0162 B20–B29, B31–B32 and B47–B49](0162-flight-final-tree-lift.explainer.md#b20-joint-roots-with-hints-before-the-first-suspension) requires inert host behavior, regular grants and actual callback delivery preserved under changed byte cuts. The [paired replay](0254-flight-demand-render.explainer.md#renderer-measurements) has only selected hint placements and endpoint policies. Preserve the job boundary and successor-byte obligation within the checked profiles. | None |
| P11.12 · Scope of host hint effects in Q61/INV-WIRE | Deferred change | [LLP 0162 B21](0162-flight-final-tree-lift.explainer.md) compares containers under HD, HN, CD, HL, HE and SIR and withholds a host-effects observation rule. [Q61](0003-sources-and-rulings.explainer.md#q61) and [R-088](0112-flight-ordinary-end-to-end.explainer.md#r-088) settle the completed history-free tree comparison. Retain that observation scope pending a separate decision before adding host hints to equivalence. | None |
| P11.13 · Fresh-tree membership for `MRL`, `MRU`, `MRS`, `MRK`, `MRI`, `MRG` and Date variants `MRD`, `MRDN`, `MRDS` | Open limit | [LLP 0162 B26–B29, B31–B32, B47–B49](0162-flight-final-tree-lift.explainer.md) gives candidate memberships, leaf-specific domains and distinct host and alias premises. [R-087](0093-flight-wire.explainer.md#r-087), [R-105](0090-flight.explainer.md#r-105) and [R-128](0004-conformance-and-verification.explainer.md#r-128) preserve their own exact observations. These candidate claims have no configured S38 property. | None |
| P11.14 · Optional renderer reads B30–B46 | Existing ruling | [Q66](0003-sources-and-rulings.explainer.md#q66) and [LLP 0162 Rulings](0162-flight-final-tree-lift.explainer.md#rulings) freeze this syntax, including optional lookups, coercions, reflection and computed indexing. Corrections in those source arguments do not enroll the reads in the checked domain. | None |
| P11.15 · Transfer of historical production source argument to current pin, development or release | Open limit | [LLP 0162 Intent and status, B10 and Checks](0162-flight-final-tree-lift.explainer.md) separates `f732f2ad70f3` source from the 357 bounded production replays at `bd1b10d8245d`. Compare pinned `ReactFiberWorkLoop.js` listener branches and `ReactFiberThenable.js` development instrumentation before extending source correspondence. [R-129](0004-conformance-and-verification.explainer.md#r-129) gives finite-word credit. | None |
| P11.16 · Earlier abstract Q61 manifest and its matching digest | Open limit | [LLP 0162 Verification](0162-flight-final-tree-lift.explainer.md#verification-and-completion) records the missing `dc4022560ea60bd19bacce76db6eaf2ae65bd0b0836ba198986d86bfc8463138` manifest. The recovered Q54 digest `bf379d2c…` (146 verified entries) and iterator digest `4d7a9b31…` (46 verified entries) are distinct. [Q54 replay](0093-flight-wire.explainer.md#q54-replay) and the historical `de1068dc` R-088 launcher substantiate the two saved production traces, not the earlier Q61 abstract run. | None |
| P11.17 · General Q62 pass and Q60 cutoff for the lift | Existing ruling | [Q60, Q62, Q69, Q70](0003-sources-and-rulings.explainer.md#decisions) and [R-128](0004-conformance-and-verification.explainer.md#r-128). The Plan 9 landing uses the recorded bounds and enrolled Q64/Q65 cases. General arrival-order equivalence remains open. The Q60 injective-renaming justification in the [bound audit](0004-conformance-and-verification.explainer.md#bound-audit) does not cover this lift. | Clarified the distinction between Round 3 landing and the general claim in [LLP 0162 Rulings](0162-flight-final-tree-lift.explainer.md#rulings). |
| P11.18 · Authored round trip and exact Q64/Q65 failures | Existing ruling | [LLP 0090](0090-flight.explainer.md) distinguishes authored round trip, completed equality and final-tree projection. [Q64](../conformance/react-bug-q64-draft.md) and [Q65](../conformance/react-bug-q65-draft.md) remain the exact counted failures. [R-088](0112-flight-ordinary-end-to-end.explainer.md#r-088) does not waive the wire obligations. | None |
