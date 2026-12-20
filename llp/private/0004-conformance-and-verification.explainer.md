# Conformance and evidence maintenance

**Type:** Explainer
**Status:** Active
**Systems:** Workspace checks, grading and evidence regeneration

Run commands from a [prepared checkout](0001-project-setup.guide.md#verify). Keep
the proof revision and the inputs with each set of results.

## Model checks

Keep generated modules and configs beside their TypeScript source.
Run `pnpm check` on configured modules with [everystate 0.4.13](../0487-conformance-results.explainer.md#checker-execution).
The finite TypeScript frontend and tla-ts 0.0.22 generate the model and config.
For a module imported from another tree directory, the check passes that
directory of the checked copy as a TLC library. It fails when an import
is unresolved or names distinct files.
Each model property stated from an LLP rule needs a plausible named mutant
that the property catches on its own. The backwards invariant catalogue
is exempt. Mutate checked model copies in a temporary directory. Generate
mutated React builds from the pin on demand for the kit's self-test.

## Verification and completion

[Workspace verification](0001-project-setup.guide.md#verify) exercises the kit against both build sources and both
host modes. Each graded build has a reproducible report.
The default strict gate runs every build and host mode, rejects unused
exceptions and checks the live result against the committed reports.
The four mode and host pairs run at the same time, each in its own
worker with its own trace checker. Inside one configuration the
batches are split across four more workers, on the same batch
boundaries: each batch is still a fresh adapter, and a case seeks to
its own counter position, so the split does not change a publication. The generator's words and
positions are unchanged. A release configuration is compared with the
pinned main run of the same mode and host.

The `--per-change` option uses [the changed-path selectors](../../kit/reporting/changed.mjs)
to choose changed leaves and their affected neighbours. It compares only
the checks it regenerates. A clean checkout gives an empty selection.
Only the full strict gate checks the complete inventory. Any optimization
must preserve its results.
Do not lower a bound, an alphabet, or the transition positions, and do
not drop a configuration. Equivalent replays may be deduplicated only
when that is shown to be sound.

`pnpm check` runs the model checker with four workers inside each module
and four modules at once. Explicit configuration is decided: each public contract takes its bounds
as configuration values. Exploration caps must live in the checking
wrapper when they are not part of the imported promise. An explicit configuration alternate
profile pairs the alternate bound with a mutant that hard-codes the
primary bound. A state count records the explored search.

Report writing requires a full strict replay without unexpected failures
or unused exceptions. Only a separate run without writes can measure
drift against the recorded results. The gate reports unexpected, unused,
and drift separately, and prints queue totals per configuration.
`--per-change` never writes reports.

## Grade saved conformance reports

From a prepared checkout, capture the exit status with the report.
Keep the path and status together when moving the result to another
project. A signal or missing status cannot pass.

```sh
report=$(mktemp)
code=0
pnpm check conformance --strict --mode both --host both > "$report" || code=$?
```

Use the [grading example](../0484-adapters-and-replay.guide.md#grade-saved-conformance-reports)
to check a saved report against an independent inventory.

Report regeneration stages all four files before replacing any. A
replacement error rolls back files already installed. Each rename is
atomic. Readers should wait for successful completion before reading
the set. After a hard stop, inspect the staging directory and backups
before retrying. Run the gate again without writes to check drift.

## Capture library observations

Start in a clean checkout of your chosen [proof revision](../../README.md#pin-the-proofs)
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
import { replayJsonSync } from 'react-tla/host-replay'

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

Pass both paths to the [offline grader](../0484-adapters-and-replay.guide.md#recheck-library-observations-offline).

## Replace the strict reports

Follow the [gating rule](../0487-conformance-results.explainer.md#b3-the-gate-enforces-the-strict-report)
for allowed failures and skips.

`pnpm check gate --write-reports` runs the full strict replay and writes
reports only if there are no unexpected failures or unused exceptions.
It does not measure drift against the files it writes. After committing
them, `pnpm check gate` reruns the same gate without writes and measures
drift against the existing reports.

## Bound audit

Regenerate the [property table](../../conformance/bound-table.tsv) with
`pnpm exec node src/reference/verification/bound-inventory.mjs --table`. The
generator reads the existing table to preserve the order of cited lines.
Write its output to a separate file, review the changes, then replace
the table. Match the full configuration keys against the
[evidence ledgers](../../README.md#proof-evidence), including both histories
where R-158 replaces counts. See the [bound audit](../0487-conformance-results.explainer.md#bound-audit)
for the distinction between controls and passing evidence.

## Update queue

After the [focused checks](../0010-update-queue.explainer.md#verification-and-completion),
run `pnpm check llp-refs` and `pnpm check pairing` for the two-way mapping.
Run `pnpm check` for exhaustive checking, refinement and model mutants.
Run `pnpm check gate --mode both --host both` and `pnpm check self-test`
for real traces and the staged drop-replay-copy React bundles. Regenerate
the four committed build reports with
`pnpm check conformance --strict --mode both --host both --write-reports`.
Repeat the gate without writes to check drift.

## Composition edges

Use the [four profiles](../0469-composition-edges.explainer.md#verification-and-completion)
to generate `composition-edges.json`. For the bound ledger, record the
four successful `kind: "model"` results. Prefix each timing `key` with
`tree/` for `cfg` and carry over `status`, `generated` and `distinct` with
verdict `"pass"`. The other timing records are named negative controls.
[Regenerate the table](#bound-audit) after recording the four profiles.

## Composition lifetimes

Use the [four profiles](../0471-composition-lifetimes.explainer.md#verification-and-completion)
to generate `composition-lifetimes.json`. Use `tree/l2/composition-lifetimes/`
plus their config filenames for the ledger's `cfg` values. The four model
timing rows supply status, generated and distinct counts. The mutant
declarations name the configuration and failed property for each control.
[Regenerate the table](#bound-audit) after adding the applicable entries.

## Comparing smaller searches in the checkout

For the [integration workloads](../0482-integrating-models.guide.md#comparing-smaller-searches-in-the-checkout),
run the focused comparison and benchmark.

```sh
pnpm exec vitest run test/integration/ --reporter verbose
pnpm exec node scripts/integration/benchmarks/benchmark.mjs
```
