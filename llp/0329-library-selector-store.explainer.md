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
The two bits must also decode back to the published settings number.
With an outstanding request and a step remaining, `Next` must admit
a publication of the current pair that clears every request.

TLA tree/l5/library-contracts/SelectorStore.tla#FreshSelection

### B2: Changed readers have an outstanding request

`ChangedReadersOwed` requires a token in `owed` for each reader whose
published selection differs from its selection of the current source. A
notification requests synchronous-priority work for each changed reader.
A later write can restore the published value while its earlier token
remains owed. A publication consumes all outstanding tokens together.
At every prefix with budget left, each configured write must be available
through `Next`. Its request set must be exactly the previous tokens plus
the readers that differ from the published pair. This catches a write
that forgets a token on revert even though the screen is current again.

TLA tree/l5/library-contracts/SelectorStore.tla#ChangedReadersOwed

### B3: A caller can write and drain at zero exploration budget

From the mounted initial state, the fixed caller can write settings 1 and
then publish `<<1,0>>`. `CallerCanDrain` checks that `CallerNext` is
enabled at stages 0 and 1 and that the screen is `<<1,0>>` at stage 2.
The caller applies the library actions directly and leaves `left = 0`
throughout.

The write owes a request for reader one while preserving the mounted
view. The drain must record the new published source and consume that
request. The driver cannot reach the expected screen by skipping an
intermediate position or changing its budget.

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
  publication and after each controlled drain. Both children must be visible
  selector outputs. The pin's listener compares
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

