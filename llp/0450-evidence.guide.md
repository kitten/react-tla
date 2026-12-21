# Correspondence between a claim and its evidence

**Type:** Guide
**Status:** Active
**Systems:** Consumer checks, capture, replay and schedule diagnostics

## Intent and status

Grade one property at a time. In the selector example the eight states
cover the supplied post-read invariant. Assigning the store value to
the visible label by construction leaves a stale branch unexplored.
A runtime observation of Memo, Show, Switch, Computed, batching or a
concurrent render adds no checked property for that surface. A separate
mapping, reachability witness and negative control are needed for each.

## Compare the evidence

<a id="b1"></a>

Run `node node_modules/@0no-co/react-tla/examples/check-store-consumer.mjs`.
The model checks PublishedProjection. The trace observer checks
StoreAgreement on the recorded snapshots and committed text. Here the
caller maps the former to the latter at **drained** checkpoints. For an
every-frame claim one must also check intermediate commits.

Supply an artifact identifier including the revision of the binding
being executed. Wrap each external stimulus with `steps.input(label, fn)`
and drain explicitly after an input even if it need not commit. A final labeled input gets its own drain on completion, even
without a new publication. The ordinal starts at one. Zero denotes the initial interval. Supply
`replayMapping` by checked property in the call to `consumerVerdict`.

```js
replayMapping: {
  PublishedProjection: {
    model: 'StorePublication', observer: 'StoreReplay',
    property: 'StoreAgreement', artifact: 'store-fixture-v1', inputs: ['advance']
  }
}
```

For a replay or additional profile read `claim.correspondence`. It records
the model and dependency digests, checked property names and sections,
configuration digest, distinct normalized
bounds, encoded word digest, observed properties, projection, React version,
package revision, input labels and declared artifact where available.
The bounds comparison ignores property selection, line comments, nested
block comments and whitespace between tokens. A directive can share a
line with another directive. A qualified name such as `VIEW!Prop` is one
property even when the instance name is also a directive. Use the entire
qualified name for a consumer claim and for the matching word replay
control. Neither the instance nor the final operator alone identifies
the selection. For example, `N={1,2}` and `N = { 1, 2 }`
describe one bound. A closing brace separates tokens even with no
following space. In `N={1,2}INVARIANT Safe`, the invariant is a selection
and does not contribute to the bound. Quoted strings retain their contents. Everystate
ends a line comment at LF. A bare carriage return or Unicode line or
paragraph separator inside the comment cannot reactivate a property.
A [joint profile](0458-joint-profiles.guide.md)
also binds a constant in the generated TLA module. Count that exact
substitution with the configuration. When comparing model sources,
retain every dependency digest and the caller's full observation suffix.
Follow imports through the outer module's closing delimiter, including
imports after a nested module and module names beginning with digits.
Everystate starts at the first module header in the raw source. A
nested header can follow a declaration on the same line.
Changing such a dependency between a target and its complement
invalidates the isolation check.
Only the recognized generated prefix can vary by bound. This comparison
does not decide semantic equivalence.

Only original in-process results carry checked file metadata. For word
replay, each such run must match its own staged entry module, configuration
and imported helper files. This includes the safety search and every
fault control alongside acceptance and rejection. Adding a
configuration or timing does not change the checked result. Replacing
the diagnostic or editing a recorded word's length, terminal summary,
versions or checker results in place invalidates its grading and attribution. This applies to host helpers
checking an exhausted search or a `NeverAccepted` witness as well.
Swapping the outputs and exit codes between those two recorded runs
invalidates both results.
An alternate
copied into a new object can still have its supplied configuration compared.
If no configuration survives the copy, identical solver output gets a
duplicate-output warning. Equal output alone cannot identify a bound.
The count includes only identifiable bounds. A missing tampered word
and identical original and tampered encodings have distinct warnings.

Inspect warnings for unverified files, duplicate bounds, unverified traces,
missing or identical encoded corruptions and unmatched property mappings.
An environment rejection remains visible in the outer notices.

Neither an input label nor a revision supplied by the caller authenticates
the loaded JavaScript. Preserve the exact artifact and input values. Justify
how each input drives the observer, why the model represents that code,
which rows were projected and why the observer establishes the property.
A matched declaration records that explanation's endpoints only. Compare
each counterexample with an independent implementation branch and witness.
The warnings identify which inference needs further evidence.

An unrelated accepted replay can change the evidence label from
`model only` to `model + real trace replay`. Read
`claim.correspondence?.warnings` before using that label. The warnings
are advisory and leave the label, caveats, profile count and verdict unchanged.

## State mapping worksheet

Copy this table for each checked property. Fill the right column from
the observation independently of the candidate. The
[executable example](../examples/check-store-consumer.mjs) supplies the
`replayMapping` above and checks its limits.

