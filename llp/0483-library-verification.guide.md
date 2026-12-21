# Checking library models and rewrites

**Type:** Guide
**Status:** Active
**Systems:** Installed checker, public contracts and consumer verdicts

## Install the checker

[Install `@0no-co/react-tla` and its peers from npm](../README.md#install-as-a-package-dependency).
The checker resolves everystate from its own dependencies. Keep the
lockfile and record the installed revision.

Save scripts that import `@0no-co/react-tla` inside the consumer project. Node
resolves the package from the script's directory, so a script stored
elsewhere can fail with `ERR_MODULE_NOT_FOUND` even when launched from
the project. You can also pass the script on standard input to
`node --input-type=module` from the consumer directory as below.

For trace replay, `reactTlaRevision()` from `@0no-co/react-tla/host-replay` reads
the clean checkout revision. In an installed package it checks `gitHead`
before the [revision stamp](../react-tla.sha). If neither identifies the
commit, [look up the matching release](../README.md#pin-the-proofs).

See [package exports](../README.md#package-exports) for import paths and
[release conformance](../README.md#run-conformance) for build requirements.

From the consumer directory, run the [selector profile](0329-library-selector-store.explainer.md#verification-and-completion)
with one worker. Start with `TLA_CHECKER` unset.

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkModule } from '@0no-co/react-tla/checker'
import { moduleIndex, moduleLibraries } from '@0no-co/react-tla/specs'

const tree = fileURLToPath(new URL('tree/', import.meta.resolve('@0no-co/react-tla/package.json')))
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

Use [everystate 0.4.13](0487-conformance-results.explainer.md#checker-execution). For package checks
the native executable is preferred on macOS and Linux x64 and arm64, and
Windows x64. With no packaged binary the CLI invokes the same checker
through WebAssembly in one worker. Repository shell experiments use
native diagnostics and still require a supported binary.

`checkerCommand` in [the driver](../src/checker/checker.mjs) shows the executable
and arguments for a model, config, worker count and library list.
`TLA_CHECKER` overrides the executable at call time. Quote paths with
spaces inside the value. The driver splits arguments without a shell
and supplies `-DTLA-Library` when there are libraries. If the caller
supplies no libraries, the driver tracks any `-DTLA-Library=` flags in
the command prefix in their given order. Use only an everystate executable or compatible wrapper.

`checkModule` returns the exit status and stdout followed by stderr.
`checkModuleAsync` takes the same arguments and returns a promise with
both streams in arrival order. Both drivers append `.tla` to a model
argument without that suffix. They use an existing config path as given,
otherwise appending `.cfg` if absent. The checker and evidence recorder
use the same resolved names. A parent segment after a directory link
follows the target's parent for both checks and evidence, including
library paths and shorthand names. Look up the entry and its dependencies in
the given entry directory first, then in the supplied libraries in order.
Finding the entry in a library leaves that order intact. If the recorder cannot read the inputs,
the drivers still return diagnostics, but the original result cannot
supply a passing verdict. Check the status and the named diagnostic
for a counterexample. An undefined invariant is a configuration error.
Handle launch errors and signal termination as execution errors, even
if the captured output contains a violation. Stage immutable inputs for
each run. Both drivers compare the recorded module, dependency and
configuration digests before launch and after exit and reject changes.
They compare file identity and change and modification times too.
This catches a rewrite followed by a restore when the filesystem records
the change. The comparison cannot verify a wrapper that reads other
inputs or detect transient substitutions leaving no metadata changes.

## Installed dependencies

The root [manifest](../package.json) declares the package dependencies. The nested
[harness](../harness/package.json) and [kit](../kit/package.json) manifests
also serve as metadata. The [inventory](dependency-audit.tsv) gives
the section for each direct pin.

| Installed operation | Direct dependencies and reason |
| --- | --- |
| Check models and replay traces | `everystate` supplies native and WebAssembly execution. Both paths must be available on a clean install. |
| Verify generated inputs and compile changed TypeScript controls | `typescript` supplies the compiler API. `tla-ts` parses the generated module and configuration. Even a selected check verifies generated sources. The specs API also exports the generator directory. |
| Capture and replay events | The harness imports `2g` and the kit imports `2g/api`. Both resolve through the installed package root. |
| Capture the reference release | `react`, `react-reconciler` and `scheduler` supply a version-checked renderer with a mock scheduler. `react-dom` supplies DOM and server entry points. `jsdom` supplies the document. |

React and React DOM must both be 19.3.1. The application and reference
renderer must share a React instance. If your application requires a
different version, install the checker in a separate project.

TypeScript `^6.0.3` supplies the classic compiler API for model generation,
including `check --only`. Proof lookup, `listRulings()` and trace replay
work without it. The TypeScript alias installed by `tla-ts` may resolve to
a separate version. Declare the peer in the consumer project.

`compare-flight` resolves all three [release packages](../README.md#install-as-a-package-dependency)
from the caller's project.

## Reuse pinned inputs

Run these two examples independently from the [consumer project](#install-the-checker).
Record the [installed revision](../README.md#pin-the-proofs) by full commit ID.
The examples need no React build.
Keep your configuration, selected fixture and input hashes with that ID
when comparing revisions. An archive replay still requires the checkout,
artifacts and command recorded for that run.

### Supply a selector configuration

[LLP 0329](0329-library-selector-store.explainer.md) gives the two
properties and the limits of the selector model. Here the consumer sets
the step budget and value domain. Use the default everystate 0.4.13
with `TLA_CHECKER` unset.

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
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { constants, copyFileSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { basename, join, relative, sep } from 'node:path'
import { withScratch } from '@0no-co/react-tla/host-replay'
import { checkModule } from '@0no-co/react-tla/checker'
import { moduleIndex, moduleLibraries } from '@0no-co/react-tla/specs'

const tree = realpathSync(new URL('tree/', import.meta.resolve('@0no-co/react-tla/package.json')))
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
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { fixtures, drive } from '@0no-co/react-tla/tree/l0/root-schedule/drive.mjs'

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

## Isolate a caller's mutant

Run this block in the [consumer directory](#install-the-checker)
with a revision containing this section. Use the default checker. Leave `TLA_CHECKER` unset.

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
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { withScratch } from '@0no-co/react-tla/host-replay'
import { checkModule } from '@0no-co/react-tla/checker'
import { stageProfile, mutantVerdict } from '@0no-co/react-tla/mutants'
import { readConfig } from '@0no-co/react-tla/specs'

const name = 'ExternalStoreContract.tla'
const pinned = new URL('public/contracts/' + name, import.meta.resolve('@0no-co/react-tla/package.json'))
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
the verdicts. With original in-process results and recorded files it
also checks the target and complement against the pristine selection,
including sections. Both mutant runs must use the same model, dependency
contents and configuration apart from property selection. The caller
selects the properties and preserves the inputs, including when grading
external diagnostics without file metadata. In that case, attach
`run.config` to check the declared selection. This comparison cannot
authenticate the supplied configuration or the model files.
Both passing runs must finish with reachable states and an empty queue.
The middle run must finish with a trace and only the named violation
(12 for an invariant, 13 for an action or temporal property).
An invariant can already fail at initialization. Everystate then prints
the initial binding and finish marker without a numbered path or graph
summary. That one-state counterexample qualifies for the target run.
A longer trace needs consecutive state numbers and a state binding for each
concrete state. A final temporal stutter contributes no additional state.
An execution error, unnamed violation or failing complement gives no
isolation credit. The workspace suite still grades its existing mutants
one result at a time. In that mode only, an unnamed action or temporal
failure can identify the sole configured property. The original checker
result verifies that selection when its files were recorded. For external
diagnostics the caller must independently establish the single selection.

## Check a bounded rewrite

Can one bit replace a stored snapshot in a listener's change test?
Try this in the [consumer directory](#install-the-checker)
with the default checker. Leave `TLA_CHECKER` unset. Model the decision at
[LLP 0019 B3](0019-external-store.explainer.md#b3)
and the [read at B1](0019-external-store.explainer.md#b1). Use only
`Request` and `Reads` from the [public boundary](../src/contracts/public-contracts.mjs).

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
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { withScratch } from '@0no-co/react-tla/host-replay'
import { checkModule } from '@0no-co/react-tla/checker'
import { modelVerdict, stateCounts } from '@0no-co/react-tla/mutants'

const name = 'ExternalStoreContract.tla'
const pinned = new URL('public/contracts/' + name, import.meta.resolve('@0no-co/react-tla/package.json'))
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
[all-order coverage](0090-flight.explainer.md#b1-wire-composition-covers-the-successful-strong-reference-slice)
and the [general L1–L6 correspondence](0162-flight-final-tree-lift.explainer.md)
remain open.

## Check your own library model

1. **Grade through `checkModule` and `consumerVerdict`; never pipe a verdict through the shell.**
   Invoke the checker through `checkModule` in [src/checker/checker.mjs](../src/checker/checker.mjs)
   (`@0no-co/react-tla/checker`) and grade the results with `consumerVerdict` in
   [src/checker/check-report.mjs](../src/checker/check-report.mjs) (`@0no-co/react-tla/mutants`).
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
   For original in-process checker runs with recorded files, grading
   checks the selected names and sections against each pristine and
   alternate run and requires a single selection per fault. Supplying
   another config cannot override those checks. Copies and external
   diagnostics rely on the caller to preserve the original configs.
   For these results the grader checks fault selections when the caller
   provides `run.config`.
   A name selected as both an invariant and a property cannot be
   represented by the single section per name in `readConfig`. Such
   configurations receive no selection credit. This also prevents a
   conflicting entry from hiding a second check in a fault run.
   Supply at least one multi-state reachability witness (exit `12`, trace longer
   than one state) per model so vacuous or one-state models cannot pass.
   Name a separate invariant for the unreachable-state assertion on the
   pristine model. Violating a claimed property on a planted fault cannot
   witness reachability on the pristine model. When the pristine run and
   witnesses have recorded files, at least one witness must use the same
   module, imported sources and configuration apart from property selection.
   Define the invariant in the pristine module or append its single-line
   definition immediately before the outer closing delimiter. The definition
   may be indented. All other bytes must match, including the delimiter,
   any epilogue and the original line endings. Additional focused
   witnesses may use driver modules. For copies and external diagnostics
   the caller must verify the model and bound. See
   [Isolate a caller's mutant](#isolate-a-callers-mutant). A detected fault
   shows sensitivity to that fault at this bound. It cannot show that the
   property is strong enough. For example, a range check can catch overflow
   while allowing an incorrect in-range value. There is no mechanical guard
   against a weak property.
3. <a id="publication-choices"></a>**Keep React's publication choices and class distinctions for every-frame claims.**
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
4. <a id="contract-direction"></a>**Use the contract as the library's environment, not as a promise of React's schedule.**
   Direction of use: the React contract is the environment of your library model.
   A contract relation states what React *can* do, not what React *will* do. Your
   library must stay safe under every behaviour the contract permits; progress
   claims require an explicit environment or fairness premise. See
   [LLP 0005 B2](0005-composition-contracts.explainer.md#b2-discharge-assumptions-before-checking-a-composition)
   and [LLP 0010 B7](0010-update-queue.explainer.md#b7-standard-react-scheduling-environment-for-updatequeuecontract).
5. <a id="queue-premises"></a>**Model queue steps and replay writes or state the replacing premises.**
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
   `consumerVerdict`. It runs [`auditPublicBoundary`](../src/contracts/public-contracts.mjs)
   and fails for every remaining `requiredPremises` entry. For an original
   recorded run the audit must include the checked entry module. Each
   checked caller or helper supplied for that audit must still contain
   its checked bytes, including when passed by directory. An identical
   copy in another directory is fine. Each loaded module must match a
   supplied caller or helper, or the installed public dependency it names,
   including private dependencies of a joint profile. Changing a library
   search path cannot substitute a different contract for the audit.
   For copied or external diagnostics
   verify this correspondence yourself. This boundary requirement applies
   even without replay or alternates. The separate [replay mapping
   warnings](0450-evidence.guide.md#b1) remain advisory. Supply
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
   final checker counts and the acceptance cursor path. Word replays
   also require the tampered-word run, one acceptance witness and
   distinct property names. Each property needs its own matching
   fault in the supplied array or map. A copied replay cannot rely on
   inherited map entries or include a passing run as a planted fault.
   With recorded files the tampered word uses the original acceptance
   configuration and imported sources. The helper checks each rendered
   module against its staged word. A clean safety run cannot substitute
   for checking the acceptance invariant on the tampered word.

   For `replayLibraryTrace`, use the library's trace module and trace
   configuration. The configuration must bind `Word <- Witness` (or the
   chosen `witnessName`) and check the replay properties. The packaged
   selector and router profiles use `TraceSpec` and `ReplaySelectors` or
   `ReplayRouter` respectively. The helper checks that the model receives
   the supplied word. A second run under the same configuration must
   refute `LibraryReplayPending` with a path from `cursor = 0` through
   every row to the terminal drain. For recorded invocations the helper
   verifies both staged wrappers and configurations, including the added
   cursor invariant, and requires identical imported sources. Changing a
   helper between runs cannot establish consumption in the first model.
   Keep this `acceptance` diagnostic
   with the result. An exploration budget or unrelated state count does
   not show that any observation was consumed.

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
Engine: everystate 0.4.13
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
   and [Capture release commits](0484-adapters-and-replay.guide.md#capture-release-commits) for a runnable replay.
9. **State reliance on `OBSERVED`, `UNDOCUMENTED`, or `REACT-BUG` classifications.**
   This project, not the React team, assigns source tags and ruling verdicts
   ([LLP 0486 B1](0486-ruling-catalogue.explainer.md#b1-grade-by-source),
   [LLP 0486 Rulings](0486-ruling-catalogue.explainer.md#rulings)). If your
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
    [consumer observation replay premise](0445-transition-schedule.explainer.md#b2), the
    tampered `interrupt` word `["", "1", "12"]`. The original
    [class-selection refinement result](0010-update-queue.explainer.md#b9) remains scoped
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
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { withScratch } from '@0no-co/react-tla/host-replay'
import { checkModule } from '@0no-co/react-tla/checker'
import { consumerVerdict, modelVerdict, stageProfile } from '@0no-co/react-tla/mutants'

const contractName = 'SuspenseContract.tla'
const contract = readFileSync(
  new URL('public/contracts/' + contractName, import.meta.resolve('@0no-co/react-tla/package.json')),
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
[kit/host-replay.mjs](../kit/host-replay.mjs) (`@0no-co/react-tla/host-replay`,
companion to `replayLibraryTrace`) packages those four runs — pristine,
property faults, `NeverAccepted` acceptance witness, and tampered-word
rejection — together with `loadedReactVersion` vs `expectedReactVersion`
checking (a different React version is never treated as a match, adapter protocol),
terminal `drained` row enforcement, `pristineConfig` verification, and
`consumerVerdict` grading. The acceptance trace must have an initial
state and a cursor binding at each state. By default the variable
`cursor` starts at 1 and ends at the row count plus 1. Pass `cursor`
to name a different TLA+ variable or `cursorStart: 0` to count consumed
rows starting at zero. Each transition advances by one or holds the
cursor during internal work. Extra internal steps cannot replace a
missing observation. The model must still justify that each advance
actually checks the corresponding row. When grading a saved word replay,
retain the cursor settings and the actual acceptance
and fault diagnostics so their properties and trace lengths can be
checked against the nested verdict.

If [`reactTlaRevision()`](#install-the-checker) returns `null`, set
`REACT_TLA_REVISION` to the verified release commit in lowercase hex.
Replay rejects dirty checkouts and mismatched revisions.

This fragment reuses the model and configurations above. Supply your own
`goodRows`, `tamperedRows` and `loadedReactVersion`.

```js
import { checkModule } from '@0no-co/react-tla/checker'
import { replayWordTrace } from '@0no-co/react-tla/host-replay'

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
  reactTlaRevision: process.env.REACT_TLA_REVISION,
})
```

`replayWordTrace` checks the TLA+ word and controls mechanically, but
JavaScript-to-TLA+ semantic projection — such as `Object.is` snapshot token
mapping ([R-161](0329-library-selector-store.explainer.md#r-161)) and `inc`
class attribution — remains a caller-justified obligation under Rule 8.

## Verify the installed package

Use the [installed package](#install-the-checker) for the
selector check, isolated caller mutant and bounded rewrite in this guide.
These examples use the following package paths at the pinned revision.
Recheck them on each upgrade, including the WebAssembly path when distributing across architectures.

| Package entry | Use from the consumer |
| --- | --- |
| [@0no-co/react-tla/package.json](../package.json) | Resolve the root for model and config paths. Keep the full Git ID separately. |
| [@0no-co/react-tla/checker](../src/checker/checker.mjs) | `checkModule`, `checkModuleAsync`, `checkerCommand` |
| [@0no-co/react-tla/specs](../src/checker/specs.mjs) | `moduleIndex`, `moduleLibraries`, `readConfig` |
| [@0no-co/react-tla/mutants](../src/checker/check-report.mjs) | `stageProfile`, `mutantVerdict`, `modelVerdict`, `consumerVerdict`, `stateCounts` |
| [@0no-co/react-tla/host-replay](../kit/host-replay.mjs) | `completedModelCheck`, `tlaTraceValue`, `withScratch`, `reactTlaRevision`, `replayLibraryTrace`, `replayWordTrace`, `replayJsonSync` |
| [@0no-co/react-tla/gate](../kit/reporting/allowed.mjs) | `evaluateAllowList`, `evaluateGate` |
| [@0no-co/react-tla/run](../kit/replay/run.mjs) | `run`, `releaseAdapterLeaves` |
| [@0no-co/react-tla/report](../kit/reporting/report.mjs) | `gradeFixture`, `adjustmentCheck`, `report`, `runReport`, `adapterAreas`, `allAreas` |

The `@0no-co/react-tla/public-contracts` export supplies `library` and `tree` for locating installed models.
The root exports `captureReleaseTrace`, `replay`, `positionsFor` and
`sequentialQueueAdapterPath` under queue adapter.
Read the full allowance data from `@0no-co/react-tla/allowed.json`.

Use the [public exports](../README.md#package-exports) for imports. The
[contract boundary](../src/contracts/public-contracts.mjs) limits which
TLA operators a library can assume.

For an optional byte comparison, use a second clean registry installation
of the same locked version. Run this from your original project and set
`reference` to the absolute path of the other project's
`node_modules/@0no-co/react-tla`. This checks reproducibility, not the origin
of the reference package.

```sh
node --input-type=module - "${reference:?set the reference package path}" <<'JS'
import assert from 'node:assert/strict'
import { lstatSync, readdirSync, readFileSync, readlinkSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const source = realpathSync(process.argv[2])
const installed = dirname(fileURLToPath(import.meta.resolve('@0no-co/react-tla/package.json')))
assert.equal(installed, realpathSync('node_modules/@0no-co/react-tla'))
assert.ok(installed.startsWith(realpathSync('node_modules') + sep), 'Expected a local installation')
let files = 0, aliases = 0, omitted = 0
function compare(dir) {
  const entries = new Set(readdirSync(join(installed, dir)))
  if (!dir) entries.delete('node_modules')
  for (const name of readdirSync(join(source, dir))) {
    if (!dir && name === 'node_modules') continue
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
```

The comparison checks regular files and relative TLA aliases, excluding
the package manager's dependency directory. Use an independent copy
when checking for local edits. Run the selector example to verify
platform support.

Run the CLI and adapter sessions from the consumer project. Examples that
use workspace scripts require a [source checkout](../README.md#pin-the-proofs).
For historical evidence use the recorded checkout,
React pin and invocation even if a similar launcher exists today.
[LLP 0094](0094-flight-ordered-terminal.explainer.md#verification-and-completion)
separates a current model check, an archived pin replay and a release run.
