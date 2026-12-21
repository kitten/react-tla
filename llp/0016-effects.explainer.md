# Effects

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, effects

## Intent and status

Model one component's bounded effect list. Keep the rule as
a public contract a library can assume, in setup, cleanup, dependency,
layout, and passive vocabulary. The contract does not name fiber fields.

Use EffectsContract through the [audited consumer table](0331-contract-catalogue.guide.md)
for Mount, Update, Unmount and Passive. Other helper definitions belong to
the internal refinement unless the table admits them.

For commit errors see [LLP 0477](0477-commit-errors.explainer.md).
The ordinary lists below assume returning callbacks. The separate
caller checks partial setup lists and cleanup after a synchronous throw.

## Behaviour

<a id="b1"></a>
### B1: Mount runs setup

Mount runs setup for every effect on the list. It does not run cleanup.
A layout effect's setup is on the layout list. A passive effect's setup is
on the passive list. Effects run in list order. An empty slot is not an
effect.

TLA tree/l0/effects/Effects.tla#mountRunsSetup
TLA tree/l0/effects/EffectsContract.tla#MountRunsSetup

<a id="b2"></a>
### B2: Equal deps skip cleanup and setup

An update whose dependency is identical does not run cleanup or setup for
that effect. The cleanup installed by the earlier setup stays installed.
The standalone explorer supplies a dependency per slot in `0..MaxDep`.
Direct callers of `Mount(values)` and `Update(values)` supply that vector
themselves. The actions normalize absent slots to zero and store the
supplied values for present slots.
The primary config admits 0, 1, and 2. The alternate config admits only 0
and 1. Equality is identity, which agrees with Object.is for these values.
An omitted dependency list never compares equal. Decided dependency domain: that
missing list is not this leaf.

TLA tree/l0/effects/Effects.tla#equalDepsSkip
TLA tree/l0/effects/EffectsContract.tla#EqualDepsSkip
TLA tree/l0/effects/EffectsContract.tla#DependenciesWithinBound

<a id="b3"></a>
### B3: Changed deps run cleanup, then setup

An update whose dependency differs runs that effect's cleanup, then its
setup. On one list, every cleanup of the commit comes before every setup,
and both are in list order. The layout list holds the layout effects. The
passive list holds the passive effects, and this leaf runs it only after
the layout list of the same commit.

The cleanup-before-setup rule here applies to one component. The render
and commit model (INV-EFFECTS) governs phase order across the tree.
It reconciles children-before-parents ordering with the deletion
comment.

TLA tree/l0/effects/Effects.tla#cleanupThenSetup
TLA tree/l0/effects/EffectsContract.tla#CleanupThenSetup
TLA tree/l0/effects/EffectsRefinement.tla#RefinesEffectsContract

<a id="b4"></a>
### B4: Unmount runs cleanup

Unmount runs cleanup for every effect whose setup has run. It does not run
setup. Layout cleanups are on the layout list. Passive cleanups are on the
passive list. An effect that was skipped by equal deps is still cleaned up,
because its earlier cleanup is still installed.

TLA tree/l0/effects/Effects.tla#unmountRunsCleanup
TLA tree/l0/effects/EffectsContract.tla#UnmountRunsCleanup

<a id="b5"></a>
### B5: A passive effect is not on the layout list

The layout list contains only layout effects. The passive list contains
only passive effects. A passive effect does not run while the layout list
runs. Insertion effects are a third kind. This leaf does not model them.
Decided effect kinds: kinds stay layout and passive. Insertion belongs with
mutation-before-layout in render and commit.

TLA tree/l0/effects/Effects.tla#passiveNotInLayout
TLA tree/l0/effects/EffectsContract.tla#PassiveNotInLayout

<a id="b6"></a>
### B6: Fixture traces are behaviours of the model

An arrange, mount, update, unmount, and passive trace is well typed. A
behaviour that consumes the whole trace is witnessed by a counterexample to
`NeverAccepted`. The committed observation is the happy path. The other
fixtures are checked by the leaf's trace checker, and the gate replays
them on React.

List codes are 1, 2, and 3 for cleanup of the three effects, and 4, 5, and
6 for setup. 0 is an empty slot at the end of the list.

TLA tree/l0/effects/TraceEffects.tla#WellTyped
TLA tree/l0/effects/TraceEffects.tla#NeverAccepted

## Sources

- B1, B2, B4, B5, COMMENTED. `Source packages/react-reconciler/src/ReactFiberHooks.js:2638@f732f2ad70f3`
  records a mount effect to run.
  `Source packages/react-reconciler/src/ReactFiberHooks.js:2663@f732f2ad70f3`
  skips an update when the deps compare equal, and
  `Source packages/react-reconciler/src/ReactFiberHooks.js:491@f732f2ad70f3`
  uses Object.is for each dependency.
  `Source packages/react-reconciler/src/ReactFiberHooks.js:2677@f732f2ad70f3`
  runs the effect when they differ.
  `Source packages/react-reconciler/src/ReactHookEffectTags.js:19@f732f2ad70f3`
  and
  `Source packages/react-reconciler/src/ReactHookEffectTags.js:20@f732f2ad70f3`
  are the layout and passive kinds. Decided dependency domain: a missing deps list is a
  different input shape.
  Insertion is
  `Source packages/react-reconciler/src/ReactHookEffectTags.js:18@f732f2ad70f3`
  and is closed by effect kinds: this leaf does not model insertion.
