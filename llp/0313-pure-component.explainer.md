# PureComponent shallow comparison

**Type:** Explainer
**Status:** Active
**Systems:** React PureComponent on client roots

## Intent and status

PureComponent's default decision checks both props and state.
LLP 0312 covers how an update, force request or context change
uses that decision.

## Behaviour

### B1: Compare projected keys and value identity

For the modeled records, the projected own enumerable string keys
must match, and values compare by `Object.is`. The model represents
values by identity classes. Equal-looking object copies and signed
zeros have separate tokens, repeated NaN has one token, and a shared
object reference uses the same token. Key iteration order does not
alter the result for these records.

React first compares the inputs themselves by `Object.is`. If that
fails and either input is null or a non-object, it returns false.
For objects, it compares the lengths of their enumerable string key
lists. For each key of the first object it then tests own-property
presence on the second and compares values. The presence test can
succeed for a nonenumerable own property of the second object.
For example, consider previous state `{x: 1}` and next state
`Object.defineProperty({y: 2}, "x", {value: 1})`. Both key lists
have length one and the second object has its own `x` with value
`1`. The comparison accepts that direction. In reverse, it rejects
because the second object lacks `y`. An isolated PureComponent
state-replacement probe observed the corresponding bailout and
render in both modes and hosts at the current pin and on React
19.3.1. The model projects away the nonenumerable property and
therefore has no case for this result.

TLA tree/l1/class-lifecycle/ClassShallow.tla#SameOwnKeysAndIdentity

The predicate looks up the expected answer for the selected pair.
Each configured pair can be chosen on the first comparison, which
reaches the guard `tested # "none"`. The labels and expected answers
are fixed, with no enumeration of arbitrary object pairs.

### B2: Keep the comparison usable by a caller

A caller directly compares the shared-reference pair and the
distinct-copy pair under zero exploration budget. Before position
two, `CallerProgress` checks that the next explicit comparison is
enabled. `CallerIdentity` checks true at position one and false at
position two. The specification permits stuttering at either step.

The two driver steps must advance one position at a time, preserve the
zero budget and stop at position two. The selected examples must be
`shared` then `copied`. The caller checks the full observation for
each example, so an equivalent decision on a different input cannot count.

TLA tree/l1/class-lifecycle/ClassShallowCaller.tla#CallerProgress
TLA tree/l1/class-lifecycle/ClassShallowCaller.tla#CallerIdentity

## Sources

- COMMENTED B1, `Source packages/shared/shallowEqual.js:13@f732f2ad70f3` and `Source packages/shared/objectIs.js:14@f732f2ad70f3`.
- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberClassComponent.js:245@f732f2ad70f3`.
- DERIVED B2 from the comparison relation and the fixed caller.
- The [pinned reading](0311-class-update-queue.explainer.md#class-replay-profiles) records the implementation and test paths.

## Invariants

This leaf checks the comparison predicate. LLP 0312 checks the
instance and host observations that follow its decision.

## Model

`ClassComparison` supplies the shared predicate and lookup decision.
`ClassShallow` tests representative key and identity cases.
The representation projects own enumerable keys before comparison.
Custom update decisions and force handling are covered by LLP 0312.

## Rulings

R-132 records the finite comparison profiles.

## Verification and completion

Run `react-tla check --only ClassShallow --only ClassShallow.alt --only ClassShallowCaller`.
The main profile permits two comparisons over equal keys in a
different order, NaN, signed zeros, shared reference, copied object,
missing key, extra key and changed value. The alternate permits one
comparison over equal, signed zeros, copied object and extra key.
The caller uses an empty profile set and calls `Compare` directly.
These checks disable deadlock checking and have no fairness premise.

The pinned checkout replay is
`NODE_ENV=development pnpm exec node tree/l2/class-reconciler/conformance.mjs pure-comparison main development mutation`.
Select `release` for the installed release, `production` with matching
`NODE_ENV`, and `persistence` for the other host. The runner checks
the eight fixed pairs first as props and then as internal state
replacements, observing whether the component renders. Reaching
the deliberately false end condition witnesses acceptance of a
comparison. The copy-as-equal observation is rejected. The
current-pin ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/reports/grey-box-bd1b10d8245d-development.json`)
and release ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/reports/black-box-19.3.1-development.json`)
reports pass for both modes and hosts. The source citation revision
has separate archived results ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/reports/grey-box-f732f2ad70f3-development.json`).

For a library using the model's predicate to stand for React, a
proof can start with stable data records whose own string properties
are enumerable and whose values project consistently to
`Object.is` classes. In that domain, equal size and inclusion of
all first-record keys imply equal key sets, so the remaining
comparison is pointwise equality. A rewrite that claims parity on
general JavaScript inputs must also preserve the input-identity
and type checks and the actual enumeration, own-property and access
behavior. The nonenumerable case remains an open modeling and
regression-test obligation. The finite profiles and replays give
no general equivalence result for JavaScript object shapes.

<!-- Ruling records -->

## R-132

package, finite verification. FINITE PURE COMPARISON. The primary checks eight
enumerable-property pairs over two comparisons; the alternate
checks four pairs over one comparison. Everystate exhausted 17
primary, five alternate and three zero-budget caller states. Six
isolated mutants were rejected. The runtime fixtures replay eight
props comparisons and eight state comparisons on every build,
mode and host variant. Treating a distinct object copy as a match
fails replay. The checked object pairs use symbolic Object.is
identity classes, including signed zero and NaN. Object enumeration
and arbitrary JS object shapes have no checked cutoff here.
