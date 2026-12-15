# Q69 bounded terminal and surplus calls in mixed iterator roots

This Q69 ruling closes four iterator evidence cells at the exact bounds below.
They are terminal calls and surplus calls for LLP 0156 and the same two
cells for LLP 0157. The properties are `TerminalAtClose` and
`SurplusAtClose` in [LLP 0156 B40](../../llp/0156-flight-multiple-iterator-fields.explainer.md#b40-q69-bound-for-terminal-and-surplus-calls-at-dispatch-boundaries)
and [LLP 0157 B23](../../llp/0157-flight-repeatable-x-readers-mixed-root.explainer.md#b23-q69-bound-for-terminal-and-surplus-calls-at-dispatch-boundaries).
These are cell-selection and outcome guarantees at client step boundaries,
including the state before each handle's own terminal dispatch. They
do not identify resolved-model cells with initialized result objects.

## Exact profiles

Use the successful, main-only experimental webpack Node production
build at React `f732f2ad70f3`, with the ledger flag on and no authored
ledger use. The root is a plain record with only `f1`, `f2` and, where
shown, `f3`, in that order. `x` is a fresh native async generator,
`X` is a distinct plain repeatable iterable returning a fresh native
async generator. Each reader makes the listed number of no-argument
calls, independent of outcomes. `A` is a dollar followed by 1365 ASCII
`a` units, `L` is 1366 copies of `é`, and every record is fresh.

| Model profile | Field | Items | Return | Calls per reader |
| --- | --- | --- | --- | --- |
| MultiHandle main | f1 x | `{leaf: A}`, empty text | `{leaf: L}` | 4 |
| | f2 x | L | 42 | 3 |
| MultiHandle alt | f1 x | `{leaf: A}` | undefined | 3 |
| | f2 x | none | L | 2 |
| | f3 x | empty text | undefined | 2 |
| RepeatableReaders main | f1 X | 11 | 12 | 3, 3, 1 |
| | f2 x | 21 | 22 | 3 |
| RepeatableReaders alt | f1 X | 11, 12 | 13 | 1, 4 |
| | f2 x | none | undefined | 2 |

`FlightMultiHandle` retains the shared counter, outline writer and
definition rows, pending units, FIFO writes and close from B8.
`FlightRepeatableReaders` uses the projected word of B9. It erases
scalar outline writer rows and treats terminal dispatch as one step.
Both reuse the isolated handle assignment and ordinal controller of
LLP 0156 B4–B6. The repeatable controller also retains the shared slot
array, per-reader cursor and fixed post-close buffer length of LLP 0157
B4–B5. In the single-shot profiles the terminal is never a fast
selection and a surplus cannot be selected on a neighboring controller.
In the repeatable main profile, the third reader of f1 never reaches
the terminal, two readers can share it, and those two can share the
reserved surplus cell or each get a fresh fast result. In alt the
short f1 reader requests only the first item. The long f1 reader alone
reaches the terminal and surplus. The bare C and surplus on f2 are
separate single-shot observations.

## Checked evidence

Use the local lockfile-matched everystate 0.4.7. The tested native binary
had SHA-256 `4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.

```sh
pnpm --config.verify-deps-before-run=false --offline flight mixed-iterators -- <new-report-dir> <native-everystate>
pnpm --config.verify-deps-before-run=false --offline flight mixed-iterators-source --mode production -- <pinned-.react-dir> \
  <new-report-dir> <native-everystate>
```

The safety run exhausts without fairness and checks the previous
invariants as well as the two new ones. The separate fairness pass
preserves the existing abstract `EventuallyCompletes` check. Logs
record nonzero successor coverage for each of RootWalk, React, Write,
Dispatch and Call in MultiHandle and each of RootWalk, Emit, Dispatch
and Call in RepeatableReaders.

| Model profile | Generated / distinct per pass | Max depth |
| --- | ---: | ---: |
| MultiHandle main | 80554 / 22647 | 38 |
| MultiHandle alt | 480576 / 115779 | 38 |
| RepeatableReaders main | 113157 / 37754 | 23 |
| RepeatableReaders alt | 8503 / 3193 | 20 |

All queues exhausted. Both original zero profiles also pass as
regressions only. All 21 shared mutants are detected, including four new
controls. Replacing the terminal assignment with an undefined surplus
tag fails `TerminalAtClose` in each main profile. Skipping reserved
surplus fills fails `SurplusAtClose` in each alternate. Ten reachability
controls falsify the corresponding witness exclusions. They include
cross-handle interleaving, reserved and fast routes in both single-shot
profiles, late retained reads and both surplus alias shapes in the
repeatable main, and reserved and fast routes specifically on the
repeatable handle in the repeatable alternate.

The native runner compares exact captured bytes from a locally built
server, with the jobs released in field order after root emission. It
replays in the pinned client, observes actual row dispatch, checks root
acquisition and EOF, and checks the designated and surplus values by
handle and reader. It checks selected chunk and result identity against
the retained or fast route, including the surplus wrappers' different
own `value` keys. The nine boundary traces conform on everystate.
Producer jobs and writes are mapped from the certified blocks of the
captured word, not from wall-clock events. The two repeatable call arms
in the trace copy distinguish a fixed cursor from an advancing cursor.
Source traces cover early reservation and late-only calls, plus lagging
reader reuse in repeatable main. They corroborate the mapping, not every
legal producer merge or the abstract fair-service result.

## Open cells and exclusions

The earlier `EventuallyCompletes` check
requires all model calls to have nonpending outcomes under weak service.
Neither model represents initialization by an owed attachment, or the
separate close-loop cursor and wake service. The repeatable projection
also does not model writable close or EOF. The native runs end and
initialize their particular owed sites, but that does not check joint
completion over the bounded schedules. The [separate initialized-completion ruling](../../llp/0156-flight-multiple-iterator-fields.explainer.md#q69-finite-ruling-for-mixed-root-owed-initialization)
checks those additional obligations for four exact programs.

No promotion of word/blocks/slicing, attachments/callbacks or
composition/Q61. Whole-row dispatch omits arbitrary parser partitions,
pressure and drain, and callback reentry inside a close or fill. There
is no cross-schedule surplus identity guarantee. The bound does not
cover non-iterator sibling families, more fields/readers or other
programs, development, failed or partial responses, or LLPs 0158–0159.
There is no Q60 cutoff and no new gate grade.
