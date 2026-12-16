# Fabric revision offers and mounting

**Type:** Explainer
**Status:** Active
**Systems:** React Native Fabric
**Date:** 2026-12-12

## Intent and status

Model the environment that consumes the Fabric publication of LLP 0301.
The profile uses one surface, the ordinary revision branch, no override
delegate, and ordered transaction application by the host.

## Behaviour

<a id="b1"></a>
### B1: Keep the newest eligible offer

Publication records a revision as eligible for an offer. The offers can
arrive in a different order. When the model has a pending revision,
`OfferedRevision` requires it to be a published revision above the pulled
base and at least as new as every already offered revision above that
base. The predicate is conditional on a nonzero pending revision.

TLA tree/l4/fabric/FabricSurface.tla#OfferedRevision

<a id="b2"></a>
### B2: Pull and apply in transaction order

A pull takes the pending revision, advances the diff base and appends
that revision to the host's transaction queue. The host applies the head
of the queue. `OrderedMount` requires a strictly increasing applied log
and a strictly increasing concatenation of that log and the queued
revision numbers. Revisions coalesced before pull leave gaps in the log.

TLA tree/l4/fabric/FabricSurface.tla#OrderedMount

<a id="b3"></a>
### B3: A completed mount has its target snapshot

The host starts empty. At a completed mount its direct children match
the snapshot indexed by the last mounted revision. Later pulled or
published revisions can coexist with that host snapshot. The fixed
caller separately checks that its next prescribed step is enabled
at every nonterminal position and that its final host contains `caller`.

TLA tree/l4/fabric/FabricSurface.tla#MountedSnapshot
TLA tree/l4/fabric/FabricSurfaceCaller.tla#CallerSnapshot
TLA tree/l4/fabric/FabricSurfaceCaller.tla#CallerIndependent

## Boundary contract

The publisher supplies complete immutable revisions. The coordinator
owns the pending revision and diff base. The host consumes pulled
transactions in order. Observation is at transaction completion.

## Sources

See the [Fabric source index](../conformance/react-native-source-index.md)
for ShadowTree.cpp, MountingCoordinator.cpp and the platform pull sites.
The native coordinator builds a diff from its pulled base. The model
records a target revision number and makes its snapshot assignment
directly at mount.

## Invariants

INV-HOST and INV-ATOMIC apply at completed transaction boundaries. TLA tree/l4/fabric/FabricSurface.tla#MountedSnapshot

## Model

`FabricSurface` composes the publication, offer and ordered mount
relations in `FabricSurfaceContract`. Individual host mutations and
their diff algorithm are outside the state space. The fixed caller
uses `PrepareChildren` directly with `MaxRevisions = 0` and
`Tags = {"caller"}`, then publishes, offers, pulls and mounts.
Enabledness of those steps permits the word. Both specifications
allow stuttering without fairness, so eventual offer, pull and mount
are outside their guarantees.

## Rulings

