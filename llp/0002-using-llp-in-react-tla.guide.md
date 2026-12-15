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
