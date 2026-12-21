# DOM event extraction

**Type:** Explainer
**Status:** Active
**Systems:** React DOM

## Intent and status

Describe which synthetic event types can be extracted from a native
wrapper delivery. The initial profile represents simple click, focus,
scroll and input, and a changed text control which can extract change.

## Behaviour

<a id="b1"></a>
### B1: Filter and normalize simple events

In the modeled alphabet, a wrapper with a matching simple listener extracts
one simple event of the expected type. `focusin` maps to `focus`. Right-button
`click` and the representative unmapped kind produce no simple event.
`SimpleTypes` compares the exact output after filtering out `change`.

TLA tree/l3/dom/events/DOMPlugins.tla#SimpleTypes

<a id="b2"></a>
### B2: Add change on an eligible bubble delivery

For a managed text control whose tracked value changed on input, an
eligible bubble delivery can add a change event after any simple input
event. It does not add a change event on the native capture delivery.
The change event can itself have listeners for both synthetic phases.
`ChangeOnBubble` checks presence of `change` against the input kind,
native wrapper phase, tracked-change flag and change listener flag.
`SimpleBeforeChange` checks that an output of length two is exactly
`<<"input", "change">>`. It uses the extraction operator's bound of at
most one simple event and one change event.

TLA tree/l3/dom/events/DOMPlugins.tla#ChangeOnBubble
TLA tree/l3/dom/events/DOMPlugins.tla#SimpleBeforeChange

## Sources

See the [source index](../conformance/dom-event-source-index.md) for
DOMPluginEventSystem.js, SimpleEventPlugin.js and ChangeEventPlugin.js.

## Invariants

A delivery emits only the applicable types, in extraction order.

## Model

`DOMPluginContract` consumes listener eligibility and the tracked-value
comparison as inputs. `Deliver` replaces the previous input and queue. It
appends the independent optional simple and change outputs in that order.
This reflects the pinned source calling `SimpleEventPlugin` before eligible
polyfills and using `ChangeEventPlugin` to compare the tracked text value and
accumulate both synthetic phases on the native bubble path. The model has no
tracking history or listener path. For simple scroll, the `bubble` label also
represents direct target delivery, which the fixture sees at the native target.

## Rulings

[R-116](0307-dom-event-plugins.explainer.md#r-116) records the extraction profile.

## Verification and completion

Check each modeled kind and button against the dispatched native event.
Require one ordinary click, one right click, focus, scroll, both phases
of the changed input and the unchanged bubble. The seven deliveries
must include the simple listener and the input cases' change listener.
Count each case only after checking the complete everystate trace
for that input. Capturing a case without replaying it gives no coverage.

Check the delivered input record and the emitted list together. Right-click
filtering and an unknown event both produce an empty list. The capture and
bubble wrappers can also agree on the simple event without exercising the
same change extraction.

A plugin replay must move from an unfinished initial state to a finished
delivery in one step. An initial-state violation cannot witness extraction.

Run `react-tla check --only DOMPlugins --only DOMPlugins.alt`. The primary explores
up to two deliveries over `click`, `focusin`, `scroll`, `input` and `unknown`.
The alternate uses one delivery over `click` and `input`. Both independently
choose capture or bubble, button 0 or 2, and the three Boolean inputs. Both
can reach a right-button click with a listener, and can choose changed input
with both listeners on bubble to reach the length-two guard on the first
step. Changing that input to capture or clearing the tracked-change flag
makes the change guard false. Only the primary exercises focus normalization,
scroll and the unmapped kind. Stuttering is allowed without fairness.

The source replay `pnpm exec node tree/l3/dom/events/plugin-conformance.mjs`
uses the pinned React DOM build. The fixture observes seven wrapper
deliveries, compares ordered event types per delivery and rejects reversed
input/change extraction. It uses the native value setter for a browser-like
edit and repeats input without another edit. The synthetic change capture
listener runs in the native bubble delivery. The finite check treats tracked
change as supplied. [LLP 0417 B1](0417-browser-events.explainer.md#b1) adds
a cyclic binary edit model and browser traces for selection,
composition, enter/leave and form actions.

<!-- Ruling records -->

## R-116

Fabric, finite verification. FINITE DOM EXTRACTION PROFILE. For LLP 0307, Everystate
0.4.7 exhausted 321 primary states and 65 alternate states. The primary
checks two deliveries over five kinds, each with capture/bubble,
button 0/2 and boolean tracked-change and listener eligibility. The
alternate checks one delivery over click and input. Four isolated
mutants were rejected. This is a checked profile without a cutoff for
other plugins or for deriving eligibility from arbitrary input histories.

Pinned and release development and production each accepted seven
observed wrapper deliveries including right-click filtering, focus
normalization, direct scroll, changed and unchanged input and emulated
change. The reversed extraction control was rejected in all four modes.
