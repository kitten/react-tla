# Nested browser captures and animated gesture commits

**Type:** Explainer
**Status:** Active
**Systems:** React DOM ViewTransition, CSS animations and gesture timelines

## Intent and status

Extend [LLP 0323](0323-view-transition-commit.explainer.md) from a
controlled host to Chromium's native transition implementation. Check
two nested named updates and the effect of releasing a gesture on
either side of the commit decision.

## Behaviour

<a id="b1"></a>
### B1: Capture nested updates and sample both animations

A synchronous mount displays aa. A transition changes the outer and
inner text to b and widens the inner box. Both named boundaries acquire
a new-image pseudo-element. A 120 ms linear CSS animation from opacity
zero to one on each target gives 0, 0.5 and 1 at animation times 0, 60
and 120. The inner update callback precedes the outer one. Each receives
the instance with its own name. After completion the page displays bb
and neither of the named animations remains.

TLA tree/l3/animated-host/AnimatedHost.tla#NestedCapture

<a id="b2"></a>
### B2: Preserve the transition type through the fork aliases

The FB client and server `unstable_ViewTransition` aliases bind the
same transition symbol as `ViewTransition`. With the client alias
outside and the server alias inside, the DOM update gives B1's
captures, CSS samples and callbacks. The public package exposes the
ordinary name on both tested builds and omits the unstable alias.

TLA tree/l3/animated-host/AnimatedHost.tla#AliasCapture

<a id="b3"></a>
### B3: Release a gesture at or beyond the midpoint

In the experimental client, `unstable_startGestureTransition` schedules
an optimistic update from a to b. The custom timeline starts at 0,
ends at 100 and receives reverse animations for both new images.
While the preview is active the real root displays aa and its layout
history still contains just a. Releasing at 50 leaves that history
unchanged. Releasing at 75 publishes b in layout before the optimistic
state reverts to a. In both cases the final text is aa. All controlled
animations stop and each registered cleanup runs. React 19.3.1 lacks
the gesture export.

TLA tree/l3/animated-host/AnimatedHost.tla#GestureCommit

## Sources

- OBSERVED B1, `Source packages/react-reconciler/src/ReactFiberCommitViewTransitions.js:714@bd1b10d8245d` and `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:2181@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react/index.fb.js:43@bd1b10d8245d`, `Source packages/react/src/ReactServer.fb.js:57@bd1b10d8245d`, `Source packages/react/src/ReactClient.js:127@bd1b10d8245d` and `Source packages/shared/ReactSymbols.js:45@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react/src/ReactStartTransition.js:120@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactFiberGestureScheduler.js:134@bd1b10d8245d`, `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:2614@bd1b10d8245d` and `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:2815@bd1b10d8245d`.

## Invariants

B1 and B2 check the target pair and computed opacities at each sample,
callback order and final display. After mount the next three driver
steps must sample 0, 60 and 120 ms in order. Each nonterminal state
must have a next step, including gesture preview. B2 also checks type
equality. B3 checks the foreground layout history during preview and
after release, direction, animation termination and cleanup.

## Model

`AnimatedHost` selects the public or alias scene or an optimistic gesture.
The primary enables source aliases and the gesture entry. The alternate
checks the release scene and absence of the gesture entry. The browser
records the transition returned by the native host. It pauses real CSS
animations, seeks to each sample and reads computed styles. The alias
run evaluates the two pinned export clauses against their respective
type bindings. It checks type use with the pinned renderer, excluding
the rest of the FB builds. The gesture provider pauses its animations,
sets their current time, releases and observes completion. Other nesting,
wall-clock durations, browser engines, gesture ranges and cancellations
before preview remain outside the profile.

## Rulings

[R-260](#r-260) gives the finite evidence and [R-261](#r-261) records
the export difference.

## Verification and completion

The workspace replay is `pnpm exec vitest run tree/l3/browser-host/browser.test.mjs -t animations`.

Run `react-tla check --only AnimatedHost --only AnimatedHost.alt` and
`pnpm exec node tree/l3/animated-host/animations.mjs` with the
[browser replay](0416-fragment-browser.explainer.md#verification-and-completion).
The four public runs use development and production at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1.

## R-260

Checked bound. The primary exhausts 18 states, the alternate
eight. All nine mutants fail. The controls include an optional jump
over the midpoint, a missing alias completion and a duplicate inner
target. Chromium 147.0.7727.15 accepts twelve traces
including two alias runs. Each has a rejected variant changing midpoint
opacity, alias identity, gesture publication or release support. The
two offsets distinguish the tie from a committing release. No cutoff
for additional positions or gestures is assumed.

## R-261

Evidence review INTENDED. Under build differences the alternate omits the two fork aliases and
checks gesture absence on the public release in both modes. The
ordinary nested animation gives identical samples on both builds.
The experimental gesture and source alias results receive pin-only credit.