[R-111](0302-fabric-mounting.explainer.md#r-111) records the checked bound.

## Verification and completion

Run the two `FabricSurface` profiles in LLP 0301 and
`pnpm check --workers 1 --only FabricSurfaceCaller`.
In either ordinary profile, publish twice and offer revision 2 before 1.
Offering 1 before the pull leaves 2 pending, and offering 1 after
pulling 2 leaves the base at 2. Offering and pulling each revision in
order before mounting gives two outstanding transactions and exercises
application in order. Pulling a nonempty snapshot and mounting it gives
a witness for the host check. The offer, order and snapshot predicates
reject controls that accept a stale offer, apply the newest transaction
first or retain stale host output. The caller controls impose the zero
explorer budget on preparation or retain the old host.

For the historical Fantom observation, use an isolated checkout of
`6cf20f7a6fe35b0196c2732baf9827aca3a1f4f7`. Its launcher validates both
source heads and its React Fabric build stamp. The historical React pin
is `f732f2ad70f3334c7631b4cf7da413b0471521ea`. The current launcher
requires the current `react.sha` and a matching Fabric build.

In the historical checkout, install the lockfile, run `pnpm build:react`
and then `sh scripts/build-fabric.sh`. In the current checkout the Fabric
target is `pnpm build fabric`. In a disposable React Native checkout under
`TMPDIR` at `react-native.sha`, prepare the native Fantom tester and
JavaScript dependencies following the [Fantom build notes](0302-fabric-mounting.explainer.md#fabric-replay).
If the Hermes compiler placeholder needs resolution, install the
historical version with
`corepack yarn workspace react-native add hermes-compiler@260318099.0.9 --exact`.
The replay executes JavaScript directly on the native tester. Build
the JavaScript codegen with `corepack yarn --cwd packages/react-native-codegen build`
and the tester with `corepack yarn workspace @react-native/fantom build`.
If dependency installation edits tracked manifests or the lockfile,
restore those files in the disposable checkout after installing and
building. The launcher requires a clean tracked React Native tree.

From the selected react-tla checkout, with `rn_source` set to that
disposable React Native checkout, capture the launcher output:

```sh
pnpm exec node scripts/run-fabric-fantom.mjs "$rn_source" .react/source > fabric.log
```

To recheck a saved log from either launcher with the current model,
run `pnpm exec node scripts/replay-fabric-trace.mjs fabric.log`.
This requires all four JavaScript mode and policy combinations.

The runner validates the observed completed mounts for two children,
their reversal and an empty root, in both JavaScript modes and event
policies. With React Native `f10676275fa7b6e0c56632e6b0fe6742b1887c09`,
the historical React pin and the refreshed pin
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` each passed all 20 fixture
cases and 24 positive and 24 negative trace checks. The 20 logged
observations were identical across the two React pins for these cases.

In the surface replay each publication is followed by one offer,
one pull and one mount. Reordering, coalescing and an outstanding
pulled queue are model cases. Platform diff correctness, layout,
inter-mutation observations and the separate React revision branch
require further evidence.

<!-- Ruling records -->

## R-111

Plan 10, Q69. FINITE FABRIC PUBLICATION AND MOUNTING. Credit the
`DraftWellFormed`, `WholePublication`, `OfferedRevision`,
`OrderedMount` and `MountedSnapshot` in [FabricSurface.cfg](../tree/l4/fabric/FabricSurface.cfg)
and its [alternate](../tree/l4/fabric/FabricSurface.alt.cfg). Everystate
0.4.7 exhausted 9,126 distinct states with two child identities and
three revisions, and 87 states with one identity and two revisions.
The [fixed-word caller](../tree/l4/fabric/FabricSurfaceCaller.cfg)
exhausted six states for one publication at zero explorer budget. The isolated
controls reject duplicate or partial publication, stale offers,
out-of-order mounts and stale mount observations.

The checked profiles assume one ordinary surface with ordered
transaction application and permit delayed offers and pre-pull
coalescing. The separate Fantom trace runner covers completed pinned mounts for two
ordered children, their reversal and an empty root. Coalesced or
out-of-order offers are model coverage. No cutoff covers larger or
nested trees, independent surfaces, revision-branch overrides or
observations between individual platform mutations.

## Fabric replay

Separate completeRoot offers, pulled transactions and ordered host
application. A competing native commit can coalesce offers. A clone
may patch retained holder keys even when it never commits. Check
holder, candidate and published observations separately. Run both event
priority policies, allowing the native target or payload to disappear.

Build React at `react.sha` using the existing React build setup and run
`pnpm build fabric`. In a disposable React Native checkout
under the temporary directory, use the pin in `react-native.sha`, install
the upstream source dependencies, and build Fantom's OSS tester with
`corepack yarn workspace @react-native/fantom build`. Use an available
Android SDK CMake version if the default SDK installation is read-only.
The local run used CMake 3.22.1 and the Hermes runtime built from the
sources selected by the native pin. Bootstrapping the upstream checkout
required resolving its placeholder Hermes compiler version to
`260318099.0.9`. The replay uses a JavaScript bundle and does not run the
Hermes bytecode compiler.

Run `pnpm exec node scripts/run-fabric-fantom.mjs <rn-source> .react/source`.
The runner selects React from its pin for the temporary bundle, probes
the Fabric publication and ordinary update request seams, and uses
Metro's direct build so the disposable checkout needs no live watcher
notification. It restores the checkout files when it exits. It replays
the observed mounted child sets, imperative prop observations and
event update lanes and coalesced deliveries with Everystate, with a negative control for each
trace. Fantom runs both event policies with development and production
JavaScript over the same native tester. The traces are generated per run.

The finite scopes, counts, runtime observations and open extensions are
recorded in [R-111–R-114](0302-fabric-mounting.explainer.md#r-111).
