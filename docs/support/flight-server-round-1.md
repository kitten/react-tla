# Plan 9 round 1 evidence

## Selection and builds

`pnpm view react-server-dom-unbundled versions` returned only
`0.0.1-security`. The query at `19.3.1` found no matching version.
The registry supplied `react-server-dom-webpack`, `react` and `react-dom`
at `19.3.1`, `react-reconciler` at `0.34.0` and `scheduler` at `0.28.0`.
`pnpm install --frozen-lockfile` succeeded. The unused webpack peer is
optional for this transport-only harness. Existing dependency resolutions
did not change.

`pnpm build:flight` builds the Node server binding and the server-conditioned
React and React DOM bundles from
`f732f2ad70f3334c7631b4cf7da413b0471521ea` in development and production
using the existing experimental React checkout. The probe is restored out
of the checkout after the build. Runtime reports include the loaded bundle
hashes. Release reports verify the complete version tuple before running.

## Conformance

`pnpm check:flight` uses a fresh Node process per target and mode.
Each runs the Node pipeable transport with a stub manifest and an in-process
writable with a one-byte high-water mark and delayed write callbacks.
Each write is fed to the fixture projector in three-byte pieces.
Producer timing is controlled by promise or observed-row checkpoints,
not by a chosen delay between settlements.

| Fixture | Observation in all four builds |
| --- | --- |
| Plain, late pipe | Exactly one root model row and normal end |
| Same-slot retry | Two suspensions, three attempts, one root outcome |
| Out-of-order settle | Root references both promises, the second rejects first, the first later delivers its value |
| Abort pending | The root is retained. A shared error and two aliases cancel the pending results. A repeated abort and late fulfilments add nothing |

The four public replays checked 27 distinct states each. Both pinned work
replays checked 39 distinct states each. All reached the observed end with
empty queues. A deliberately truncated plain trace was rejected by
`Replay`. Both the default checker and TLC 1.7.4 agreed. The release never
uses internal probes. The projector is for these benign textual fixtures,
not a decoder of the Flight grammar.

## Model checks

The existing `scripts/check.mjs` runner, scoped to a temporary copy of this
leaf, passed four configurations and caught seven model mutants. TLC 1.7.4
also checked the four configurations independently.

| Configuration | Generated | Distinct | Depth | Left on queue |
| --- | ---: | ---: | ---: | ---: |
| Work model and refinement | 358932 | 186370 | 33 | 0 |
| Public contract | 464 | 332 | 8 | 0 |
| Alternate public bounds | 1464 | 1011 | 10 | 0 |
| Explicit caller at zero exploration budget | 7 | 7 | 7 | 0 |

Vitest passed all 88 tests and the checker self-test passed all 20
controls. Pairing covers 372 properties and the LLP reference check covers
419 references. Raw local evidence and an audit checksum manifest are under
`.react/flight-r1/`. The existing gate and its snapshots are unchanged.
The round does not rerun the previous full gate, queue identity sweep, or
the Plan 8 TLC checks. No client, wire, action or exit review work is
included.
