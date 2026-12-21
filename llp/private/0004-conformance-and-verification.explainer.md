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

Standalone Flight profiles also need a completed nonempty search with
a drained final queue. For a negative control verify the configured
property, exit status, first diagnostic and counterexample together.
When an expanded action reports a source location, isolate that action
and check the origin module.

## Observation batches

Each `checkObservations` batch needs a positive trace. Every row of a
positive or deliberately rejected trace must name an action or expose
at least one state variable after JSON serialization. An ignored row
does not demonstrate conformance, even if adjacent rows match.

For `everystate conform`, verify that the checker identifies the requested
model and reports the complete observation count. A negative control needs
exit 20 and a mismatch within that trace. Some Flight recorders reserve
an empty first entry before a named action. This unlogged initial state
does not count as an observation. An explicit initial state with no fixed
fields counts as an initial snapshot when followed by a Flight transition.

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
import { replayJsonSync } from '@0no-co/react-tla/host-replay'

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

## Composition ledger

For [commit](../0460-composition-commit.explainer.md#verification-and-completion),
[store](../0463-composition-store.explainer.md#verification-and-completion),
[resource](../0464-composition-resource.explainer.md#verification-and-completion)
and [replay](../0467-composition-replay.explainer.md#verification-and-completion),
use `--timings-json` with a scratch output path. Record one successful
model row per full configuration path under `tree/`. Keep the status
and both state counts. Only status zero earns `verdict: "pass"`.
Keep the two commit profiles separate, reuse the two HydrationOwnership
rows alongside the four store profiles, record both resource profiles for
B1–B9 under R-398 and include all four replay profiles.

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

## Replay the archived composition experiments

From the checkout root, run `pnpm exec sh llp/composition/tlc/run.sh` to
check the [twelve TLC cases](../0468-composition-discharge.guide.md#fairness-control-and-replay)
with Everystate in a temporary directory.

## Comparing smaller searches in the checkout

For the [integration workloads](../0482-integrating-models.guide.md#composing-participant-graphs),
run the focused comparison and benchmark.

```sh
pnpm exec vitest run test/integration/ --reporter verbose
pnpm exec node scripts/integration/benchmarks/benchmark.mjs
```

### Combined search with a prototype view

The checkout compares the public default against a direct reference and
other variants on the same built product. The following measurements
isolate the cost of combining the checks and adding a view.

1. Put handoff and budget checks into the main configuration. Their
   specification and constants must be identical. Global deadlock detection
   stays on. A clean exhaustive result establishes every listed property.
   An early failure cannot give a verdict for the other properties.
2. Internally, add a TLA+ `VIEW` to the combined check. Keep every model
   and caller variable and all of `Tail(JointMarks)`. This retains covers, binding
   failures, branch observations and the exact progress of each ordered
   history. Only the first slot, which names the last moving step, can be
   forgotten. With fairness, keep each fair step's label and the empty
   label distinct. The empty label includes steps where only some
   participants moved.

The reason for this narrow view is that two states it merges have the same
enabled choices. Each choice writes a fresh first slot. The history update
reads only the retained progress slots from the prior state. The terminal
stutter preserves the whole recorder. A fair action writes either its own
label or the empty label, so the view never replaces its target with a
different label. The fair action's nonstuttering test uses `JointState`.
All original model predicates still see their full state. No permutation
of roots, slot identities, or other shared data is assumed.

Everystate reports the representative it kept at a merged destination.
This can lose an incoming step witness. Every retained label comes from
a reachable state. A sequence is evidenced only by the corresponding
history slot. Joining edges of the projected graph could invent a path.
The comparison therefore checks the entire list of reached labels against
the direct product. It reruns the direct configuration and all its separate
checks on **any** missing witness, incomplete search, violation, deadlock
or rejected checker input. Only the direct rerun can supply a trace.
The comparison also checks the attempted failure's name, kind and exit
against the direct results.

The prototype skips the optimization if a caller refers to generated
recorder or step operators, the source uses recognized stateful or random
checker operators, the view name conflicts, or the generated configuration
shape differs. The name checks are conservative and assume trusted,
deterministic expressions. Build errors, including invalid assumptions,
still stop before either search. A failing case may cost more than direct
checking because it can run both ways.

The public default never uses the view. The extra workload uses the stream
example with three independent `LaneSelection` consumers. Each output
requests sync work at all three.
Each consumer has a weakly fair receipt step. Further output waits for all
three receipts. Scheduling and external input may interleave. The caller
requires successful delivery with all queues drained, availability of
each receipt while pending and eventual clearance of each pending set.
It uses two Fizz regions, three chunks, two external actions, three
scheduler IDs, a clock bound of one, zero delay, and two deferred classes
per selector.

The benchmark prints input identities, bounds and wall times. It builds
each product once before timing. Native runs include staging and starting
the one-worker executable. WebAssembly runs use the in-process checker.
Counts below use Everystate 0.4.13. Each engine gave the same counts.
Distinct states are per search. Totals include repeated exploration.

| Caller | Direct searches | Direct distinct per search | Combined with view | Generated across all direct searches | Generated with view |
|---|---:|---:|---:|---:|---:|
| gestureFlight | 1 | 480 | 480 | 700 | 700 |
| preemption | 1 | 161 | 161 | 223 | 223 |
| streamTasks | 1 | 1,554 | 1,038 | 2,670 | 1,812 |
| fanout | 7 | 20,775 | 18,201 | 371,469 | 46,146 |

The combined fallback folds the seven checks into one search. It visits 20,775 distinct states and
generates 53,067. Most of the saving here comes from avoiding repeated
searches. The view helps when multiple steps reach identical model and
caller state. It cannot shrink the underlying product of independent
model variables or eliminate required history distinctions.
