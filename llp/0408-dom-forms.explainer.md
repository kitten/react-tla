# Form resets, pending status and Node postback

**Type:** Explainer
**Status:** Active
**Systems:** React DOM forms, reconciler host transitions, Fizz and Node Flight

## Intent and status

A library can observe the pending submission inside a mounted form,
schedule a reset, or provide its own renderer's host status. Before
hydration a server-rendered form can carry the selected action and
state back to the application. B4 supplies a concrete Node case for
[R-107](0090-flight.explainer.md#r-107) and
[LLP 0297](0297-form-progressive-enhancement.explainer.md).

## Behaviour

<a id="b1"></a>
### B1: Validate a form and reset when its update commits

`requestFormReset` rejects an unmanaged form and a managed input.
With a managed form it returns undefined. A field edited from 3 to 7
still reads 7 immediately after the request inside the callback. After
commit the form has fired one reset and reads 3. No action ran and
the status stayed idle. A request in `startTransition` runs without a
diagnostic. A request in a synchronous flush outside any action or
transition gives one development diagnostic and still resets.

TLA tree/l3/dom-entry/DOMForms.tla#FormReset

<a id="b2"></a>
### B2: Read the submitted data in the owning form

A cancelable submit event for a form with a function action prevents
navigation and invokes the action once. While its promise is unresolved
the descendant's `useFormStatus` gives `pending: true`, the exact action,
the same FormData with amount 7, and the form's method `get`. A sibling
outside the form stays idle. Resolution restores the idle record and
resets the edited field once. Idle means false pending with null data,
method and action.

TLA tree/l3/dom-entry/DOMForms.tla#FormStatus

<a id="b3"></a>
### B3: Start a host transition with or without an action

Given the form handle supplied to the mutation host at creation,
`startHostTransition` invokes a supplied action once with the exact data
before publishing the supplied pending status. The descendant's layout
reads move from the idle object to the pending object and back. An
asynchronous action gives one reset on completion for that form instance.
A null action still publishes pending then idle, with no call and no
reset. Supply a non-null idle object. [R-230](#r-230) records the failed
null-idle control.

TLA tree/l3/dom-entry/DOMForms.tla#HostTransition

<a id="b4"></a>
### B4: Invoke a posted Node action and reuse its matching state

Two `useActionState` forms post to distinct permalinks before hydration.
The application chooses the action by the reference ID decoded from
the submitted form. It supplies the bound field name and factor 2,
then the initial state, then the user FormData. With amount 3, addition
takes 10 to 16. With amount 5, subtraction takes 20 to 10. Each request
starts on the same initial page.

`decodeFormState` returns the result, permalink key, ID and original
bound arity 2. At the submitted destination only the matching hook
uses the returned state. Changing just the permalink, identity or
original arity makes the hook show its initial state. The other form
retains its own initial value throughout.

TLA tree/l3/dom-entry/NodePostback.tla#ActionPostback

## Sources

- OBSERVED B1, `Source packages/react-dom-bindings/src/shared/ReactDOMFormActions.js:81@bd1b10d8245d`, `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5220@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberHooks.js:3484@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-dom-bindings/src/shared/ReactDOMFormActions.js:67@bd1b10d8245d` and `Source packages/react-dom-bindings/src/events/plugins/FormActionEventPlugin.js:98@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react-reconciler/src/ReactFiberHooks.js:3373@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactFiberHooks.js:868@bd1b10d8245d` and `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6996@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-server/src/ReactFizzHooks.js:689@bd1b10d8245d`, `Source packages/react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js:675@bd1b10d8245d`, and `Source packages/react-server/src/ReactFlightActionServer.js:163@bd1b10d8245d` for decoding and state reconstruction.
- OBSERVED B4, `Source packages/react-server/src/ReactFlightActionServer.js:107@bd1b10d8245d` and `Source packages/react-server-dom-webpack/src/client/ReactFlightClientConfigBundlerWebpack.js:116@bd1b10d8245d` for the rejected empty-manifest control in R-232.

## Invariants

B1 checks the request and settled field values, reset count and
diagnostics. B2 checks the pending payload and idle record. B3 checks
the action and reset counts, layout reads and host error. B4 checks
destination, ordered arguments, postback and both output values.

## Model

`DOMForms` separates the jsdom event and imperative calls from direct
reconciler calls. The latter use an uninstrumented factory and a mutation
host with a mock scheduler. The host records the handle through
`createInstance`, observes context in layout and counts `resetFormInstance`
calls. The pending action has one controlled promise. The DOM test
also checks concrete argument and status identities and invalid targets.

`NodePostback` starts at a Fizz page rendered by `renderToPipeableStream`.
Each action comes from Node `createServerReference` with stable bound
arguments. A jsdom FormData read collects the actual pre-hydration fields.
The application sends those entries to a Node process under the
`react-server` condition. It removes the posted reference prefix and calls
`decodeReply` with the resulting fields and an empty manifest. Its trusted
two-entry handler table maps the decoded ID to a local callable.
The application invokes that callable and passes the result and original
form to `decodeFormState`. The response render uses the submitted path
and returned form state. The test reads both outputs from new HTML.

This finite correspondence covers application selection using React's
encoded reference. Browser navigation, hydration, manifest resolution,
other bindings and overlapping submissions remain outside the check.

## Rulings

[R-228](#r-228) through [R-230](#r-230) cover client and renderer observations.
[R-231](#r-231) and [R-232](#r-232) cover public Node postback.

## Verification and completion

Run `pnpm build react`, `pnpm build flight` and
`pnpm check --only DOMForms --only NodePostback`. Choose the matching replay.

- B1, B2, B3 — `pnpm exec vitest run tree/l3/dom-entry/conformance.test.mjs -t 'DOM forms'`
- B4 — `pnpm exec vitest run tree/l3/dom-entry/conformance.test.mjs -t 'DOM postback'`

The tests use development and production at
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1, with
published reconciler 0.34.0 for the release host. The pin postback
tests require the current Flight stamp.

## R-228

Q69 checked bound under Q4. Six scenarios in two modes give 54 distinct
states. All four mutants fail. Each runtime variant supplies six traces
and rejects six changes to the amount, reset count or error count.
One submission separates invocation, pending publication and settlement.
There is no cutoff for later submissions.

## R-229

Q4 INTENDED. With the synchronous outside-transition request both
development builds report one warning. Both production builds stay
silent. All four retain 7 until the requested update commits. A managed
non-form and an unmanaged form fail the host check in all four.

## R-230

Q4 UNDOCUMENTED. With null as both the host context default and
`NotPendingTransition`, a null-action transition reaches pending, then
reports a TypeError on reading `then` from null. There is no final idle
layout read. Both renderers reproduce this in both modes. A non-null
idle object restores the final read. React DOM supplies such an object.
This is a host configuration constraint for this profile.

## R-231

Q69 checked bound under Q4. Two separate submissions with four destination
variants each exhaust 32 states and catch three mutants. All four builds
accept the eight traces and reject each altered output. This gives Node
evidence for B4's successful stateful postbacks, with no cutoff for
further forms, argument types or deliveries.

## R-232

Q4 INTENDED. With the empty manifest required by
[Q18](0003-sources-and-rulings.explainer.md#q18), `decodeAction` rejects
both unknown action IDs on all four builds. The application supplies
the local handler after public reply decoding. B4 gives no credit for
bundler loading or a successful empty-manifest `decodeAction`.
