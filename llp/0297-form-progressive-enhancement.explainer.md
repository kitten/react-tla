# Form progressive enhancement

**Type:** Explainer
**Status:** Active
**Systems:** React server actions and Fizz form state

## Intent and status

The finite authored-form program lets two forms each submit once
before hydration. The environment supplies
trusted, already resolved, authorized server actions, valid bound
arguments and ordinary user form data. Actions settle successfully in
this program. The model begins at submission and ends at server render.

## Behaviour

### B1: Invocation preserves the submitted arguments

The invocation uses the form's resolved action with its existing bound
arguments, followed by the initial hook state for a stateful dispatch,
followed by the submitted user form data. Each idle slot admits both
data choices. Once submitted, the data in that slot must remain fixed
through every later step, including work on the other form.
TLA tree/l4/form-progressive-enhancement/FormProgressiveEnhancement.tla#Invocation.

### B2: A stateful permalink supplies the submission destination

A stateful form with a permalink submits there. In this program the
other forms submit to the current URL. The response renders at the
recorded destination. Both forms retain their authored dispatch mode
and permalink flag across every step. Comparing the URL to the current
flags alone would allow the submission to change its own premise.
TLA tree/l4/form-progressive-enhancement/FormProgressiveEnhancement.tla#DestinationPreserved.

### B3: Only a stateful submission carries a reusable result

The postback carries the settled result, form key, action identity and
original bound arity. Derive the expected key from the authored
permalink or hook position, independently of the helper shared by the
producer and destination. The model subtracts the state and appended user data from the
invocation argument count. The pinned decoder computes the same arity
for this fixture by subtracting the added state from the encoded bound
arguments, which exclude the submitted user data. A plain action can settle successfully and
produces no reusable form state.
TLA tree/l4/form-progressive-enhancement/FormProgressiveEnhancement.tla#PostbackState.

### B4: Reuse requires the same key and action signature

The destination renders the returned state in the corresponding hook
when the form key, action identity and original bound arity match. A
permalink supplies the key when present. Otherwise the key denotes the
component key path and hook index. An authored destination variant with a
different key, action identity or arity renders its initial value.
Each settled response must admit all four destination variants, even
when the other submission has already finished.
TLA tree/l4/form-progressive-enhancement/FormProgressiveEnhancement.tla#MatchingReuse.

### B5: A distinct form keeps its own state

The second form on a response page keeps its initial value even if it
uses the same action signature as the submitted form. The two forms
have distinct keys throughout this program. Each submission has its own
response and the two responses can finish in either order. Each turn
advances exactly one slot by one phase and leaves the other unchanged.
An unfinished slot can advance independently of the other navigation.
A rendered response stays fixed.
TLA tree/l4/form-progressive-enhancement/FormProgressiveEnhancement.tla#Isolated.

### B6: Admitted submissions finish under weak fairness

Each submitted request eventually reaches its destination render under
weak fairness of invocation, settlement and rendering for each form.
Submission remains optional.
TLA tree/l4/form-progressive-enhancement/FormProgressiveEnhancement.tla#Completes.

## Sources

- [Flight scope](0090-flight.explainer.md) and [server action sources](0295-flight-server-actions.explainer.md#sources).
- `Docs useActionState#useactionstate` and the [pinned source and test evidence](../conformance/docs-index.md#form-progressive-enhancement-evidence).
- [LLP 0021](0021-transitions.explainer.md#b5-action-state-runs-in-order-and-publishes-separately) covers client-side Action state.

## Invariants

- INV-FORMCALL preserves the resolved identity and the ordered arguments. TLA tree/l4/form-progressive-enhancement/FormProgressiveEnhancement.tla#Invocation.
- INV-FORMDESTINATION preserves the authored submission and render URL. TLA tree/l4/form-progressive-enhancement/FormProgressiveEnhancement.tla#DestinationPreserved.
- INV-FORMPOSTBACK preserves result association and plain-action absence. TLA tree/l4/form-progressive-enhancement/FormProgressiveEnhancement.tla#PostbackState.
- INV-FORMREUSE checks both reuse and initial-value fallback. TLA tree/l4/form-progressive-enhancement/FormProgressiveEnhancement.tla#MatchingReuse.
- INV-FORMISOLATION checks the other hook's value on each response page. TLA tree/l4/form-progressive-enhancement/FormProgressiveEnhancement.tla#Isolated.

## Model

The two forms independently choose plain or stateful dispatch and whether
a permalink is present. An invocation records the ordered symbolic
argument list with two pre-bound values and one of two user-data values.
Results are distinct symbolic values indexed by form and submitted data.
Two request slots represent independent page navigations. Each response
renders two candidates, with a choice of match or one authored change
for the submitted form and a stable key for the other form. The model
checks each response against the inputs of its own submission.

Each slot can submit either data choice, invoke, settle and render.
A stateful form can render with a matching signature or each of the
three single-field mismatches. A stateful form with a permalink and a
plain form reach the two URL branches. Both slots can reach rendering
on separate responses, with the other form staying initial on each.
Distinct keys are an authored premise. The pinned Fizz source notes
that shared permalinks with matching signatures can reuse the same
postback in multiple hooks. The isolation check gives no claim for
those collisions or for collisions in hashed hook keys.

## Rulings

At the checked bounds, the checked bound is two forms, at most one successful
submission per form, two user-data choices and four destination variants
per response. The scope assumes distinct keys and covers abstract
postback association. Browser execution, hydration, reference resolution,
module loading and wire encoding are outside this finite program. There
is no cutoff argument for larger programs.

## Verification and completion

Run `react-tla check --only FormProgressiveEnhancement --workers 1` with
workspace dependencies installed. The baseline passed with 3,600 distinct states in Everystate 0.4.7.
The current profile also checks a lost input choice and a rewrite of the
recorded data together with the invocation. Both changes used to pass
the argument comparison alone. A separate control removes all three
mismatches from the driver. Two further controls flip an authored flag and compute
the URL from the flipped value. Each used to preserve all 3,600 states.
A shared key helper using hook position for every form used to pass
because the receiver made the same mistake as the producer.
Submitting the second request cannot reopen the first response,
and an invocation cannot wait for the other navigation to finish.
All twenty named faults produce their
expected property violations.
They cover argument and payload loss, submission and render URLs,
result association, postback arity, plain-action postback, result loss,
matching and render fairness. LLP reference and pairing checks passed.
React source and fixture evidence is static.