| Field | Worked binding |
| --- | --- |
| Scope and initial relation | One React 19.3.1 release reader on the mutation host. Start at version 0 before any edit. The model's unset observation has empty text until publication. The first drain must show server at v0. |
| Input and ownership | One labelled advance increments the store to v1 and notifies each live listener. Unmount removes the listener. Record the artifact and package revisions. |
| Concrete to abstract state | Pair each captured snapshot token with independently recorded committed text. Model lastSnapshot maps to snapshot and text maps to text. |
| Projection and stutters | Compare only drains. Preserve intermediate frames as evidence. Getter reads and repeated bodies without publication do not advance this observation. |
| Independent expectation | A two-entry table maps v0 to server and v1 to client. Reject unknown tokens. Never compute the expectation from the candidate DOM. |
| Coverage and service | Require both drains in order, one input, a reachable client state and a completed replay. The fixture supplies the drain. No scheduling fairness is inferred. |
| Faults | Let the model publish stale text, corrupt the last captured text, then try a constant server projection. Each must fail. A renamed input yields an unmatched correspondence warning even for an accepted replay. |

## Compare a rewrite

Run the [two-edit example](../examples/check-rewrite.mjs) from an install.

```sh
node node_modules/@0no-co/react-tla/examples/check-rewrite.mjs
```

On the React 19.3.1 production mutation host, submit two synchronous
increments to a reducer starting at zero. The reference flushes after
each edit. The matching control runs in its own root. The coalescing
driver waits for both edits. Each records the input word, render bodies
and raw host rows, including intermediate publications. Check the
reference against independently specified frame and drain words before
comparing either candidate. The imported reducer relation checks only
the ordinary mount. The observation comparison belongs to the caller.

| Result | Interpretation |
| --- | --- |
| Syntax | A missing operand fails parsing before any check. Fix the model. |
| Imports | Resolve the transitive libraries from the installed tree. A missing contract stops the comparison. |
| Semantics | An undefined name passes parsing and fails checking. There is no behaviour verdict. |
| Input | Reject mismatched edits, wrong builds, missing drains and empty projections. |
| Resource or inconclusive | A missing engine, timeout, interrupted run or unexpected checker output establishes neither equivalence nor a counterexample. Preserve the diagnostic. |
| Safety | The reference and matching control show 0, 1, 2. The merged frames show 0, 2 and violate Agreement at the second frame. Both drained words are 0, 2. |
| Progress | Finished requires weak fairness for the replay cursor. Removing it admits infinite stuttering. This says nothing about eventual React service. |

