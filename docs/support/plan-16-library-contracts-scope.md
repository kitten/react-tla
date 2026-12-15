# Plan 16 library-contract validation

Baseline react-tla `38dbbebcb7b8e03cf317c5d7920c876f2b782e7f`.
The [React pin](../../react.sha) is `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`.

## Inventory and boundary

The [core API map](react-api-coverage.md), [renderer map](renderer-api-coverage.md)
and [package map](react-package-coverage.md) identify the API and package
projections and their LLP rules. The [bound audit](plan-12-bound-audit.md)
distinguishes an exhausted profile from a concrete replay. The
[ruling ledger](../../llp/0003-sources-and-rulings.explainer.md#category-counts) retains R-001 on silent store writes, R-008
on publication classes, R-152 on the selector package and R-153 on Row
70. Plan 16 does not grant further Flight delivery coverage.

The bounded inventory below covers public observation contracts and
separates adjacent renderer and composition contracts. Standalone
explorer constants in the leaf contracts supply samples for their own
checks. Caller relations accept independent input domains.

| Interface | Assumptions and exposed observations | LLP reference |
| --- | --- | --- |
| ExternalStoreContract | Cached, readable snapshot equivalence tokens in the selected client profile. Read equality, substitution of subscriptions, request decisions on changed notification or refresh, sampled review and retry. | 0019 B1–B5 |
| ExternalStoresContract | This composition admits nonempty publications of coherent readings of the same store under the mounted, stable-reader profile. Its ordinal is local to observations. | 0043 B5 |
| SuspenseContract | One boundary with supplied readiness and stable identity. Waiting preserves the view, fallback retains identity, and a content reveal requires readiness. | 0020 B1, B2, B5 |
| TransitionsContract | Caller supplies started/unfinished request classes and explicit transition scope. Observes pending, deferred and optimistic values and Action ordering, views and failure. It places no deadline on publication. | 0021 B1–B6 |
| SuspenseTransitionsContract | One stable boundary, caller-supplied class and completion evidence. Retains revealed content for protected work, exposes a complete frame and keeps its identity. | 0044 B5 |
| UpdateQueueContract | Authored updater semantics and complete calculation/submission evidence (Q31), distinct publication classes where required. Publishes an ordered fold over the admitted requests and exposes its quiescent value. | 0010 |
| ChildrenContract, ChildReconcileContract, ContextContract, ContextPropagationContract | Child traversal and identity, or provider/read observations subject to the configured tree and caller-supplied inputs. The coverage map distinguishes public observations from the lower-level tree and propagation state. | 0025, 0018, 0045, 0315, 0325 and API map |
| EffectsContract, RefsContract, EffectsRefsContract, StrictModeContract, ActivityContract, ErrorBoundariesContract | Effect/attachment publication, development replay, hidden or error observations under the topology and phase premises of the paired profiles. Several interfaces include composition-side timing or ownership. | API map entries for effects, refs, StrictMode, Activity, class error boundaries |
| HydrationContract, FizzStreamContract, FizzHydrationContract, FlightServerContract, FlightClientContract, FlightWireContract | Host/input, transport and consumer observations under their framed-stream, delivery and supported-value premises. | Renderer map, 0076, 0080, 0090–0094 and Flight coverage matrix |
| Renderer host and event contracts, Fabric contracts | Renderer-owned protocol, host publication and event handoff, rather than assumptions on ordinary hook callers. | Renderer map and package map, including LLPs 0070, 0072, 0073 and the Fabric and DOM events branches |
| SchedulerContract, RootScheduleContract, RenderPhaseContract, CommitPhaseContract, RenderCommitContract, ConcurrentUpdatesContract, StarvationContract, ReconcilerContract, ScheduleReductionContract | Algorithm, refinement or boundary handoff interfaces. Their names alone do not make them public library interfaces. | LLP 0005 and the paired work-loop, scheduler, reconciler and Flight composition LLPs |

## Library patterns and contract gaps

1. A keyed settings store has two mounted selector subscriptions. Each
   receives all store notifications and independently selects one field.
   A write affecting one field can preserve the other selector value and
   multiple writes can batch. This probes the distinction between source
   snapshots and the values returned by selectors. The same-value
   publication predicate in ExternalStoresContract cannot be assumed
   for different selectors. The library uses ExternalStoreContract's
   snapshot-read and notification predicates and checks a fresh pair at
   its synchronous publication boundary.
2. A client router keeps a cache per route, requests route changes
   through a transition on one stable Suspense boundary, allows a
   second navigation before the first result is ready, and revisits
   the cached route. This probes which guarantees come from Suspense
   and which require the library to preserve its latest route intent
   and associate a result with the correct cache key.

Neither contract promises a deadline, publication per notification,
cache key correctness, cancellation of requests, or freshness of an
old screen between writes and publication. The models expose explicit
drain and publication actions. The zero-budget callers test availability
of their library operations without introducing a liveness premise.

The model boundary is checked transitively. Only the named public
interfaces above used by these patterns, standard TLA+ modules and the
library's own modules appear in the allowed import graph. A lexical
check guards common implementation identifiers in library definitions.
The import check verifies explicit contract paths as well as names.
Pinned replays record the public view and library inputs through the
existing test renderer harness. They take no React-internal fields as
library inputs.
