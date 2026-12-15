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
entry point or command-line binary. Use the [source workspace](../README.md#pin-the-proofs)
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
defines the two channels. The [kit](../kit/run.mjs) starts the fixed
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
