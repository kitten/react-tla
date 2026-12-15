# Plan 9 round 4 evidence

Round 4 covers client replies, server action invocation, and progressive
form state. Round 3 remains local with Q62 unmet. Its checked bounds,
retained failures, and named obstructions are in the
[Round 3 evidence](../../llp/0093-flight-wire.explainer.md#flight-verification-runs).

## Correspondence to establish

| Role | Designated observation | Evidence required for a concrete claim |
| --- | --- | --- |
| Client reply | The server decodes the supplied value or argument list, including argument positions, ordered entries and settled values where present. | A stock encoder and matching webpack Node receiver on valid replies. State the admitted delivery schedules and the completed value projection for each profile. |
| Invocation | The selected action receives the authored bound arguments in order, followed by the submitted form data. Its result belongs to that invocation. | A valid React-produced form with a callable supplied through a Q18-compatible fixture. An abstract check may take the resolved callable as an input. |
| Progressive form state | A matching destination reuses the submitted action state. An ordinary action contributes no reusable state. Distinct forms retain their independent state. | A valid pre-hydration submission and an observation of the destination after render. The local action-state queue contract supplies a separate ordering result. |
| Action result | The consumer receives the value of the designated invocation according to the admitted Flight value projection. | Evidence for the invocation-to-result association and the Flight result leg. A standalone data-only replay can establish the latter. |

[Q18](../../llp/0003-sources-and-rulings.explainer.md#order-tooling-and-gate) selects the webpack Node transport and
keeps bundler integration outside the plan. Data-only fixtures can use
empty manifests. A model that starts with a resolved callable gives a
conditional invocation or form-state result. The public producer and
consumer correspondence still needs its own evidence. See
[LLP 0090](../../llp/0090-flight.explainer.md) and the
[local action-state contract](../../llp/0021-transitions.explainer.md).

## Client replies

[LLP 0294](../../llp/0294-flight-ordinary-reply.explainer.md) checks four
pinned production string replies. Two labels and two counts vary one
dense argument list. Each original body feeds two independent stock
decodes using an empty manifest. Both decodes preserve the argument
positions, nested key order, scalar values and null field. The offline
audit reproduced eight completed decodes and 20 distinct Everystate
0.4.7 states, and it detected both named controls. The finite scope is
the four authored lists and the direct complete-string API.

[LLP 0296](../../llp/0296-flight-ordinary-multipart.explainer.md) checks
one React 19.3.1 production record with a label and a five-byte Blob.
The stock decoder receives the original FormData and preserves the label,
media type and bytes. The runner verifies the loaded server peers and
webpack bundles. The audit reproduced four distinct Everystate 0.4.7
states and detected all three named controls. Credit applies to the
direct FormData API.

[LLP 0298](../../llp/0298-flight-reply-values.explainer.md) adds
independent Date, Map, Set, ordered FormData and fulfilled Promise
profiles. The audit reproduced 20 direct round trips across the four
builds, preserving both argument positions, the epoch, iteration and
entry order, and the settled Promise value. Everystate 0.4.7 exhausted
21 states and detected all three named controls.

## Successful invocation

[LLP 0295](../../llp/0295-flight-server-actions.explainer.md) checks three
invocation slots, two authorized callers and two argument values. Each
issued slot records one handler effect, receives only its own result,
and completes under fair invocation and delivery. The offline audit
and the check on the integrated branch both exhausted 1,183 distinct
states in Everystate 0.4.7 and detected all five named controls. The
model starts with trusted, resolved callables and abstract delivery.

## Progressive form state

[LLP 0297](../../llp/0297-form-progressive-enhancement.explainer.md)
checks two forms with at most one successful submission each. It preserves
argument order and state ownership, preserves the destination URL, and
reuses the result when the form key and signature match. Plain actions
publish no reusable state. The offline audit reproduced 3,600 distinct Everystate
0.4.7 states and detected all twelve named controls. The model assumes a
trusted, resolved callable. The [source evidence](../../conformance/docs-index.md#form-progressive-enhancement-evidence)
includes authored React form tests on other bindings. A Q18-compatible
pre-hydration submission and destination render would supply the missing
public Node correspondence.

## Data-only result delivery

The [action-result replay](../../scripts/flight/action-result.mjs)
calls a local, already selected handler for each of two inputs. It sends
each returned record through `renderToPipeableStream` and
`createFromNodeStream` with empty manifests. Each replay verifies the
actual delivered slices, normal EOF, and the decoded field order and
values. Both complete-write and one-byte FIFO delivery agree, including
the cuts within the pear character's UTF-8 encoding. In all, eight
captures and 16 replays passed on Node v24.22.3 across the four builds.
The runner records the resolved versions and bundle hashes. The pinned
development run uses the existing patched artifacts. These checks start
after action selection and cover the fixed result records and the two
delivery schedules. [LLP 0300](../../llp/0300-flight-action-result.explainer.md)
pairs this runtime evidence with finite checks for prefix receipt,
one-byte step size, EOF, projection and completion. The targeted Q68
check exhausted 344 states for this model and caught its seven controls.
It also checked settlement permanence for LLP 0295 and the concrete
label, media type and byte projection in the abstract LLP 0296 model.
All six Round 4 configurations and 32 controls passed.

Run `pnpm flight action-result --mode <mode> -- <target> <artifact-checkout>`
with `pin` and `release` in each of `development` and `production`.

## Verification

Each checked scope identifies the producer, receiver, schedules and
observations, and pairs its LLP rules with TLA+ checks and named controls.
[Q69](../../llp/0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) calls for a Q60 justified
bound or a ruling that records the checked finite scope. The project
conformance matrix distinguishes the pinned main build and the unmodified
release, each in development and production. Record the runs actually
performed and which checks entered the strict report gate. See the
[conformance and verification LLP](../../llp/0004-conformance-and-verification.explainer.md).
The checked Round 4 bounds and public form correspondence gap are
recorded in [R-107](../../llp/0090-flight.explainer.md#r-107).

The integrated offline run at `ef25ef70` passed the five selected
Everystate configurations and all 24 named controls, checked 1,418
LLP references and 1,212 paired properties across 189 LLPs, and passed
all ten report allowance tests. The model run was targeted. The Round 4
runtime replays are standalone evidence outside the existing report gate.

The standard strict repository gate ran both sources, modes and hosts
on the committed snapshot at `0388000c`. It reported 10,509 checks,
with 8,376 passes, 13 allowed failures, 2,120 skips, zero unexpected
failures, zero unused allowances and zero snapshot drift. The later
Round 4 evidence commits add standalone checks and leave the gate and
its enrolled findings unchanged.