- B3, DERIVED. @ref LLP 0486#invariant-catalogue. One component's lists
  run cleanup before setup.
  `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:118@f732f2ad70f3`
  states that destroys run before creates, and
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4734@f732f2ad70f3`
  runs passive cleanups before passive setups. The rest of the catalogue
  entry, including deletion order, is render and commit and single-component ordering.
- B6, DERIVED. The fixture checker accepts a trace when the model can
  follow it and the list codes match.

## Invariants

- INV-EFFECTS — TLA tree/l0/effects/Effects.tla#cleanupThenSetup
- INV-EFFECTS — TLA tree/l0/effects/EffectsContract.tla#CleanupThenSetup

## Model

The algorithm model is one component and three slots. A slot is absent,
layout, or passive. `arrange` fixes the slots. `mount` stores each
dependency and runs setup. `update` compares dependencies by identity.
`unmount` runs cleanup. Each of those three writes the layout list and
clears the passive list. `passive` then writes the passive list. The next
mount, update, or unmount waits until that passive list has run. Leaving
the passive list pending is closed by passive-list closure: an open flush belongs to
commit-phase scheduling, recorded in LLP 0015.

`installed` means setup has run and cleanup has not. Equal deps leave it
set. Changed deps clear it and set it again. Unmount clears it. After the
passive list of an unmount, the component is gone, so deadlock checking is
off for that end.

`EffectsContract` is the assumption a library imports. With explicit bounds,
`MaxSlots` and `MaxDep` are natural numbers. Supply one legal kind per
slot to `Place` and one dependency token per slot at mount or update.
Use `Passive` after each of mount, update and unmount, including an empty
passive list, to discharge the layout stage.
A slot's cleanup code is its one-based index
and its setup code is that index plus `MaxSlots`. Each event list is
padded with zeroes to twice `MaxSlots`. The primary config keeps three
slots and a maximum dependency of two. The alternate checks four slots
and a maximum dependency of one. `EffectsRefinement` collects the three
concrete slots and event codes into contract vectors. The property checks
the contract's initial state and every concrete transition against its
next-state relation with stuttering on the concrete tuple. This gives a
one-way safety check at three slots and dependency tokens 0 through 2.
The alternate explores the public contract independently.
Children before parents, mutation before layout, layout before paint, and
passive effects of commit N before commit N+1 are render and commit (INV-EFFECTS).
This leaf does not implement INV-STARVE or the R-003 qualification of
INV-ATOMIC.

Strict double-invoking is the strict-mode leaf, not this one. The trace
alphabet is arrange, mount, update, unmount, and passive. Fixtures:
`happy-path`, `same-deps`, `changed-deps`, `unmount-cleanup`,
`passive-not-in-layout`, `layout-order`, and `present-zero-dependency`.

## Rulings

R-061 records the omitted-empty-list model error.

## Verification and completion

Run
`react-tla check --only Effects --only EffectsContract --only EffectsContract.alt --only EffectsRefinement`
for the ordinary profiles and their mutants. Hardcoding the public dependency domain to the primary
range permits a mount with dependency 2 in the alternate config, violating
`DependenciesWithinBound`. Run `node node_modules/@0no-co/react-tla/tree/l0/effects/checks.mjs`
to stage the fixtures against `TraceEffects.trace.cfg`. A witness reaches
the end of the supplied steps and violates `NeverAccepted` while preserving
`WellTyped`. The checker independently reads the witness cursor from zero through
the number of supplied steps, advancing exactly once per state transition.
The effect call lists are host-visible on the
pinned build and on React 19.3.1, in both modes and on both hosts.
The strict gate checks each fixture against the model before the host
replay. The kit matches the arrangement and one list per subsequent
step against the model fixture, with omitted `e` slots set to zero. The call is
recorded on the hook that was installed, so a passive hook and a layout
hook stay on different lists.

The generator enumerates nonempty words through length four over mount,
update, unmount, and flush. Setting a visible component mounts it when
absent, otherwise it updates. The driver observes both the layout list
and the implicit passive flush after each commit. A separate flush of a
settled list and an unmount while detached must both return empty lists.
The 30 words containing only those idle requests are replayed as stutter.
`GeneratedEffectsInput` also proves that none of those 30 can complete
as an active effect sequence in the model.

Each generated case arranges two layout hooks and one passive hook.
The kit checks that arrangement even for idle words.
The first layout hook and the passive hook alternate dependencies 1
and 2. The second layout hook stays at 1. Each observed list, including
an empty one, is checked for the operation that produced it. On a
remount the one-lifetime model starts fresh after checking the previous
unmount's cleanup, so no suffix is dropped. A mount expects layout
`[4, 5]` and passive `[6]`. The first update expects layout `[1, 4]`
and passive `[3, 6]`, with zero padding. The equal-deps layout hook
contributes nothing to the update. Both an empty changed-deps update
and an extra equal-deps cleanup/setup fail.

<!-- Ruling records -->

## R-061

MODEL-CORRECTION.
Affected rules and checks are LLP 0016 B2 and B6, `TraceEffects.NeverAccepted`.

The generated checker discarded empty cleanup/setup lists. A planted
always-equal dependency comparison passed the generated cases even
though the changed-deps fixture rejected it. The same input now checks
all layout and passive observations, including empty lists. On the pin
the changed first layout dependency produces `[1,4]`; the mutant
produces an empty layout list. See LLP 0016.
