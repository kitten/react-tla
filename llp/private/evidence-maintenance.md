# Maintaining evidence

Run commands from a [prepared checkout](workspace.md#verify). Keep
the proof revision and the inputs with each set of results.

## Grade saved conformance reports

Use the [grading example](../0002-using-llp-in-react-tla.guide.md#grade-saved-conformance-reports)
to check a saved report against an independent inventory.

Report regeneration stages all four files before replacing any. A
replacement error rolls back files already installed. Each rename is
atomic. Readers should wait for successful completion before reading
the set. After a hard stop, inspect the staging directory and backups
before retrying. Run the gate again without writes to check drift.

## Replace the strict reports

Follow the [gating rule](../0004-conformance-and-verification.explainer.md#b3-the-gate-enforces-the-strict-report)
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
where R-158 replaces counts. See the [bound audit](../0004-conformance-and-verification.explainer.md#bound-audit)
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
