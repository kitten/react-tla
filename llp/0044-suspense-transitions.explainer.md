# Suspense and transitions

**Type:** Explainer
**Status:** Active
**Systems:** client Suspense, transitions and render/commit
**Date:** 2026-12-04

## Intent and status

One client root and one stable Suspense boundary. Compose the published
boundary and hook observations of [Suspense](0020-suspense.explainer.md)
and [transitions](0021-transitions.explainer.md) with the publication
window of the [render/commit cycle](0040-render-commit-cycle.explainer.md).
No hydration, keyed replacement, nested shell selection, errors, or
scheduler fairness is modeled.

## Behaviour

### B1: signal and retry are separate from revealing content

A blocked attempt may produce a fallback ticket; it cannot produce a
result ticket. Each completion makes work eligible to retry, not ready
to reveal. A retry can find another unresolved resource. Fallback either
has no mounted primary or retains the old identity invisibly. Reveal
requires the resource and Action blockers to be gone. Settling a blocker
does not itself publish. The grey-box trace distinguishes a root ping
from the boundary retries installed when fallback actually commits.

TLA tree/l1/suspense-transitions/SuspenseTransitions.tla#SuspenseHandoff

### B2: keep already revealed content for protected work

On this stable revealed boundary, a blocked transition or deferred read
does not admit a fallback. An urgent render can hide the primary. A
transition that first introduces the boundary can show its fallback
because there is no revealed primary to keep. This says nothing about
falling back on newly introduced nested boundaries.

TLA tree/l1/suspense-transitions/SuspenseTransitions.tla#ProtectRevealed

### B3: action completion is not host publication

The fixture observes immediate `startTransition` calls and their void
return. The model begins at the handoff of already classified work.
Overlapping async Actions contribute two independent completion tokens to
one cohort. The cohort must drain before attempting primary content, and
the content may still suspend. The previously published `isPending`
marker does not clear simply because an Action or resource settles.

An urgent deferred-value preview keeps the old value while publishing
the new input. An optimistic preview folds the change over the latest
base, including an urgent base change during suspension. The result
drops that optimistic layer. The successful `useActionState` pair
finishes serially, passes the first result to the second callback, and
leaves the old state and pending flag visible while the completed result
is blocked by primary content. Serial completion is distinct from
promise resolution. Error routing and failure are not composed here and
remain covered at the transitions leaf.

TLA tree/l1/suspense-transitions/SuspenseTransitions.tla#TransitionHandoff
TLA tree/l1/suspense-transitions/SuspenseTransitions.tla#ActionOrder

### B4: publish the admitted frame as a unit

The render/commit ticket holds the complete observation, including
visibility, identity and hook output. Only mutation publishes it.
Capture, ping, and finishing layout cannot partially change it.

TLA tree/l1/suspense-transitions/SuspenseTransitions.tla#Atomic

### B5: expose a safety contract to callers

The empty projection is the public initial frame. Every changed frame
is a public publication, and other steps stutter. The caller supplies
the work class and whether the publication completes the work. A library
derives these inputs from its request and blocker ledger. In this model,
`Ready` gates admission and `ticketKind = "result"` supplies completion
at mutation. The contract preserves the primary identity, disallows a
protected hide, and disallows publishing a new result before completion
or keeping pending markers on the completed frame. This contract concerns
observed publications and does not promise that the next one will occur.

TLA tree/l1/suspense-transitions/SuspenseTransitions.tla#RefinesPublic

### B6: replay observable boundaries

Replay the selected host frame changes and quiet checkpoints in the
composition. A repeated identical host frame stutters in the projection.
On the pin also verify commit order, the lanes that retain the suspended
work in these fixtures, and throw/listen/ping/retry order. The release
checks make no assertions about internal lane allocation.

TLA tree/l1/suspense-transitions/TraceSuspenseTransitions.tla#NeverAccepted

<a id="b7"></a>
### B7: standard React consumer environment for SuspenseTransitionsContract

`SuspenseTransitionsEnvironment.tla` packages a reusable React Suspense
and transitions consumer environment over `SuspenseTransitionsContract`
with explicit finite bounds (`Identities`, `Values`, and `MaxPublishes`,
Q89). It models urgent and transition requests, readiness settlement,
incomplete pending previews, fallback publication, and result completion
through `SuspenseTransitionsContract`'s admitted public relations
(`Allows` and `Frame`), passing `checkPublicBoundary`.

In this environment, `StartTransition` requires `workKind = "none"`.
It cannot model a second transition superseding a pending transition.

OBSERVED on pin `bd1b10d8245d` and React 19.3.1, development and
production, mutation host, one revealed boundary. After `content(0)`,
a transition to 1 suspended and published `content(0, pending)`.
A second transition to 2 suspended without a frame. Settling 2
published `content(2)` and settling 1 later published nothing.
Neither target 1 nor fallback appeared. Superseding 1 with the visible
value instead ended at `content(0)`. Using only the contract's `Frame`
and `Allows` admitted both frame sequences without the environment.
The [release replay](../kit/observed-frames.test.mjs) rejects a
fallback in place of the pending preview. Extending
the environment to express the second start remains undecided.

`SuspenseTransitionsEnvironmentCheck.tla` checks that a transition
cannot hide already-revealed content behind fallback, and that completed
publications clear `pending` and `actionPending` while preserving
mounted primary identity. Checked profiles:

