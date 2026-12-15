# Q69 bounded callbacks on successful record yields

This Q69 ruling closes one shared **Attachments and callbacks**
cell in LLPs 0150–0151, only for the following exact programs. The
profile shapes are taken from the earlier finite evidence for
[LLP 0151](../../llp/0151-flight-iterator-record-yields.explainer.md#q69-bounded-evidence-for-record-yields).
The new observations are on **yields**, not the terminal cell.

| Profile | Authored yields before payload-free C | Calls | Observed ordinal | Selected model dispatch after root |
| --- | --- | ---: | ---: | ---: |
| One record | `{leaf: A}` | 4 | 1 | 2 |
| Adjacent records | `{x: A, y: B}`, `{leaf: D}` | 4 | 2 | 5 |
| Record and text | `{leaf: A}`, `"é"` | 4 | 1 | 2 |

`A` is a dollar sign followed by 1365 ASCII `a` characters, `B` is
1366 copies of `é`, and `D` is 1366 ASCII `b` characters. Each long
field has its own text definition. The root has one DNS hint from a
component and one single-shot iterator. With one retained reader,
four zero-argument calls are owed independently of delivery. Only
the selected cell is subscribed to. The program is the
[existing callback program](../../llp/0126-flight-iterator-producer.explainer.md#q69-finite-ruling-for-iterator-attachment-and-callback-order)
with three direct registrations in order (`f, marker, f`), one
same-cell direct registration inside the first invocation of `f`,
and one separately scheduled native subscription. Callbacks return
normally, do not drive input and do not modify chunks or intrinsics.

The model takes actual dispatch boundaries as inputs, including ones
for definitions. After root, the adjacent profile dispatches two
definitions, the first model, the next definition, the second model
and C. The first model does not write the second ordinal. The other
profiles dispatch one definition and the selected model, then the
direct text if present, then C. The hint is outside the projection
and EOF is a separate action. LLP 0151 B4 supplies the ready
definition premise. The existing production client attachment
argument applies once that record recipe is installed. TLA+ checks
registration, delivery, order and weakly fair completion over
profile labels and job boundaries. It does not compare decoded
objects. The model permits interleavings between atomic steps that a
specific Node schedule need not realize.

Pinned production webpack Node captures check the authored word
against exact rows and replay bytewise through `createFromNodeStream`.
The five orders per profile are early attachment, pending attachment
after the selected record's last definition, attachment to a written
but unread recipe, split attachment with the native reaction before
the later direct registrations, and calls and attachment after EOF.
Each recorded callback checks the actual successful `{done: false,
value: record}` result, its argument count and receiver, and the same
retained result object by reference, including nested and native
delivery. The repeated function is not a unique registration ID.
J1 is located with a microtask fence and J2 is recorded in the actual
native reaction. These are sampled source schedules, not a source
run of every interleaving.

## Reproduce

```sh
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks -- --record-yields <new-model-report-dir>
pnpm --config.verify-deps-before-run=false --offline flight iterator-callbacks-source --mode production -- --record-yields <pinned-.react-dir> <new-source-report-dir>
pnpm --config.verify-deps-before-run=false --offline check --only FlightRecordYieldCallbacks \
  --only FlightRecordYieldCallbacks.alt --only record-yield-callbacks-unserved-reaction
```

Everystate 0.4.7 exhausted both safety and liveness on each profile
with the same generated/distinct counts: 1649/686, 1668/689 and
2077/839, in table order. Four named exclusion controls per profile
witness the pending list, deferred recipe, post-EOF native reaction
and split program. Seven faults per profile detect dropping the
repeat, reversing wake order, delivering a wrong label, displacing
nested delivery, a premature native reaction, omitting native reaction
service, and waking at a definition rather than the model row. The
shared alternate mutant registration exercises the missing-reaction
fault on the adjacent profile. The source run accepts 15 traces and
rejects 12 altered traces, covering delivery at a definition, missing
repeat, displaced reentry and reaction inside the wake.

Other ordinals, other callback programs, blocked or failed recipes,
return-writer families, pressure and arbitrary byte partitions,
other builds, composition and Q61 are outside this evidence. The
completion check is for this callback program, not a new ruling on
the matrix's owed-completion cell.
