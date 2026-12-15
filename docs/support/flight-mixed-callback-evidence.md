# Direct callbacks on one selected mixed-root yield

This Q69 record is a bounded evidence slice, not a cell closure. It covers direct
production `then` at the first yield of f1, in the four exact successful
[terminal/surplus fixtures](flight-mixed-iterators-bound.md) at React
`f732f2ad70f3`. The source is the same experimental webpack Node main
build, with ledgers on and no authored ledger use. There is no additional
root field. The [owed-initialization evidence](../../llp/0156-flight-multiple-iterator-fields.explainer.md#q69-finite-ruling-for-mixed-root-owed-initialization)
attaches at every call in the four fixed programs. This check instead
owes three registrations at the selected yield only.

| Profile | Fixed order of no-argument calls | Selected registration sites 1, 2, 3 |
| --- | --- | --- |
| MultiHandle main | f1 × 4, f2 × 3 | first f1 call, all three registrations |
| MultiHandle alternate | f1 × 3, f2 × 2, f3 × 2 | first f1 call, all three registrations |
| RepeatableReaders main | f1 reader A × 3, B × 3, C × 1, then f2 × 3 | A1, B1, A1 |
| RepeatableReaders alternate | f1 long reader × 4, short reader × 1, then f2 × 2 | long-1, short-1, long-1 |

All four programs acquire their readers at root grant. Registrations
happen in program order once their sites exist, independently
of dispatch. Registration 1 attaches once more on the same cell
from inside its callback. No listener calls `next()`, reads another
handle, changes an outcome or causes a user effect on Flight. The log
order is 1, nested 0, return marker 4, then 2 and 3. Marker 4 is a
local observation of control returning from nested attachment, not a
callback. The log can be a prefix at a step boundary. Neither this order
nor the model gives an order between callbacks on different handles.

## Projection and correspondence

`FlightMixedCallbacks` starts at root grant, absorbing start rows
and root parse into one step. After that, dispatch selects any merge
of the per-handle producer job blocks, including their definition and
return-writer rows. The block lock prevents a different producer
block from being inserted inside one, but caller actions can occur
between logical rows. This uses the earlier FIFO and job witness
arguments, not a new proof of producer words or arbitrary parser
partitions. One C step folds the synchronous reserved-suffix loop.
EOF is allowed after all rows. The fixed programs have at most one
surplus call per reader, so keeping an ordinal per site does not
silently advance the concrete cursor on the fast path.

Only f1's first yield model enables delivery. For the record yield the
text definition already exists, but it does not by itself make the
result ready. Pending direct registrations are served at model
dispatch. The first later registration can initialize the lazy model
inline. Once initialized, a nested direct registration runs inline
before its enclosing callback returns. A peer repeatable reader
selects the same retained chunk, so its registration joins the same
list if pending and sees the same result if ready. Distinct handles
never share a key. A surplus reserved before C can be retained across
readers in repeatable main. A call past the frozen length gets a
private key by its call site. The repeatable alternate has only one
surplus reader, so it has no cross-reader surplus pair.

The model checks keys, event labels and order, not JS object identity
or value decoding. Its readiness predicate erases the distinction
between an unattached recipe and an initialized cell because neither
defers direct attachment once the yield is dispatched. The native
runner checks pending and lazy tags, one strict-mode argument with
an undefined receiver, the exact result object shape and payload,
same-object delivery, nested delivery before return, and the return
value of direct `then` before projecting the event labels. After the
matched trace, additional reads compare all result wrappers and
payloads without affecting the checked callback order. Source
correspondence is in LLP 0156 B42 and LLP 0157 B24. This projection
does not reuse the single-cursor/native-job state of
`FlightIteratorCallbacks`, which cannot identify two reader sites
on a shared cell. The pinned replay uses the existing mixed-root
capture and byte fixture.

## Checks

The counts in this section describe the original direct-only slice.
The same commands now include the native extension below.

Use lock-matched offline dependencies and stamp-matched existing
artifacts.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightMixedCallbacks --only FlightMixedCallbacks.alt
pnpm --config.verify-deps-before-run=false --offline flight mixed-callbacks-source --mode production -- <pinned-.react> <new-report-dir>
pnpm --config.verify-deps-before-run=false --offline check llp-refs
pnpm --config.verify-deps-before-run=false --offline check pairing
```

Native everystate 0.4.7 exhausted the four-profile union at 9,894
generated and 3,632 distinct states with zero left on the queue
in both passes. Safety uses no fairness. The other pass assumes weak
fairness for root, dispatch, issue, attach and EOF, and checks the
five-event log at completion. Both passes include all four initial
profiles, with no symmetry or state constraints. The shared checker
detects nine faults and reaches seven witnesses, including f2 close
while the f1 registration is still pending, and retained surplus
sharing specifically in repeatable main.

Eighteen pinned whole-row traces match with zero hidden actions.
They run pending, split, lazy and post-EOF attachments on every
fixture, plus late peer reuse of an early f1 reservation on both
repeatable fixtures. The producer samples release jobs in field
order from the existing capture. The empty T row borrows the
first byte of the following row to let the parser dispatch it. The
dispatch hook still observes one logical row per step. The trace controls reject reordered nested delivery
and an observed fresh surplus relabelled as a retained ordinal.

For the direct-only slice, other ordinals, callbacks on siblings or surplus cells, competing
cross-handle callbacks, native Promise assimilation and reactions,
other caller orders, reentrant demand, rejecting paths and development
remain outside this evidence. It adds no completion, raw slicing,
composition or Q61 claim, no Q60 cutoff, and no gate grade.

## Native adoption

LLP 0156 B44 and LLP 0157 B26 extend this slice on the same pinned
production words. Each run uses the same caller program and direct
registrations, with one native adoption at one of these f1 sites.

| Profile | Selected yield sites | Terminal site | Surplus site |
| --- | --- | --- | --- |
| MultiHandle main | 1 | 3 (record return) | 4 |
| MultiHandle alternate | 1 | 2 (empty C) | 3 |
| RepeatableReaders main | A1 or B1 | A2 (12) | B3 |
| RepeatableReaders alternate | long-1 or short-1 | long-3 (13) | long-4 |

The model keeps the adoption site even when it aliases the same cell
as another site. Schedule only creates the J1 obligation. J1 either
waits on that cell or queues J2 if the cell is ready. A dispatch that
makes the cell ready queues J2 only if J1 is waiting. J2 consumes the
queued obligation once and records the key, done label, payload label
and own-value flag. The f1 writer or definition alone cannot release
a terminal or surplus adoption. The model compresses the native
resolve invocation into J1 or dispatch, and uses no native callback
position inside the synchronous list wake. Weak fairness for Schedule,
J1 and J2 joins the original service assumptions. No scheduler queue
for multiple adoptions is modeled.

Pinned public replay uses an unmodified cell from `next()` as the
argument to `Promise.resolve`. It observes the reaction with native
`then` and uses microtask fences. On the ready route the first fence
is ahead of J2 and the second is after it. On the pending route the
driver dispatches through the release row in the first continuation,
asserts no inline reaction, then locates J2 before the next fence.
This locates J1 by its effect and native queue order, not by a hook
inside the engine or an override of the chunk's `then`. The checked
reaction identity is compared with direct reads of the same cell and
against same-ordinal peer reads when present. Those extra reads occur
only after the reaction and do not produce modeled registrations.

The replay covers waiting J1, dispatch before J1, ready adoption
during the word, and adoption after EOF at each table site. Repeatable
main adds a B3 adoption after EOF on the cell reserved by A3 before C.
The all-late B3 case instead observes distinct A3 and B3 fast cells.
Reserved results have no own `value` at surplus, unlike the fresh
fast path. Trace controls reject a user reaction in J1 and a fast
reaction reported with a retained key. Shared mutants exercise both
job service obligations, early and missing release, inline reaction
and wrong key, with named reachability checks for both surplus routes,
pending peer adoption, dispatch before J1 and a terminal at C.

Everystate 0.4.7 exhausted 103,398 generated and 29,196 distinct
states in each four-profile pass. The shared checker detected 15
fault controls and reached 12 named witnesses, including the original
direct controls. All 57 native and 18 direct pinned traces matched
with zero hidden actions, and all four negative trace controls were
rejected. LLP references and property pairing passed.

This is a one-adoption observation of these two families and not a
general callback contract. Excluded are sibling adoptions, additional
ordinals or programs, concurrent adoptions, cross-handle order,
reentrant calls to `next()`, rejection, development and arbitrary
partition or composition claims.

## Two designated adoptions

At local base `b75d2b4`, LLP 0156 B45 and LLP 0157 B27 provide
attachment/callback evidence eligible for these exact positive programs
only. Every run keeps the B42 call sequence, the three direct
registrations and the nested registration on the first f1 yield.
It schedules exactly two `Promise.resolve` calls, first on site 1
and then on the site below. Sites are one-based indexes in the
existing call sequence.

| Profile | Competing second site and outcome | Aliased second site |
| --- | --- | --- |
| MultiHandle main | 5, f2 first yield (long text) | — |
| MultiHandle alternate | 4, f2 terminal (long text) | — |
| RepeatableReaders main | 8, f2 first yield (21) | 4, B1 |
| RepeatableReaders alternate | 6, f2 terminal (no own value) | 5, short-1 |

`FlightMixedCallbackPair` reuses the same root grant, program, keys,
producer block merges and direct callbacks from `FlightMixedCallbacks`.
The old native state stays idle in this spec. Each new adoption has
its own status and reaction slot, indexed by registration rather than
chunk. The queue keeps only the two designated promises' J1 and J2
jobs. J1 either waits for the selected result or appends J2. A row
that readies a waiting result appends its J2, and only J2 records the
user reaction. The model permits caller and dispatch actions between
projected jobs. That interleaving is a safety overapproximation, not
a claim that every step can be isolated by a native microtask fence.
Service assumes weak fairness for root grant, dispatch, issue, direct attachment,
EOF, both schedules in order, and processing the queue head.

Each reaction must have the selected result key, done label, payload
label and own-value flag. Same-cell adoptions retain two jobs and two
reaction slots with the same result, with the earlier registration
served first. Different handles retain separate results. The model
asserts no schedule-invariant cross-handle order. In particular, the
f2 return writer in the single-shot alternate does not release the f2
reaction. Only f2's C does. The separate service check requires both
reactions and the original completion condition.

Everystate 0.4.7 exhausted all six initial profile/variant combinations
at 124,781 generated and 34,605 distinct states in each of the safety
and fair passes, with no symmetry or state constraints. Six fault
controls detect a wrong key, wrong payload, release by the wrong
handle, alias deduplication, reversed alias wake and missing queue
service. Five named witnesses reach both adoptions pending on different
handles, either handle reacting first while the other waits, a shared
dispatch wake and an alias scheduled after EOF after the first reaction.

The pinned replay checks 24 traces with no hidden actions. It samples
both J1s waiting, dispatch before J1, both adoptions after EOF, and
either a staggered alias or a sibling-first delivery. It captures and
verifies the existing field-order producer bytes, then for sibling-first
samples swaps the two complete handle blocks on client input. This is
a client-side replay of the captured rows, not a second producer capture.
The public native promises' reactions are localized by fences and
checked against the result objects from direct reads after the sampled
program. No chunk method is replaced. In the competing sample, changing
the second reaction to the first result is rejected. In the alias
sample, losing the second reaction is rejected. The 18 direct and 57
single-adoption traces and their four negative controls still pass.

```sh
pnpm --config.verify-deps-before-run=false --offline check \
  --only FlightMixedCallbackPair --only FlightMixedCallbackPair.alt \
  --only FlightMixedCallbacks --only FlightMixedCallbacks.alt
pnpm --config.verify-deps-before-run=false --offline flight mixed-callbacks-source --mode production -- <pinned-.react> <new-report-dir> --pair
```

Residual for the broader attachments/callbacks cells includes direct
listeners on siblings, other ordinal pairs (including simultaneous
surplus adoptions), further reader programs and larger groups of
adoptions. The bound does not address reentrant demand, rejection,
development, arbitrary partitions or cross-buffer behavior, and
does not extend composition or Q61.