[R-161](0329-library-selector-store.explainer.md#r-161) records the equality adapter.
[R-163](0329-library-selector-store.explainer.md#r-163) records the bounds.
[R-165](0329-library-selector-store.explainer.md#r-165) records the stale repeated-frame
control. The wrapped selector package remains outside this profile under
[R-152](0000-boundaries.explainer.md#r-152).

## Verification and completion

| Profile | Bounds | Distinct states |
| --- | --- | ---: |
| `SelectorStore.cfg` | Values `{0,1,2,3}`, up to five write or publication steps | 110 |
| `SelectorStore.alt.cfg` | Values `{0,1,3}`, up to three write or publication steps | 24 |
| `SelectorStoreCaller.cfg` | Values `{0,1}`, zero explorer budget, two caller steps | 3 |

The counts match the [library contract evidence](../conformance/library-contracts-bound-evidence.ndjson)
on everystate 0.4.7. Deadlock checking is disabled. The specs admit
stuttering and impose no fairness, so availability in B3 does not require
a drain ever to occur. The exploration counts supply no cutoff.

The source suite `pnpm check libraries` uses the [pinned React build](0485-reading-evidence.guide.md#build-provenance)
for the profiles, public import check,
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
The trace model alone admits a prefix. The source suite separately checks
the entire pinned sequence of writes, publications and drain checkpoints,
including the unchanged write without a publication.

### Check a caller outside the workspace

You can check your own observations against four contracts from the
[public allow-list](../src/contracts/public-contracts.mjs).
Run this block from the [installed consumer directory](0483-library-verification.guide.md#install-the-checker)
or the root of a react-tla checkout. Leave `TLA_CHECKER` and
`REACT_TLA_ENGINE` unset for the default checker. The block writes a
caller and its configuration in a fresh directory and copies the four
contracts there using the package exports.
`Replay` is a scratch model. It needs neither a React build nor a trace.

The caller writes one bit to a store, records whether it requested a
refresh, then reads the store. Both starting bits and both writes are
possible, including an unchanged write. Next it starts an independent
navigation like the one in [LLP 0330](0330-library-cache-router.explainer.md).
Request 2 keeps page 11 visible at boundary 1 until page 12 is ready.
The caller produces these observations without consulting the contracts.
The invariants project them onto the public relations.

- `Snapshot` preserves `Object.is` equality on the two ordinary bits.
  Neither string token collides with the unreadable marker `"throws"`.
  Passing integers directly makes the checker compare unlike domains
  when it tests for that marker.
- Check notifications at stage 1 and reads at stage 2. The guards keep
  each projection on the record shape that supplies its fields.
- Check pending work and frame changes only at publications (3 and 5).
  The unfinished set contains request 2 at retention and is empty at
  reveal. The input, base, optimistic value and action flag stay fixed.
  At reveal, `ShowContent` checks readiness and boundary identity through
  the contract. The caller separately requires the requested page value.

```sh
(
set -eu
work=$(mktemp -d)

cat > "$work/Replay.tla" <<'TLA'
---- MODULE Replay ----
EXTENDS Naturals
VARIABLES stage, source, observation, screen, previous, ready
vars == <<stage, source, observation, screen, previous, ready>>

Store == INSTANCE ExternalStoreContract
  WITH Snapshots <- {"off", "on"}, Subscriptions <- {}, observation <- observation
Boundary == INSTANCE SuspenseContract
  WITH Identities <- {1}, observation <- screen
Transition == INSTANCE TransitionsContract
  WITH Values <- {}, Requests <- {2}, MaxCallbackCount <- 0,
       MaxOptimisticLength <- 0, WaitingQueueLength <- 0, observation <- screen
Frames == INSTANCE SuspenseTransitionsContract WITH visible <- screen

Snapshot(bit) == IF bit = 0 THEN "off" ELSE "on"
Frame(value, pending) ==
  [view |-> "content", identity |-> 1, value |-> value, pending |-> pending]
PublicFrame(f) ==
  Frames!Frame(f.view, f.identity, f.value, f.pending, 0, 10, 10, FALSE)

Init ==
  /\ stage = 0 /\ source \in {0, 1} /\ observation = [kind |-> "idle"]
  /\ screen = Frame(11, FALSE) /\ previous = screen /\ ready = FALSE

Write(bit) ==
  /\ source' = bit
  /\ observation' = [kind |-> "notify", before |-> source, current |-> bit,
                     requested |-> source # bit]
  /\ UNCHANGED <<screen, previous, ready>>
Read ==
  /\ observation' = [kind |-> "read", returned |-> source]
  /\ UNCHANGED <<source, screen, previous, ready>>
Present(f) ==
  /\ previous' = screen /\ screen' = f
  /\ UNCHANGED <<source, observation, ready>>
Settle ==
  /\ ready' = TRUE
  /\ UNCHANGED <<source, observation, screen, previous>>

Next ==
  /\ stage < 5 /\ stage' = stage + 1
  /\ CASE stage = 0 -> \E bit \in {0, 1}: Write(bit)
       [] stage = 1 -> Read
       [] stage = 2 -> Present(Frame(11, TRUE))
       [] stage = 3 -> Settle
       [] stage = 4 -> Present(Frame(12, FALSE))
Spec == Init /\ [][Next]_vars

Request ==
  IF stage = 1 THEN
    /\ observation.kind = "notify"
    /\ Store!Request(Snapshot(observation.before), Snapshot(observation.current),
                     observation.requested)
  ELSE TRUE
Reads ==
  IF stage = 2 THEN
    /\ observation.kind = "read"
    /\ Store!Reads(Snapshot(source), Snapshot(observation.returned))
  ELSE TRUE
Pending ==
  IF stage \in {3, 5} THEN
    Transition!Pending({2}, IF stage = 3 THEN {2} ELSE {},
                       IF screen.pending THEN {2} ELSE {})
  ELSE TRUE
Allows ==
  IF stage \in {3, 5} THEN
    Frames!Allows(PublicFrame(previous), PublicFrame(screen),
                  "transition", stage = 5)
  ELSE TRUE
ShowContent ==
  IF stage = 5 THEN
    /\ Boundary!ShowContent([identity |-> previous.identity],
          [view |-> screen.view, identity |-> screen.identity], ready, 1)
    /\ screen.value = 12
  ELSE TRUE
====
TLA
cat > "$work/Replay.cfg" <<'CFG'
SPECIFICATION Spec
CHECK_DEADLOCK FALSE
INVARIANTS Request Reads Pending Allows ShowContent
CFG
node --input-type=module - "$work" <<'JS'
import { copyFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkModule } from '@0no-co/react-tla/checker'

const work = process.argv[2]
for (const name of ['external-store', 'suspense', 'transitions', 'suspense-transitions']) {
  const file = fileURLToPath(import.meta.resolve('@0no-co/react-tla/contracts/' + name + '.tla'))
  copyFileSync(file, join(work, basename(file)))
}
const { status, output } = checkModule('Replay.tla', 'Replay.cfg', work)
console.log(output)
process.exitCode = status
JS
echo "Scratch model in $work"
)
```

With everystate 0.4.7 expect 14 distinct states and an empty queue.
For a negative control, replace only `Snapshot(observation.current)` in
`Request` with `Snapshot(observation.before)` and rerun the block. A
changed write still requests a refresh, but the mapping now presents
two equal snapshots. Expect an invariant violation of `Request` (exit 12).
Omit just `Request` from the scratch configuration to check that the other
four invariants still pass.

The `WITH` mappings bind each instance's parameters and variables.
Use only the relations listed for each module in the compiler import
check above. That check scans the repository's library models. The
checker can resolve private helpers in a scratch model too, so check
your imports separately.

This example covers these five steps and their prefixes, without checking
refinement of a complete transition system. Stage 5 is terminal, so
deadlock checking is off. Stuttering is allowed and nothing requires a
read, settlement or reveal eventually to occur. Applying this check to
a library still requires justifying its event mapping, equality classes
and possible interleavings.

<!-- Ruling records -->

## R-161

compiler, MODEL-CORRECTION in the first caller embedding. An integer selector
result sent directly to `ExternalStoreContract!Request` reaches the
comparison to its string `Unreadable` sentinel. Everystate 0.4.7 rejected
the first notification with “Attempted to check equality of integer 0
with non-integer”. Map the two numeric values to `off` and `on` at the
contract boundary. The mapping preserves equality and avoids the reserved
sentinel. At the pin, numeric selectors work in both build and host modes.
Writing settings 1 after 0 changes only the first selected field. The
published pair is [1, 0], so the identical-value predicate of the L1
same-snapshot composition cannot describe two different selectors.
LLP 0329 uses the leaf read and notification relations and checks their
result against the library's own two-field projection. The wrapped
selector package remains outside this profile under R-152.

## R-163

compiler, finite verification. Everystate 0.4.7 exhausted 110 and 24 distinct states for
the selector store, and 465 and 27 for the original cache router.
After correcting the [waiting marker assignment](0330-library-cache-router.explainer.md#verification-and-completion),
everystate 0.4.13 reached 635 and 51 cache router states. Tracking
navigation through a batched return increases those counts to 692
and 56 on the same checker. The first
store profile uses four settings values and five actions. The alternate
uses three values and three actions. The router profiles use three
routes and eight actions, and two routes and five actions. The
zero-exploration callers exhaust three and six distinct states. Their
fixed operations must be enabled. The library suite checks 44 model and
public-contract mutants across the profiles. The
[two-route controls](0330-library-cache-router.explainer.md#verification-and-completion)
include changing retained data in an incomplete router publication and
forgetting a batched return. The pinned replay credits four 17-event
selector words and eight 18-event router words and rejects the four
altered traces. The alternate and zero-budget checks exercise changes
to the finite profile. They do not establish a cutoff for arbitrary
sequences, reader counts or route counts.

## R-165

compiler, MODEL-CORRECTION in the initial selector matcher. After writing
settings 1, a forged repeat of the initial [0, 0] host frame could be
classified as stutter, even if the legitimate [1, 0] frame followed.
The committed pinned replay observes [1, 0] at that publication.
Every captured frame now applies the same read guard when a request is
owed. An identical frame without an owed request must still match the
selected pair. The altered word inserts the stale frame between the
same pinned write and publication and is rejected by ReplaySelectors.

## Public contract inventory

Use the [contract catalogue](0331-contract-catalogue.guide.md), the
[public allow-list](../src/contracts/public-contracts.mjs), and the
[API](../tree/l5/api-coverage/react-api-coverage.md),
[renderer](../tree/l5/api-coverage/renderer-api-coverage.md) and
[package](../tree/l5/api-coverage/react-package-coverage.md) maps to
separate public library interfaces from composition and renderer contracts.
The [audited table](0331-contract-catalogue.guide.md) lists the public
contracts. SelectorStore and [CacheRouter](0330-library-cache-router.explainer.md)
use four of them across the two library models: `ExternalStoreContract`,
`SuspenseContract`, `TransitionsContract` and `SuspenseTransitionsContract`.
These checks cover the library patterns and their stated premises.
They do not run React Compiler. Renderer host contracts remain internal.

| Interface | Assumptions and exposed observations | LLP reference |
| --- | --- | --- |
| ExternalStoreContract | Public library interface. Cached, readable snapshot equivalence tokens in the selected client profile. Read equality, substitution of subscriptions, request decisions on changed notification or refresh, sampled review and retry. | 0019 B1–B5 |
| ExternalStoresContract | Public library interface for identical getters. This composition admits nonempty publications of coherent readings of the same store under the mounted, stable-reader profile. Its ordinal is local to observations. | 0043 B5 |
| SuspenseContract | Public library interface. One boundary with supplied readiness and stable identity. Waiting preserves the view, fallback retains identity, and a content reveal requires readiness. | 0020 B1, B2, B5 |
| TransitionsContract | Public library interface. Caller supplies started/unfinished request classes and explicit transition scope. Observes pending and deferred values (contract catalogue). It places no deadline on publication. | 0021 B1–B6 |
| SuspenseTransitionsContract | Public library interface. One stable boundary, caller-supplied class and completion evidence. Retains revealed content for protected work, exposes a complete frame and keeps its identity. | 0044 B5 |
| UpdateQueueContract | Public library interface (public contracts). Authored updater semantics and complete calculation/submission evidence (calculation evidence), distinct publication classes where required. Publishes an ordered fold over the admitted requests and exposes its quiescent value. | 0010 |
| StrictModeContract | Public library interface (public contracts). Development double-render and mount effect replay observations and callback ordering for one visible function component. | 0024 |
| RenderCommitContract | Public library interface (public contracts). Ordered snapshot commit windows (`Begin`, `Mutation`, `Layout`, `Passive`, `Paint`) and effect traversal ordering without an exploration budget. | 0040 |
| ReconcilerContract | Public library interface (public contracts). Composed reconciler request, publication, layout, passive and paint transitions over keyed children, context and external store reads. | 0060 |
| ChildrenContract, ChildReconcileContract, ContextContract, ContextPropagationContract | Public library interfaces. Child traversal and identity, or provider/read observations subject to the configured tree and caller-supplied inputs. The coverage map distinguishes public observations from the lower-level tree and propagation state. | 0025, 0018, 0045, 0315, 0325 and API map |
| ActivityContract | Public library interface (contract catalogue). Visibility, stable effect edges, retained integer updates and keyed token continuity. | 0022 B1–B3 and R-357 |
| MemoContract | Public library interface (contract catalogue). Default memo eligibility and the projected prop identities of a retained row. | 0317 B4 |
| UseReducerContract | Public library interface (contract catalogue). Ordinary mount and one measured batch over caller-supplied pure operations. | 0333 B5 |
| EffectsContract, RefsContract, EffectsRefsContract, ErrorBoundariesContract | Public library interfaces. Effect/attachment publication, error observations under the topology and phase premises of the paired profiles. Several interfaces include composition-side timing or ownership. | API map entries for effects, refs, class error boundaries |
| HydrationContract | Public interface for region observations. | 0076 |
| DOMHostContract, DOMDispatchContract, DOMEventPriorityContract | Bounded public relations for a settled container, a supplied dispatch path and an isolated priority request. The caller must provide the matching host and event inputs. | 0073, 0308, 0309 and 0331 |
| FizzStreamContract, FabricSurfaceContract | Bounded public relations for logical Node stream events with supplied readiness, or replacement of one surface’s direct children. No byte timing or mount guarantee. | 0077, 0301 and 0331 |
| FlightTransportContract | Public logical transport for the declared independent string handles, delivery and demand premises. | 0093 B4 and 0331 |
| FizzHydrationContract, FlightServerContract, FlightClientContract, FlightWireContract, HostConfigContract and remaining renderer helpers | Implementation interfaces. No general transport, host or event assumptions for ordinary hook callers. | 0070, 0080, 0090–0094 and 0331 |

The selector and cache router examples do not promise a deadline, publication per notification,
cache key correctness, cancellation of requests, or freshness of an
old screen between writes and publication. The models expose explicit
drain and publication actions. The zero-budget callers test availability
of their library operations without introducing a liveness premise.

The model boundary is checked transitively. The import graph permits
the interfaces listed in the [contract catalogue](0331-contract-catalogue.guide.md)
and admitted by [public-contracts.mjs](../src/contracts/public-contracts.mjs),
standard environments, standard TLA+ modules and the library’s own modules.
Ordinary hook callers cannot assume renderer behavior from a hook alone.
Using a renderer relation requires its own inputs and scope premises. A lexical
check guards common implementation identifiers in library definitions.
The import check verifies explicit contract paths as well as names.
Pinned replays record the public view and library inputs through the
existing test renderer harness. They take no React-internal fields as
library inputs.