A passing drained comparison permits no claim about intermediate visibility.
For an independent adapter with a failed drain as well, use
[the sequential queue](0484-adapters-and-replay.guide.md#adapt-a-sequential-queue).

## Observation limits

Each row binds one checked profile to a witness and a rejection control.
The host observations concern the React pin and 19.3.1 in development
and production, except for the release-only mapped store and the
production-pin paired Flight replay. The separate R-100 detachment
probe covers both builds and modes. Model checks
exhaust the named configuration. A runtime fixture samples only its
listed inputs. Each row is conditional on its premises. Combining rows
gives no automatic group. Keep a composition notice unless the audit
verifies the actual caller, independence or a supported interface.
The [joint profiles](0458-joint-profiles.guide.md) have their own
membership, premises and companion checks.

| Profile and property | Host and input bound | Premise | Service | Witness | Rejected control |
| --- | --- | --- | --- | --- | --- |
| FlightPairedDelivery#Exclusive | Node, two 156-byte orders and one extra cut | fresh callback allocation and frame cuts | weakly fair delivery | isolated byte ownership | paired-delivery-shared-callback |
| FlightPairedStream#LocalService | Node, one object and one byte stream | isolated handoff | weakly fair next step for completion | independent enabled reads | paired-stream-gate-byte-drain-on-object |
| UseIdHydration#RetainedIds | DOM, two spans and one text update | retained lifetime and supplied path pairs | none | attributes diverge from hooks | id-infer-agreement-from-reuse |
| ExternalStore#RefreshRequests | mutation, two snapshot tokens | refresh after listening | service requested work for repair | missed write requests work | external-skip-gap-repair |
| StorePublication#PublishedProjection | release mutation, v0 to v1 | independent text mapping | explicit drain | both drained labels | store-trust-independent-text |
| CommitErrors#EffectAccounting | mutation, one synchronous fault in three slots | surviving handler path | weakly fair next step for completion | cleanup continues after throw | abort later cleanups |
| ChildLifetime#ParentContinuity | mutation, up to four steps | compatible type and retained parent | none | transfer resets state | lifetime-global-key |
| ChildLifetimeSuspense#WakeIsolation | mutation, two keys and five steps | registered wake identity | none | stale wake ignored | lifetime-suspense-accept-retired-wake |
| UseStateBailout#ClearLaneBailout | one isolated dispatch | clear lane | none | signed zeros differ | signed-zero-collapsed |

Distinguish [exclusive delivery](0259-flight-paired-stream-isolation.explainer.md)
from [logical transport](0093-flight-wire.explainer.md), and compare
[attribute and hook values](0319-use-id-hydration.explainer.md#b5).
A request for repair cannot establish [first publication](0019-external-store.explainer.md#subscription-handoff).
Check the [throw site](0477-commit-errors.explainer.md#recovery-eligibility)
and [lifetime](0442-child-lifetime.explainer.md#choosing-the-observation)
before interpreting a later frame.

## Resolve correspondence advisories

Each warning qualifies a particular inference. A passing grade is still a pass. Decide
which observations to credit separately, following [R-379](#r-379).

| Warning in the claim | What the evidence supports and how to resolve it |
| --- | --- |
| Duplicate solver output | Coincident text cannot authenticate a run. Retain the original checker results for both profiles. |
| Unverified model files | The run has no recorded file identity. Pass the original result object in this process. |
| Unverified property | The recorded name or property section disagrees. Check that exact property in its original section. |
| Declared configuration differs | Use the config read by the checker, including constraints and symmetry. |
| Duplicate profile bounds | Count the bound once. Change a real bound and rerun to claim another profile. |
| Audited module differs or is missing | Supply the checked root file to the boundary audit before editing or cleaning up. |
| Different model sources | Compare like implementations. Check transitive imports and generated observation suffixes as well as roots. |
| Unverified replay manifest | A copied acceptance flag provides no attribution. Keep the original replay. |
| No tampered word | The positive observation says nothing about rejection. Replay one deliberately changed observation. |
| Identical tampered encoding | The intended change disappeared. Use [tagged values](#value-alphabet) and check the encoded words differ. |
| Unmatched replay | Credit only mapped observations. Reconcile each named field against the model, observer and actual capture. |

The consumer test ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `test/checker/evidence.test.mjs`) separates file, configuration,
property, copy and corruption errors. The joint tests ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `test/consumer/joint-consumer.test.mjs`)
distinguish a changed observer from a second bound. The
[store example](../examples/check-store-consumer.mjs) requires a clean
mapping when the installed revision is known. With a [caller-supplied
revision](../README.md#pin-the-proofs), the replay can pass while the claim
retains an unmatched revision warning. An unresolved notice about an arbitrary combination remains
subject to [exact-group audit](0458-joint-profiles.guide.md). The table grants no
exception to that audit.

## Value alphabet

<a id="b2"></a>

The [trace codec](0457-trace-capture.guide.md#b2) standardizes tagged values for new captures.
The legacy trace conversion preserves false and the empty string, merges
signed zeros, maps NaN and 1.5 to the same empty record and throws on null
and undefined. Literal marker strings such as `throws`, `unset` and `none`
can be confused with control values. Use a homogeneous string alphabet
before encoding. For example, name the values `number:-0`, `number:0`,
`number:NaN`, `null:`, `undefined:`, `boolean:false`, `string:` and
`string:throws`. Keep status, key presence, holes and payload in separate
fields. Allocate a stable reference number over the whole word and retain
the same mapping for the corrupted observation. Compare both encoded
words before crediting a corruption test. Equality of two reference tags
says nothing about mutations of the object.

## Verification

Run the evidence and capture tests. See [the capture guide](0443-release-capture.guide.md)
and [the six serviced outcomes](0448-resource-attempt.explainer.md#b2).

## R-379

MODEL-CORRECTION in evidence attribution. The reproduced Gate safety property
and a genuine store recording with a repeated pristine profile passed the
legacy checks. The regression reports one distinct bound and an unmatched
replay for Safe. Changing the artifact or input schedule also warns. Declaring a
property absent from the actual solver configuration is flagged even
when the supplied text names it.
The original verdict, evidence label, caveats and profile count retain their
existing meanings. These correspondence findings are advisory.

MODEL-CORRECTION in the original advisory. A spread copy without configuration
lost the file association and escaped duplicate detection. A regression
now checks the output warning even in that case. Another distinguishes
an absent negative word from a signed-zero encoding collision. The
isolated replay test stages both evidence and configuration helpers.

MODEL-CORRECTION in the first joint bound comparison. HydrationOwnership
reached 22 and 15 states with the same configuration text and different
Cases substitutions. It incorrectly reported one bound and different
model sources. Both checked substitutions now count. Repeating the same
one warns about duplicate bounds. Changing the observation from active
to committed still warns about different sources. Advisory evidence leaves the
verdict, label, profile count and caveats unchanged.

## R-380

INTENDED limit of the legacy trace domain. The internal tag experiment in
`kit/trace-tags.mjs` distinguishes the tested values, references and marker
strings and locates an unsupported symbol by field path. The original and
signed-zero corruption encode differently after tagging. No existing word
is rewritten or rejected by this experiment. The [trace codec](0457-trace-capture.guide.md#b2) uses versioned tags for new captures and detects ambiguity in selected legacy fields.

## R-381

CALLER-CONTRACT-BREACH in the deliberately conditional hook callers. On each
development build the 39 schedules give 27 controls, eight exceptions,
two diagnostic-only failures and two silent list-to-missing or
empty-to-missing changes. The silent cases leave a listener at teardown
in this fixture. A visible commit cannot erase a diagnostic. An unchanged
parent render need not create a host update. Track attempts separately.
These results apply only to the tested fixtures.
