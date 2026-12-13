# Selector subscribers to a settings store

**Type:** Explainer
**Status:** Active
**Systems:** A library using client useSyncExternalStore

## Intent and status

Two readers in one mounted client view select different bits of the same
immutable settings record. The library keeps the subscribe function and both
getters stable. Each write installs the new record and synchronously calls
every active listener. The getters return cached `Object.is` classes,
represented here by scalar bits. React may coalesce the resulting work.

## Behaviour

### B1: Each published selection comes from the store read

`FreshSelection` compares the screen with the projection of
`publishedSource`, the source at the last modeled publication. The two
selections may differ. After a write, the screen may still show the old pair.

TLA tree/l5/library-contracts/SelectorStore.tla#FreshSelection

### B2: Changed readers have an outstanding request

`ChangedReadersOwed` requires a token in `owed` for each reader whose
published selection differs from its selection of the current source. A
notification requests synchronous-priority work for each changed reader.
A later write can restore the published value while its earlier token
remains owed. A publication consumes all outstanding tokens together.

TLA tree/l5/library-contracts/SelectorStore.tla#ChangedReadersOwed

### B3: A caller can write and drain at zero exploration budget

From the mounted initial state, the fixed caller can write settings 1 and
then publish `<<1,0>>`. `CallerCanDrain` checks that `CallerNext` is
enabled at stages 0 and 1 and that the screen is `<<1,0>>` at stage 2.
The caller applies the library actions directly and leaves `left = 0`
throughout.

TLA tree/l5/library-contracts/SelectorStoreCaller.tla#CallerCanDrain

### B4: Apply every captured input and frame in order

`ReplaySelectors` checks B1 and B2 at every accepted prefix and requires
the next row to be enabled whenever rows remain. A `write` applies the
notification step. A `frame` with a request owed applies the full read
guard and clears requests. With no request owed, a frame is admissible
only when it repeats the screen and matches the current pair. A
`drained` row checks the observed pair against both the screen and the
current projection. It leaves the model state unchanged, including `owed`.

TLA tree/l5/library-contracts/SelectorStoreTrace.tla#ReplaySelectors

## Sources

- B1 and B2 use the snapshot-read and request relations of
  @ref LLP 0019#b1 and @ref LLP 0019#b3.
- B3 is a model-derived availability check.
- B4 uses the [library fixture](../tree/l5/library-contracts/replay.mjs) at the
  [React pin](../react.sha). It captures both host child values at every
  publication and after each controlled drain. The pin's listener compares
  the latest getter result with its saved value and requests sync work on
  change. The fixture observes the resulting frames. Request tokens and
  the read source of a publication come from the model.

## Invariants

The initial pair is `<<0,0>>` with `publishedSource = 0` and no requests
owed. `Write` leaves both publication fields unchanged, and `Request`
selects the readers changed relative to the screen. Taking a union with
their tokens preserves earlier requests. `Present` requires a nonempty
`owed` set and applies `Reads` to each component. The token map sends 0
to `off` and 1 to `on`, so equality of tokens gives equality of the bits.
The step stores the resulting pair with the current source and clears
`owed`. There is then no mismatch to account for. Stuttering preserves
both invariants.

In both exploration profiles, `Write(1)` reaches an owed request for
reader 1 with the old screen visible. `Present(<<1,0>>)` exercises the
read guard and records the new source. From the same write prefix,
`Write(0)` restores the published pair while retaining reader 1's token.
`Write(3)` from the initial state exercises both readers, including the
second reader targeted by the dropped-request mutant.

## Boundary contract

The library owns the source record, selector equality and delivery of
notifications. This model begins with both readers already subscribed.
It treats a write and the notification decisions as one step and a
publication as a read of one current record. To check another store,
map each getter to equality tokens that preserve `Object.is`, record which
subscribers actually receive each notification, and relate each observed
publication to the store version it read. Show that every admitted
implementation step projects to a write, a valid publication, or a
stutter. Where writes can interleave with notification or rendering,
justify the atomic projection or model those steps and stale-read
retries explicitly. The L1 same-value publication rule cannot supply
agreement for different selectors.

This profile covers cached scalar selectors in one mounted client view.
Object-valued selector memoization, subscription replacement, silent
writes, multiple roots and hydration need their own premises and
observations. A verifier using this model must supply its own bounds
or prove that its values, reader counts and schedules reduce to the
checked cases. A progress claim also needs assumptions connecting
outstanding work to scheduler service and publication.

## Rulings

[R-161](../docs/support/rulings.md#r-161) records the equality adapter.
[R-163](../docs/support/rulings.md#r-163) records the bounds.
[R-165](../docs/support/rulings.md#r-165) records the stale repeated-frame
control. The wrapped selector package remains outside this profile under
[R-152](../docs/support/rulings.md#r-152).

## Verification and completion

| Profile | Bounds | Distinct states |
| --- | --- | ---: |
| `SelectorStore.cfg` | Values `{0,1,2,3}`, up to five write or publication steps | 110 |
| `SelectorStore.alt.cfg` | Values `{0,1,3}`, up to three write or publication steps | 24 |
| `SelectorStoreCaller.cfg` | Values `{0,1}`, zero explorer budget, two caller steps | 3 |

The counts match the [Plan 16 evidence](../docs/support/plan-16-bound-evidence.ndjson)
on everystate 0.4.7. Deadlock checking is disabled. The specs admit
stuttering and impose no fairness, so availability in B3 does not require
a drain ever to occur. The exploration counts supply no cutoff.

Follow the [setup guide](0001-project-setup.guide.md) for the pinned React
build, then run `pnpm check libraries` for the profiles, public import check,
mutants and trace matching. To see the raw selector word for one mode and
host, run the following from the repository root.

```sh
pnpm exec node tree/l5/library-contracts/replay.mjs development mutation selectors batched
```

Repeat with `production` and `persistence` for the other combinations.
Each of the four 17-row words includes the initial frame and the batches
`[1]`, `[3]`, `[2,0]`, `[0]` and `[3,2]`. The drains show
`[1,0]`, `[1,1]`, `[0,0]`, `[0,0]` and `[0,1]` respectively.
The trace config uses all four settings values and a zero budget.
The cursor advances independently of the explorer and checks the supplied
word, including rejection of an altered drain and an inserted stale frame.
An admissible prefix can pass. Completeness of the capture and the choice
of drain checkpoints come from the fixture.
