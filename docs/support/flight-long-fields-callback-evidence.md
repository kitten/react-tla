# Q69 finite ruling for callbacks on the LLP 0149 long-field return

This ruling closes **attachments and callbacks** only at ordinal two of the
[three exact LLP 0149 words](flight-long-fields-return-bound.md).
Keep the pinned webpack Node production build, single-shot reader,
one nonempty text yield, two repeated DNS calls producing one hint
row, and three zero-argument calls. Only the terminal cell receives
listeners. This evidence adds no result to the other Q69 cells,
composition or Q61.

[LLP 0149 B13](../../llp/0149-flight-iterator-record-long-fields.explainer.md#b13-attach-and-deliver-on-the-bounded-terminal-result)
reuses the audited callback machine. The receipt prefix advances
through the item, text definitions, writer and done row. The writer
recipe uses ordered keys `first`, `middle` and optionally `last`,
with references to IDs 3 and 4 and inline null. Both text definitions
remain present in the equal word. The model compares each callback's
materialized ordered slots with an independent expected sequence.
The C row, not the writer, supplies the selected result recipe.

Direct registration is distinct from issuing the call. A pending
registration appends to the list. Dispatch or attachment can initialize
the recipe and synchronously deliver, with nested registration and
delivery inside the first callback. Native subscription, assimilation
and reaction are distinct steps. Synchronous work within one invocation
or wake is atomic in the model. Safety does not assume fairness.
Service adds weak fairness for the modeled external actions and
native jobs. Completion requires EOF, all three calls and all the
selected callbacks, not settlement or delivery at the other two cells.

## Verification

```sh
pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-iterator-callbacks.mjs --long-fields <new-model-report-dir>
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-iterator-callbacks-source.mjs --long-fields \
  <pinned-instrumented-.react-dir> <new-source-report-dir>
```

Everystate 0.4.7 with four workers, action coverage and no symmetry.

| Record | Generated / distinct per safety or service run | Depth |
| --- | ---: | ---: |
| One field | 752 / 349 | 16 |
| Two distinct fields | 850 / 387 | 17 |
| Two equal fields | 850 / 387 | 17 |

All six queues exhausted. Each word detects dropped repeat, reversed
wake, wrong argument, deferred reentry, premature native reaction,
missing reaction fairness and delivery on the writer. The distinct
word also rejects swapped writer references. Exclusion checks witness
the pending list at the writer and the deferred recipe after C before
EOF for each word. The shared checker registers the distinct word
and all ten controls, including the alternate service config.

The pinned server capture checks the exact bytes, including the single
hint row, definition headers, payloads, writer JSON and final done
reference. The bytewise replay verifies actual dispatch and EOF and
uses public `next()`, direct `then` and native Promise reactions.
The five schedules per word cover early attachment, attachment at the
writer with surplus demand after EOF, deferred attachment after C,
direct registrations split around a native reaction, and late demand
and attachment after EOF. Each invocation receives exactly one
argument with undefined receiver, the same iterator result object
with an own `value`, a plain value record with the expected key order,
and the actual full strings. The projection uses those observed field
values. A microtask fence distinguishes assimilation from reaction.
All 15 traces conform. The 15 negative traces alter nested order,
repeat delivery, writer-time delivery, native reaction placement or
one field payload, once per word.

These samples do not exhaust byte partitions or Node schedules.
There is no additional claim about producer or transport progress,
backpressure, other hint programs or return shapes, other ordinals,
cross-cell or cross-reader reentry, exceptions, rejection, development,
or a Q60 cutoff.
