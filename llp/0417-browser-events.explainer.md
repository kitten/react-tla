# Browser event extraction and replay scheduling

**Type:** Explainer
**Status:** Active
**Systems:** React DOM plugins, hydration and browser event delivery

## Intent and status

Extend [LLP 0307](0307-dom-event-plugins.explainer.md) with a tracked
input history and four plugin paths. Relate actual service of the mouse
slot to the handoff in [LLP 0310](0310-dom-event-hydration.explainer.md).

## Behaviour

<a id="b1"></a>
### B1: Remember edits and order plugin delivery

Start a managed text input at a. For every sequence of native value
edits over a and b followed by bubbling input, the model emits input
then change when the value differs from the preceding one. It emits
only input on equality. The browser replay exhausts all eight
three-edit words.

On the focused control the first changed selection emits select. A
repeated notification and a selection change during a drag emit
nothing. Mouseup publishes the changed selection. The three composition
deliveries preserve start, update and end. A sibling crossing emits
mouseleave then mouseenter on mouseout, with no second pair on
mouseover. A cancelable submit delivers the submit handler before
invoking the action with the last field value b and prevents navigation.

TLA tree/l3/browser-host/BrowserPlugins.tla#TrackedEdits
TLA tree/l3/browser-host/BrowserPlugins.tla#PluginOrder

<a id="b2"></a>
### B2: Distinguish native delivery inside layout from queued service

Block a retained Suspense button on a promise. Mouseover 1 queues and
mouseover 2 replaces it. Alternatively mouseout clears it. Neither
input reaches the managed target while blocked. After release the
child's layout effect dispatches click 3. The original click reaches
the handler before the boundary completion notification. Only a
surviving slot yields a replay, with detail 2 on a distinct event.

At the pin, completion unblocks the slot and commit flushes the clone
before the microtask queued in layout. On React 19.3.1 the microtask
precedes the clone. Both follow the same abstract handoff. A library
depending on relative microtask order must distinguish these targets.

TLA tree/l3/browser-host/ReplaySchedule.tla#ReplayRefinement
TLA tree/l3/browser-host/ReplaySchedule.tla#ServiceOrder
TLA tree/l3/browser-host/DOMReplayBridge.tla#RefinesHandoff

## Sources

- OBSERVED B1, `Source packages/react-dom-bindings/src/events/plugins/ChangeEventPlugin.js:271@bd1b10d8245d`, `Source packages/react-dom-bindings/src/events/plugins/SelectEventPlugin.js:150@bd1b10d8245d`, `Source packages/react-dom-bindings/src/events/plugins/BeforeInputEventPlugin.js:435@bd1b10d8245d`, `Source packages/react-dom-bindings/src/events/plugins/EnterLeaveEventPlugin.js:48@bd1b10d8245d` and `Source packages/react-dom-bindings/src/events/plugins/FormActionEventPlugin.js:98@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-reconciler/src/ReactFiberCommitWork.js:739@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactFiberCommitWork.js:1842@bd1b10d8245d` and `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4746@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-dom-bindings/src/events/ReactDOMEventReplaying.js:386@bd1b10d8245d`, `Source packages/react-dom-bindings/src/events/ReactDOMEventReplaying.js:493@bd1b10d8245d`, `Source packages/react-dom-bindings/src/events/ReactDOMEventReplaying.js:572@bd1b10d8245d`, `Source packages/shared/ReactFeatureFlags.js:117@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4404@bd1b10d8245d`.
- DERIVED B2, the bridge imports the retained-boundary model in LLP 0310.

## Invariants

B1 checks the stored and previous values and exact per-delivery plugin
sequence. Both edit values must be available after every edit prefix.
All ten plugin steps must be available. Composition labels are checked
against their positions independently of the event selected by the model.
B2 checks the blocked interval, latest identity and order. Each unfinished
schedule must permit the next expected phase for its release and slot.
The bridge checks that each unfinished step admits the paired abstract
move and preserves the queue, commitment, notification and delivered log.

## Model

`BrowserPlugins` has a cyclic edit relation without a length counter
and a separate ten-delivery plugin word. Browser edits call the native
prototype setter. The other word starts after the final edit to b.

`ReplaySchedule` follows replacement or clearance through layout,
notification, scheduling, clone service and a microtask. In the primary
configuration `Eager` is true. The alternate sets it false.
`DOMReplayBridge` maps the first two admissions and the layout click
to `DOMHydrationEvents!Receive`. Layout entry maps to Hydrate, the
notification maps to Notify and delivery maps to Replay. Task selection,
the microtask and finish stutter at the abstract level. Both schedules
check this refinement for one retained boundary and container.

The public traces record the order of actual handlers, native identity,
the layout effect and the microtask. They check button identity through
two browser frames. A separate pin-only run also records entry to
`retryIfBlockedOn` for the retained marker, reads its queued mouse detail
and records the commit replay flush. The generated probe runs only
after the unmodified builds. Release observations use public events.
Service is observed within this window. Other plugins, multiple
blockers, competing tasks and general scheduler liveness are outside
this profile.

## Rulings

[R-257](#r-257) bounds extraction, [R-258](#r-258) bounds replay
and [R-259](#r-259) explains the timing difference.

## Verification and completion

Replay the relevant Chromium profile.

- B1 — `pnpm exec vitest run tree/l3/browser-host/browser.test.mjs -t 'Chromium plugins'`
- B2 — `pnpm exec vitest run tree/l3/browser-host/browser.test.mjs -t 'Chromium replay'`

Run `react-tla check --only BrowserPlugins --only ReplaySchedule --only ReplaySchedule.alt --only DOMReplayBridge --only DOMReplayBridge.alt`.
With the [browser replay](0416-fragment-browser.explainer.md#verification-and-completion)
run `pnpm exec node tree/l3/browser-host/plugins.mjs` and
`pnpm exec node tree/l3/browser-host/replay.mjs`. Use development and
production at `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React
19.3.1. The recorded browser is headless Chromium 147.0.7727.15.

## R-257

Checked bound. Sixteen distinct states exhaust the cyclic
binary edit relation and the separate ten-step sequence. Six mutants
fail. Each browser process accepts nine traces and rejects nine changes
to change presence, edit order or crossing order. Runtime credit is
limited to the named histories.

## R-258

Checked bound. Both the scheduler and the bridge exhaust
36 primary and 18 alternate states. Five scheduler mutants and two
bridge mutants fail. Each public run
and each of the two additional pinned probes accepts two traces and
rejects swapped service order and a spurious replay after clearance.
The two mouse inputs expose replacement and clearance. The single
committed click tests the interval before notification. No cutoff
for further events is assumed.

## R-259

Evidence review INTENDED. The experimental hydration-change flag selects eager
commit service on the pin. With the flag off a normal-priority callback
services the slot. The public release exhibits the latter ordering on
both modes. Under build differences the two configurations retain the observed split
while preserving the same retained-boundary safety rules.
