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

Run `pnpm exec node node_modules/react-tla/scripts/check-store-consumer.mjs`.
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
The bounds comparison ignores property selection, line comments and
whitespace between tokens. A [joint profile](0458-joint-profiles.guide.md)
also binds a constant in the generated TLA module. Count that exact
substitution with the configuration. When comparing model sources,
retain every dependency digest and the caller's full observation suffix.
Only the recognized generated prefix can vary by bound. This comparison
does not decide semantic equivalence.
Only original in-process results carry checked file metadata. An alternate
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
Under [Q112](0003-sources-and-rulings.explainer.md#q112) the distinction matters.

An unrelated accepted replay can change the evidence label from
`model only` to `model + real trace replay`. Read
`claim.correspondence?.warnings` before using that label. The warnings
are advisory and leave the label, caveats, profile count and verdict unchanged.

## Resolve correspondence advisories

Under [Q112](0003-sources-and-rulings.explainer.md#q112) each warning
qualifies a particular inference. A passing grade is still a pass. Decide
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

The [consumer test](../scripts/evidence.test.mjs) separates file, configuration,
property, copy and corruption errors. The [joint tests](../scripts/joint-consumer.test.mjs)
distinguish a changed observer from a second bound. The
[store example](../scripts/check-store-consumer.mjs) requires a clean
manifest. An unresolved notice about an arbitrary combination remains
subject to [Q115](0458-joint-profiles.guide.md). The table grants no
exception to that audit.

## Value alphabet

<a id="b2"></a>

[Q113](0457-trace-capture.guide.md#b2) standardizes tagged values for new captures.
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
existing meanings. These correspondence findings are advisory. Q112 confirms this behavior.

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
to committed still warns about different sources. Q112 leaves the
verdict, label, profile count and caveats unchanged.

## R-380

INTENDED limit of the legacy trace domain. The internal tag experiment in
`kit/trace-tags.mjs` distinguishes the tested values, references and marker
strings and locates an unsupported symbol by field path. The original and
signed-zero corruption encode differently after tagging. No existing word
is rewritten or rejected by this experiment. [Q113](0457-trace-capture.guide.md#b2) subsequently adopted versioned tags for new captures and detects ambiguity in selected legacy fields.

## R-381

CALLER-CONTRACT-BREACH in the deliberately conditional hook callers. On each
development build the 39 schedules give 27 controls, eight exceptions,
two diagnostic-only failures and two silent list-to-missing or
empty-to-missing changes. The silent cases leave a listener at teardown
in this fixture. A visible commit cannot erase a diagnostic. An unchanged
parent render need not create a host update. Track attempts separately.
These are fixture results. [R-371](0446-store-boundary.explainer.md#r-371)
records the independent binding observations.
