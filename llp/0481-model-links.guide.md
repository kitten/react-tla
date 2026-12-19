# Following the links between React models

**Type:** Guide
**Status:** Active
**Systems:** Proof lookup, public boundaries and composition

## Five ways to use the package

This review translates LLP 0000, LLP 0002 and the consumer decisions in
LLP 0003 into five practical tests. Start in an installed package. For
source comparisons, use the prepared workspace described in LLP 0001.

| Task | First step | Where the evidence stops |
|---|---|---|
| Find what React promises | `pnpm exec react-tla explain useState`, then follow a property key | Check the source grade, profile and bounds before relying on the claim. |
| Reproduce an observation | `pnpm exec react-tla conformance --source release --mode production --leaf strict-mode` | Release observations are black-box. A pin comparison needs the matching build. |
| Check a fork | Follow [an adapter session](0002-using-llp-in-react-tla.guide.md#follow-an-adapter-session) | Declare the version and projection. Protocol 1 cannot attest private lane selection. |
| Compose a library | `pnpm exec react-tla explain SelectorStore#FreshSelection`, then [the two-reader example](0329-library-selector-store.explainer.md) | Audit the boundary and supply every premise. Captures test individual words. |
| Evaluate a rewrite | `pnpm exec react-tla explain UpdateQueueRefinement#RefinesPublicContract` | Match initial states, step mapping, bounds and progress. A failing mutant tests sensitivity only. |

The comparison point was graphql-tla at b74c41c1, especially its route
from a fixture through an adapter to checks and reference evidence.
Here a concrete word goes through a harness or adapter to a trace profile.
A checked property leads back to its LLP, premises, negative controls and
reproduction command. The missing link was a way to follow the adjacent
models and distinguish an import from a usable caller.

## Following a property

Use `pnpm exec react-tla explain` with one exact key from this diagram.

```
UpdateQueueRefinement#RefinesPublicContract       queue projection
FirstPublication#PublishedQueue                 first common publication
ReconcilerHostBridge#RefinesReconcilerAndHostContracts  renderer boundary
FlightSuspenseBridge#RefinesFlightAndSuspenseContracts  row to reveal
CacheObservations#DefaultMemoAgreement          restricted comparator
```

The Imports and Used by lines report immediate dependencies and up to
three reverse links. Follow the file to its substitutions and checked
property. Only an explicit simulation or common invariant licenses
transporting a result. The lines above are separate proof entry points.

The inventory over tree and public has 665 unique modules, 693 directed
local import edges and 212 components ignoring direction, including 179 singletons.
The 29 contracts and 16 environments occupy 2 static components.
The generated ordinary click caller (LLP 0458) connects DOM dispatch to
event priority and joins the public graph. The cache example joins the memo contract only
when comparison on the observed pair agrees with equality (LLP 0455).
Disconnected wire and host examples remain local. Shared reachability
in this graph proves neither trace inclusion nor fairness. For the 253
pair dispositions and restricted cutoff see LLPs 0468 and 0480.

## Checking a changed property

A selected mutation runs in an isolated directory with the entry module
and its transitive imports in their original relative locations. Changes
to the import list use a full copy so a new dependency can still resolve.
Resolve the temporary root first. On macOS the temporary path beginning
with /var can otherwise disagree with a real path under /private/var.
A missing dependency is a setup failure and cannot count as detection.

## R-420

MODEL-CORRECTION in the consumer evidence index. A direct import was being
presented as a reusable example even when the public audit rejected the
file. FirstPublication calls `ErrorBoundariesContract!Init`, outside the
admitted surface. It remains useful as a checked internal profile.
Of 110 primary non-trace direct importers, 34 pass individual boundary
audit. Of these, 21 have notices or required premises. The other 76
include the six group implementations. Use their named joint profiles
with exact group matching, with every premise and the selector adapter where required.

This register drives the Example caller labels. The test re-audits each
direct importer as a separate caller. Counts describe the audit response,
not proof of the obligations. Re-audit after changing any caller.

| Module | Notices | Required premises |
|---|---:|---:|
| ActionQueueCheck | 1 | 0 |
| BoundaryActionRoute | 1 | 0 |
| CacheObservations | 1 | 3 |
| CacheRouter | 1 | 0 |
| DOMDispatchLibrary | 0 | 1 |
| DOMEventPriorityLibrary | 0 | 1 |
| DOMHostLibrary | 0 | 1 |
| EffectEvent | 0 | 0 |
| ErrorBoundaries | 0 | 0 |
| ErrorBoundariesReconcilerComposition | 1 | 0 |
| FabricSurfaceLibrary | 0 | 1 |
| FizzStreamLibrary | 0 | 1 |
| FlightPanelCaller | 0 | 3 |
| HiddenBatchComposition | 1 | 0 |
| HookObservations | 0 | 0 |
| InterruptSelection | 0 | 2 |
| ProfilerCommit | 0 | 0 |
| ResourceAttempt | 1 | 0 |
| RootEnvironmentCheck | 0 | 0 |
| SchedulerProgress | 0 | 7 |
| SelectorStore | 0 | 0 |
| ServerSnapshot | 0 | 0 |
| StoreBoundary | 1 | 0 |
| StorePublication | 0 | 0 |
| StrictModeReconcilerComposition | 1 | 1 |
| StrictModeResiduals | 0 | 0 |
| SuspenseEnvironmentCheck | 0 | 0 |
| SuspenseTransitionsEnvironmentCheck | 0 | 0 |
| TransitionScheduleCheck | 1 | 0 |
| UpdateQueueClassSelectionCheck | 0 | 3 |
| UpdateQueueEnvironmentCheck | 0 | 3 |
| UpdateQueueLibrary | 0 | 1 |
| UseReducerBailout | 0 | 0 |
| ViewTransitionCommit | 0 | 0 |
