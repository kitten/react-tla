# Flight mixed iterator site-pair callback bounds

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, LLPs 0156 and 0157, pinned webpack Node main production Flight

## Intent and status

Propose bounded credit for the attachment and callback cells of LLPs 0156
and 0157. Use the four successful root words and fixed call programs of
the [owed-initialization evidence](../docs/support/flight-mixed-owed-evidence.md).
The [site-pair evidence](../docs/support/flight-mixed-site-pair-evidence.md)
gives the source correspondence and replay procedure.

## Behaviour

### B1: Select cells for two registrations

Keep every issued call in the fixed program, all logical dispatch rows,
and healthy EOF. Start at root grant with all readers acquired. Each
of exactly two independently timed registrations selects an issued site.
Allow both registrations on one site and both temporal orders. Each can
be a direct successful listener or a native Promise adoption with one
reaction.

Before local C, a call reserves its handle and ordinal. After C, an
ordinal within the frozen buffer retains that key, including a surplus
reserved by an earlier reader. A call beyond that buffer gets its own
site key. An attachment leaves the selected keys, calls, and row positions
independent of listener timing.

TLA tree/l4/flight-wire/FlightMixedSitePairs.tla#Selection

### B2: Dispatch direct callbacks and queue native reactions

A direct attachment on a ready result runs inline. A pending direct
listener runs when its result is released. Each modeled direct listener
performs one nested direct attachment on the same ready result before
returning. The variant with an ordinary direct listener erases the
nested and return markers, preserving the two top-level registrations.
Pending listeners on one cell run in attachment order. At C,
the terminal is released first, followed by reserved surplus cells in
ordinal order. Definition and writer rows do not release cells.

Each native adoption adds a FIFO assimilation job J1, which attaches its
own resolver or resolves immediately if its result is ready. Resolution
appends its reaction J2. J2 runs only through FIFO service. Direct
listeners and native resolvers share the pending list, and registration
identity is preserved even when both select one cell. Each observer
records its result and the direct return order. Registrations are
independently prescribed and callbacks issue no demand or further adoptions.

TLA tree/l4/flight-wire/FlightMixedSitePairs.tla#Order
TLA tree/l4/flight-wire/FlightMixedSitePairs.tla#JobState
TLA tree/l4/flight-wire/FlightMixedSitePairs.tla#Delivery

### B3: Complete both registrations

Weak fairness of caller issue, each enabled registration, each lane's
dispatch, EOF, and service of the FIFO head suffices for all calls to
issue, EOF to occur, and both registrations to be served.

TLA tree/l4/flight-wire/FlightMixedSitePairs.tla#Complete

## Model

`FlightMixedSitePairs` ranges over both site/kind assignments and
schedules. The row lock keeps each writer/definition block contiguous.
Issue and registration may interleave with dispatch and projected native
jobs. On each row step the order oracle checks the direct delivery
sequence and the appended native jobs as separate projections of the
released listeners. The ordering between a synchronous direct call and
an internal native resolve within that write uses the source argument.
The replay compares direct delivery and native reaction at their
observable boundaries, along with payload, own-property shape, and
JavaScript chunk and result identity.

## Rulings

**LLP 0156 [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) ruling.** Close the successful attachment and
callback cells for the main and alternate single-shot programs with
seven call sites each, under B1–B3.

**LLP 0157 Q69 ruling.** Close the successful attachment and
callback cells for the repeatable main and alternate programs with ten
and seven call sites respectively, under B1–B3. This includes a retained
surplus shared by two readers in main and distinct post-close fast calls.

The bound covers exactly two passive top-level registrations per
execution. The existing designated one-adoption programs and the direct
program with reentrant same-cell attachment retain their separately checked
scope in LLP 0156 B42 and B44 and LLP 0157 B24 and B26. The earlier designated
two-adoption programs retain their scope in LLP 0156 B45 and LLP 0157 B27.
The reentrant `next()` check in
[LLP 0155 B10](0155-flight-iterator-surplus-next.explainer.md#b10-a-bounded-model-of-the-controller-and-its-reader) retains its own
close-wake program. These are fixture bounds. Observer-list cutoffs,
composition, and Q61 lifts remain outside the proposals.

## Verification and completion

This section owns the shared mixed-site-pair model and source replay
recipes. Keep each run tied to its recorded archive and worker arguments.

The [site-pair evidence](../docs/support/flight-mixed-site-pair-evidence.md#checks)
records the exhaustive model result, the independent controls, and the
pinned replay. At evidence commit `4990f804`, use the direct launchers:

```sh
pnpm exec node scripts/check-flight-mixed-site-pairs-tla.mjs "$everystate" 6
pnpm exec node scripts/check-flight-mixed-site-pairs.mjs
NODE_ENV=production pnpm exec node scripts/check-flight-mixed-site-pairs-source.mjs "$artifacts" "$everystate"
```

Use Everystate 0.4.7 and a `.react` directory stamped
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Run LLP reference and pairing checks with the model.

### Replay at `9637fccc`

For the LLP 0156 and LLP 0157 site-pair source runs, use the lock-matched
checkout at `9637fcccd3b7f5898644af5338f4bc4d245b8778` and its Flight
artifacts stamped at `f732f2ad70f3334c7631b4cf7da413b0471521ea`. Set
`artifacts` to that `.react` directory and `checker` to the native
Everystate 0.4.7 executable. Run from that archive:

```sh
NODE_ENV=production pnpm exec node scripts/check-flight-mixed-site-pairs-source.mjs \
  "$artifacts" "$checker"
```
