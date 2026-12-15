# Bounded Flight record-yield composition with the positional renderer

**Type:** Explainer
**Status:** Active
**Systems:** Flight Node client, React DOM positional renderer
**Date:** 2026-12-11

## Intent and status

This ruling extends LLP 0254 to the three successful authored words in
the [LLPs 0150–0151 callback evidence](0150-flight-iterator-record-yield.explainer.md#record-yield-callback-measurements).
It fixes the same single-shot reader, four independent zero-argument
calls and payload-free close. Each of the four returned chunks is a
renderer position. The renderer program uses the actual React
registrations of LLP 0162 B3.

## Behaviour

### B1: Ordered definition and result readiness

TLA tree/l4/flight-wire/FlightDemandRender.tla#RecordReadiness

Number regular dispatches from one, with start at 1 and root at 2.

| Word | Definition rows for each record | Yield writers by ordinal | Selected record | Close writer |
| --- | --- | --- | --- | --- |
| One record | 3 | 4 | 1 | 5 |
| Adjacent records | 3, 4 for the first and 6 for the second | 5, 7 | 2 | 8 |
| Record and text | 3 | 4, 5 | 1 | 6 |

The source cuts keep regular row order by LLP 0150 B7 and LLP 0151 B7.
The one DNS hint erases to an empty callback at the sampled cut and
changes no readiness under LLP 0162 B11. Every item body here is
nonempty. A dispatch can advance across several landmarks in one
data callback, with no renderer job between them. Demand and submission
in the root grant map to the prefix ending at row 2, before any later
dispatch in that callback.

LLP 0151 B4 supplies initialized definitions in field order before
each record model. The item cell's model at the stream ID supplies the
iterator-result recipe. At the last definition boundary the selected
ordinal is still pending if reserved. In the adjacent word, the first
model fills only the first ordinal. The direct text in the third word
fills its ordinal at its own text dispatch. The close loop supplies the
terminal recipe and services reserved surplus sites in ordinal order.
Surplus requests made after close use the closed fast path. EOF follows
the complete word and preserves all four results. This uses LLP 0151
B8 and LLP 0155 B3–B6. There is no separate return writer in these
words. The readiness model abstracts an available recipe and an
initialized result to the same value token.

### B2: Carry each React registration to the final tree

Prose-only. Use LLP 0254 B2–B3 with the writers in B1. Capture each
returned chunk at its call ordinal and pass the complete stable list
to the one default root submission. A submitted position can suspend
while reserved, initialize an unread recipe at a later attachment,
or read a fulfilled result directly. Demand and submission may run
in the root grant or in independent host continuations under the
same job boundary as LLP 0254 B2.

For an actual registration, select its position and one entry in its
resolve list. A pending registration gets one grant during the
writer dispatch. An attachment to a ready record or terminal recipe
initializes it synchronously and grants within that call, with every
definition already initialized. Later attachments get the same
settled result. LLP 0160 B2–B4 and LLP 0162 B3 and B11 supply those
forms and the grant arguments. The React `noop` and `onResolution`
callbacks return normally. The ping and retry settle callbacks resolve
native promises. Their reactions and the resulting render and commit
work run in later jobs. Projecting out the other registrations
preserves the selected grant and all four result values because these
callbacks do no Flight writes or demand and an earlier parse of the
same recipe yields the same settled result. No registration is owed
on a position that React reads already fulfilled.

Each primary reads `done` and, for a yield, the string in `value` or
its literal own field `leaf`, or the literal own fields `x` and `y`
with a fixed separator. The done positions use literal text. These
reads use LLP 0162 B5–B6 and B11. Stable fulfillment and the fixed
host tree give the all-primary sample by LLP 0162 B4 and B7.
Reads and commits at separate positions project to the final reads
and final commit because each earlier value stays fixed. Under the
owed transport, demand, submission, native reaction and React
service premises, every owed position becomes readable and the
container reaches that sample.

## Boundary contract

Use the pinned production webpack Node client and DOM renderer, the
existing single-shot successful producer and complete receipt
premises, and LLP 0162 B1–B8 and B11, including stable receipt and
the B11 host premises for the DNS hint. Use only the renderer-owned
attachments to the result positions. Timing of fallbacks, wrapper
reflection and host hint effects are outside the container observation.

## Sources

LLP 0150 B7, LLP 0151 B4, B7–B8 and B14, LLP 0155 B3–B6, LLP 0160
B2–B4, LLP 0162 B1–B8 and B11, and LLP 0254 B1–B3.

## Invariants

- INV-DEMANDRENDERRECORD TLA tree/l4/flight-wire/FlightDemandRender.tla#RecordReadiness

B1 checks the order of the authored definition and writer landmarks,
and that the prefix has reached the writer before a readable yield
or grant. The definition table is fixed per word. It carries no
independent decoder state. The existing LLP 0254 position, stability,
commit and fairness properties also run on all three profiles.

## Model

[FlightDemandRender](../tree/l4/flight-wire/FlightDemandRender.tla)
uses the item labels, close point and demand count from
`FlightIteratorCallbacks`. The new readiness table binds those
labels to the complete regular prefix. The model checks a single
arbitrary actual registration and all four final reads. Its abstract
prefix groups and fair host actions overapproximate the sampled
Node and React jobs.

## Rulings

The bounded Composition and [Q61](0003-sources-and-rulings.explainer.md#q61) ruling holds for these three words,
the fixed four-position renderer program and the final container
under the boundary contract. It uses the existing read rules and
leaves the optional Q61 read-syntax lift frozen.

The full direct callback program in LLP 0151 B14 remains a separate
result. For a combined program, the first remaining obligation is
an admitted projection through the user callbacks, including nested
same-cell attachment and the independently scheduled native
subscription, alongside React's actual registrations. This ruling
does not cover additional words or renderer observations.

## Verification and completion

The primary config selects `hint`, which disables the record-specific
guard. Run `pnpm flight demand-render` with the lock-matched worktree,
a new report directory and `--record-yields` to exercise B1.
At `2aea8b65`, the equivalent command was
`pnpm exec sh scripts/check-flight-demand-render.sh` with the same
arguments. Everystate 0.4.7 exhausted 2392/1136, 6134/2285 and
3384/1486 generated/distinct states, with depths 16, 19 and 17,
in table order. Those counts describe the original model.
Use the replay entry point and stamped React artifacts described in
LLP 0254 for the recorded React pin.
The [paired replay](0254-flight-demand-render.explainer.md#record-yield-composition-replay)
exercised 36 positive runs. Coverage samples React's actual
registration, settled wake path and later ping or retry. B2 explains the registration projection for the three checked words.
Identity, delivery and stability for arbitrary concrete React
registrations and schedules outside the replay remain open.
