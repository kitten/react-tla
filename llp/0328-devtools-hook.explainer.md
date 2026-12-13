# DevTools hook registration and root notifications

**Type:** Explainer
**Status:** Active
**Systems:** Optional DevTools add-on

## Intent and status

The DevTools hook owns a renderer registry and mounted-root index.
A renderer's notifications can also go to an attached backend interface.

## Behaviour

### B1: Register renderers and retain unsupported status

Each injection gets a fresh sequential ID. The hook records the renderer
before attachment, stores a successful interface under the same ID, and
remembers an unsuccessful attachment across subsequent injections.
Observers can distinguish registration and attachment events.

TLA tree/addons/devtools/DevToolsHook.tla#Registration

### B2: Index the roots in the commit notification

A commit with a non-null current element puts the root in that renderer's
set. An absent state or null element removes the root. Other notifications
preserve membership. Tracking also works without an attached interface.

TLA tree/addons/devtools/DevToolsHook.tla#Membership

### B3: Dispatch to the corresponding backend

Commit, fiber unmount and post-commit go to the interface under the
notification's renderer ID when present. The commit updates the mounted
root index before dispatch, and the hook passes the received priority
and root reference. Unmount passes the fiber reference. Post-commit
passes the root reference.

TLA tree/addons/devtools/DevToolsHook.tla#Routing

### B4: Admit a direct caller at zero exploration budget

A direct caller can register a renderer and pass a mount notification
with zero exploration budget.

TLA tree/addons/devtools/DevToolsHookCaller.tla#CallerAvailability

### B5: Accept the complete observed hook word

For each captured callback, the receive action is enabled and the
computed registry, root index and dispatch agree with the observation.

TLA tree/addons/devtools/DevToolsHookTrace.tla#Replay

## Sources

- OBSERVED B1, `Source packages/react-devtools-shared/src/hook.js:208@bd1b10d8245d`.
- COMMENTED B2 and OBSERVED B3, `Source packages/react-devtools-shared/src/hook.js:285@bd1b10d8245d`.
- OBSERVED B5, the [pinned replay projection](../docs/support/plan-15-devtools-scope.md).
- DERIVED B4 from the reusable receive action.

## Model

The transition projects renderer identity to injection order, root and
fiber identity to tokens, and interface compatibility to an input
boolean. The routing property checks recipient, notification kind,
identity and current membership. Replay separately checks the JavaScript
argument identities and commit priority. React's root contents and
callback schedule enter as observations from outside the model.

## Rulings

R-159 records the finite configuration accounting under Q69. R-160
records the corrected expectation for post-commit after deletion.

## Verification and completion

Run `pnpm check devtools` for both configured profiles, the zero-budget caller and the four
scripted mutants. Replay the pinned hook with development and production
React and a recording backend interface.