- `SuspenseTransitionsEnvironmentCheck.cfg` (`Identities = {1}`,
  `Values = {1, 2}`, `MaxPublishes = 3`): 1,155 generated states, 363
  distinct states.
- `SuspenseTransitionsEnvironmentCheck.alt.cfg` (`Identities = {1, 2}`,
  `Values = {1, 2, 3}`, `MaxPublishes = 2`): 3,214 generated states, 817
  distinct states.

As a negative control, a consumer invariant claiming that once content
reveals it never falls back (`AlwaysKeepsContent`) passes under a
transition-only wrapper but fails with a multi-state counterexample
under `SuspenseTransitionsEnvironment` when an urgent request hides
already-revealed content behind fallback.

TLA tree/l1/suspense-transitions/SuspenseTransitionsEnvironmentCheck.tla#ProtectedTransitionKeepsRevealed
TLA tree/l1/suspense-transitions/SuspenseTransitionsEnvironmentCheck.tla#CompleteClearsPendingAndKeepsIdentity

## Sources

`Docs Suspense#caveats`, `Docs startTransition#starttransition`,
`Docs useTransition#starttransition`, `Docs useDeferredValue#usedeferredvalue`,
`Docs useOptimistic#useoptimistic`, and `Docs useActionState#useactionstate`
describe the public observations.

`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2382@f732f2ad70f3`
describes shell retention. The ping and boundary retry paths are
`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4916@f732f2ad70f3`
and `Source packages/react-reconciler/src/ReactFiberCommitWork.js:1909@f732f2ad70f3`.
The Action cohort and serial queue come from
`Source packages/react-reconciler/src/ReactFiberAsyncAction.js:71@f732f2ad70f3`
and `Source packages/react-reconciler/src/ReactFiberHooks.js:2094@f732f2ad70f3`.

## Boundary contract

| Field | Owner | Reader | Writer | Clearer | Window and obligation |
|---|---|---|---|---|---|
| `work`, `target`, `intent` | Classified request | Suspense admission and transition previews | `Start` opens a closed slot | `Publish` closes the slot on result; target and intent become inactive | Dispatch at idle. Class and target stay fixed until a result publishes. |
| `waiting` | Per-request completion ledger | Suspense readiness and Action order | `Open` enrolls the cohort and resource tokens | `Settle` removes only its token; `Close` resets an already drained set | Idle review only. No content result may be admitted while any token remains. |
| `pinged` | Retry request latch | Suspense admission and capture | `Open` or `Settle` requests a try | `Consume` clears on try; `Close` resets | A signal makes a try eligible, not a publication. |
| `base`, `ticketKind` | Preview and admission | Hook checks and publication | `Preview` updates base with its ticket; `Begin` records ticket provenance | Next `Begin` overwrites provenance; it is meaningful at mutation | No intervening write after admission and before mutation. |
| `ticket`, `screen`, `window` | Render/commit | Transition and Suspense projections | `Begin` reserves, `Mutation` publishes | `Layout` returns to idle | Inherit the existing render/commit boundary. |

For the non-circular discharge, first induct on the ledger. Opening fixes
the request class and blockers. Only named completions remove blockers,
and serial completion cannot overtake its predecessor. Taking a retry
consumes eligibility without filling in content. This argument uses no
assumption about any screen. Suspense then admits a result only from
that drained ledger and admits a fallback only from an eligible blocked
primary not protected by the current screen. Transition preview and
completion candidates satisfy their hook relations without assuming
that a candidate is published. While mutation is armed, dispatch,
settle and later admissions cannot modify its inputs. Render/commit
therefore publishes a whole, already checked candidate. This proof uses
neither the public refinement nor INV-ATOMIC as an input.

## Invariants

INV-ATOMIC: TLA tree/l1/suspense-transitions/SuspenseTransitions.tla#Atomic
checks whole-frame publication and no direct publication by blocked work.

The model does not contain an update queue, interruption/rebase of queue
entries, effect traces, a store or a provider, or expiring lanes.
There are no new claims for update ordering, effects, tearing or starvation. The optimistic base change in B3 is a hook observation,
not an update-queue ordering proof.

## Model

`SuspenseTransitionBoundary.tla` is the shared-state interface.
`SuspenseTransitions.tla` imports only the three child contracts. It
checks the admitted candidates against the two leaf relations without
using their predicates to filter candidates. The public frame and
publication relation are in `SuspenseTransitionsContract.tla`.
The primary profile uses target values `{1}`, identity `{1}`, and a
four-commit state constraint. The alternate uses values `{2, 3}`,
identity `{4}`, and a three-commit state constraint. Both explore
subsets of two resource blockers, with two additional members for an
async or serial Action request. Preview chooses the current base or 20
from an initial base of 10, with a single optimistic delta of 5.

Replay uses empty value and identity alphabets and a zero commit budget.
The runner supplies explicit actions and accepts when the full projected
word reaches the deliberately false `NeverAccepted` condition. That
witness concerns the selected host frames and quiet checkpoints in B6.
[R-129](0004-conformance-and-verification.explainer.md#r-129)

## Rulings

None added.

## Verification and completion

Check the existing child refinements, the two composition configurations,
and the named plants for premature reveal, an unprotected hide, premature
pending clear, reordered Action completion, publication before mutation
and a completed but still-pending frame. The strict reports cover seven
fixtures under both development and production and both host modes.
Grey-box React is `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`.
Black-box is React `19.3.1`, react-reconciler `0.34.0` and scheduler `0.28.0`.
