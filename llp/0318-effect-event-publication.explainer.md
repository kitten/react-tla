# Effect Event implementation publication

**Type:** Explainer
**Status:** Active
**Systems:** React client Effect Events at the pin

## Intent and status

An Effect Event wrapper dispatches through a shared implementation
binding. This profile starts with one mounted hook and follows later
render attempts through mutation publication.

## Behaviour

### B1: Install an implementation through commit

Preparing, canceling, and sealing an update preserve the installed body.
`Publish` advances the screen and installs the proposed body in one
model step. `InstalledAtPublication` equates the installed body with
the screen value, using body 1 for the initial screen. In React the
mutation walk installs the event payload before the same component's
insertion effects. The replay invokes the retained wrapper from insertion
setup on the update that resolves.

The model checks admission for each implementation while the attempt
budget permits it. The driver must allow both sealing and cancellation
of an idle proposal.

Every sealed ticket admits a step that publishes that ticket and opens
layout. Layout can then finish. The check establishes enabledness.
Eventual service requires a scheduling premise.

TLA tree/l1/effect-event/EffectEvent.tla#InstalledAtPublication
Cancellation must clear the proposal. A turn that leaves the pending
implementation in place cannot count as cancellation.

TLA tree/l1/effect-event/EffectEvent.tla#PublicationEnabled

### B2: Reject invocation during render

`Invoke(TRUE)` requires a proposal in the idle commit window and records
the rejection sentinel 0. `Invoke(FALSE)` records the installed body.
`Invocation` checks when `Next` permits a render call. It also requires
an ordinary call to return and record the implementation installed
before the call. The last result must agree with the sampled body
or the render rejection sentinel.
The replay invokes the retained wrappers and the current wrapper during
each update render. Every invocation must reject before entering the
body. The replay counts body calls around each attempt, including retries,
and checks the development diagnostic or production error 440.

TLA tree/l1/effect-event/EffectEvent.tla#Invocation

### B3: Distinguish the wrapper from the shared body

`Prepare` increases the attempt number and `Publish` copies it to the
published wrapper token. `WrapperPublication` bounds that token by the
publication and attempt numbers and equates it to the attempt at layout.
The replay checks one insertion per commit and calls both the retained
and the newly published wrapper after the update. Both distinct functions
must dispatch to body 2. A further live update publishes body 3.
All three distinct wrappers must then dispatch to body 3. This catches
an update wrapper that closes over its own callback while retaining the
render guard. The token has no identity for a returned
wrapper from an abandoned attempt.

TLA tree/l1/effect-event/EffectEvent.tla#WrapperPublication

### B4: Admit a fixed caller word

At zero exploration budget the caller prepares body 2, samples a render
rejection and the old body, cancels, then prepares and publishes body 3.
`CallerProgress` requires the next action to be enabled at positions 0–7.
`CallerResults` checks rejection at position 2, body 1 at position 3 and
body 3 with wrapper token 2 at position 8.

The canceled body must be 2, even though its identity disappears at
cancellation. Each position checks the proposed and installed bodies,
the wrapper, the render flag and the sampled result. Returning 0 without
making the render-time invocation cannot witness rejection.
The cursor advances once per call and stops at the last position.

TLA tree/l1/effect-event/EffectEventCaller.tla#CallerProgress
TLA tree/l1/effect-event/EffectEventCaller.tla#CallerResults

## Sources

- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberCommitWork.js:2025@f732f2ad70f3`.
- COMMENTED B2 and B3, `Source packages/react-reconciler/src/ReactFiberHooks.js:2716@f732f2ad70f3`, covering `mountEvent`, `useEffectEventImpl` and `updateEvent`.
- TESTED B1, `Test packages/react-reconciler/src/__tests__/useEffectEvent-test.js "event handlers always see the latest committed value"`.
- DERIVED B4 from the imported actions.

## Invariants

- INV-ATOMIC relates the installed body to the published mutation frame. TLA tree/l1/effect-event/EffectEvent.tla#InstalledAtPublication

## Model

`EffectEvent` uses `RenderCommitContract` for the idle, mutation and
layout windows. In both explorer profiles, prepare body 2 from the
initial state to reach the render guard and invoke the old body. Cancel
returns to idle with that same installed body. Alternatively seal and
publish to reach layout with the new body and wrapper token.

Both specs admit stuttering and have no fairness clauses. A stalled
render or an enabled caller action may remain pending. The candidate
safety contract for a library is the callable binding of one retained
hook across these windows. A concrete library using several hooks or
allowing wrappers to escape render needs its own lifetime and invocation
proof. Two implementations agreeing on this projection can still differ
in wrapper identity or commit order outside the fixture.

## Rulings

[R-137](0318-effect-event-publication.explainer.md#r-137) records 319 primary states
(three preparations over bodies 1 and 2), 142 alternate states (two
preparations over 2 and 3) and nine caller states. Activity topology and
multiple hooks are outside the profiles.

## Verification and completion

The accepted path must visit each position in the invocation program,
from preparation through the final call after the commit.

```sh
react-tla check --only EffectEvent --only EffectEvent.alt --only EffectEventCaller
NODE_ENV=development node kit/replay/core-api.mjs effect-event main development mutation
```

The selectors include publication refusals and mutants for early or stale installation,
render invocation, wrapper reuse and caller faults. With the
[pinned build](0485-reading-evidence.guide.md#build-provenance), repeat the replay for
`main` and `release`, `development` and `production` (setting
`NODE_ENV` to match), and `mutation` and `persistence`. The controlled
promise holds the update so the fixture sees 1 before commit and 2
during insertion and after commit. The replay completes that update.
Cancellation is exercised by the model and caller word. The replay also
requires a fresh wrapper and rejects a control with a premature body 2.
Another control runs the body before throwing the expected render error.
The body count distinguishes this from a rejected invocation.

<!-- Ruling records -->

## R-137

correspondence, finite verification. EFFECT EVENT PUBLICATION. Everystate exhausted
319 primary, 142 alternate and 9 zero-budget caller states. The primary
allows three preparations over two implementation values, and the
alternate two preparations over a second pair. The explicit caller
supplies a canceled attempt and a published one. The named mutants
were rejected. A pending transition, render-time rejection, insertion
call and post-commit call replay in all eight pin/release, mode and
host variants. The replay rejects premature installation. This profile
covers one mounted hook. Multiple hooks and Activity topology require
a larger model. The fixture holds a descendant on a controlled promise
so a scheduler yield cannot drain the update before the observation. Production
throws minified error 440 where development provides the full message,
and the replay normalizes both to the same rejection.
