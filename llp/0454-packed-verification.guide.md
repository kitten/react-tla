# Packed consumer verification, rounds 3 and 4

**Type:** Guide
**Status:** Active
**Systems:** Consumer contracts, observation environments, replay and proof lookup

## Intent and status

This is a bounded verification record. The package revision and React pin
identify the code under test. A runtime observation of a library does
not extend a checked property to other branches of that library.

## Round 3

At `cc97a08e` the public surface included 23 contracts and 14 standard
environments. The new checks covered [store attempts and hydration](0447-store-attempt.explainer.md),
[resource outcomes](0448-resource-attempt.explainer.md), [actions and interruption](0449-action-queue.explainer.md),
[commit observations](0451-commit-observations.explainer.md),
[lifetime histories](0452-lifetime-history.explainer.md) and
[hook observations](0453-hook-observations.explainer.md). Eighteen selected
profiles caught 87 mutants. The separate 880 conformance checks passed
across the pin and React 19.3.1. [Evidence correspondence](0450-evidence.guide.md)
reports duplicate and unrelated evidence separately from the grade.

## Seven resolved proposals

Phil decided all seven proposals on 18 Dec 2026 between 08:21 and 08:29 GMT. The decision index records his wording.

### Draft 1 resolved by [Q109](0003-sources-and-rulings.explainer.md#q109)

“Q109: keep the new capture events opt-in globally and only require them when a specific profile or replay asks for them”. [Required event names and missing observations](0457-trace-capture.guide.md).

### Draft 2 resolved by [Q110](0003-sources-and-rulings.explainer.md#q110)

“Q110: promote dependency reuse, discard/restore, committed ref cells, and comparator-specific behaviour as bounded public guarantees”. “Q110a: frame dependency reuse and discard/restore as bounded observational guarantees on the checked React pin and release, explicitly noting React may evict caches outside the checked conditions” and “Q110b: require custom comparators to be pure and total on the bounded prop domain, with throwing modelled only in an explicit fault branch”. [This supersedes the comparator exclusion in Q107 only at the named bounds](0455-cache-observations.explainer.md).

### Draft 3 resolved by [Q111](0003-sources-and-rulings.explainer.md#q111)

“Q111: promote root choice, transfer, preemption, scheduler, and progress obligations publicly as conditional guarantees gated by explicit fairness, clock, cancellation, arrival, delivery, and settlement premises”. “Q111a: default to weak fairness on scheduler and host steps, and require strong fairness only for the specific obligations that need it, named per profile”. [The caller supplies the listed premises for each observation](0456-scheduler-environment.explainer.md).

### Draft 4 resolved by [Q112](0003-sources-and-rulings.explainer.md#q112)

“Q112: keep correspondence warnings advisory, leaving the label, caveats, profile count and verdict unchanged”. [Read the correspondence warnings even when the grade passes](0450-evidence.guide.md).

In round 4, iteration 1A task 5, adding an unrelated counter replay
and a configuration-free copy of the pristine run to GoodHistory
changed the evidence label from `model only` to `model + real trace replay`.
The verdict stayed `checked at bounds`. The correspondence report
flagged the unmatched replay and duplicate output and counted one
distinct bound.

### Draft 5 resolved by [Q113](0003-sources-and-rulings.explainer.md#q113)

“Q113: standardise a versioned, injective trace value codec for new traces; keep reading legacy words, and reject a legacy word only where it is ambiguous for the property being checked”. [Versioned payloads and property-specific legacy checks](0457-trace-capture.guide.md).

### Draft 6 resolved by [Q114](0003-sources-and-rulings.explainer.md#q114)

“Q114: promote all six groups to joint public guarantees, each conditional on its listed premises, matching how Q110 and Q111 widened the surface”. [Bounded joint profiles and their component projections](0458-joint-profiles.guide.md).

### Draft 7 resolved by [Q115](0003-sources-and-rulings.explainer.md#q115)

“Q115: the audit may discharge a joint premise only when a composition exactly matches one of the six promoted groups and every listed premise is supplied; anything else keeps the notice”. [This replaces the earlier two environment exemptions](0458-joint-profiles.guide.md).

## Round 4

The staged archive at `cc97a08e` ran in isolated consumer projects.
A vanilla Zustand 5.1.0 store showed 12, 14 and 19 degrees after mount,
a StrictMode gap write and two batched writes. Changing wind alone
notified the reader without a temperature frame. A corrupted text failed
the projection and unmount removed the listener. The independent currency
case regenerated mismatching markup even though both revisions were zero.
Transferring the server reading kept the node until the live update.

The media editor checks rejected a clip token moved to another track,
a retired inspector token, a stale toolbar callback and a wrong reducer
body count. Deferred publication kept the old urgent value. A held
license, a false result and a rejection had distinct receipts. A copied
profile and unrelated store recording still produced warnings. Observer
digests matched all six internal manifests.

The keyboard shortcut schedules separated hook diagnostics from
exceptions and tested fresh keys. An estimator recovered once and
reported a permanent error separately. Each public module had a
consumer check. Pairing a localized store value with context caught
a stale price while retaining the composition premise.

## R-386

MODEL-CORRECTION in the store replay. The seat counter fell from 12 to 6
during the disconnected interval and advanced from version 0 to 1
at reconnect. With the setup log still present, deleting the version
sample skipped the window entirely. [The recorder and replay](0443-release-capture.guide.md#b1)
now require both observations together on the mount frame. The fixture
exercises immediate and reconnect-time increments. It removes the
sample, removes the log, truncates the second setup, mislabels the
mount and substitutes a stale next value. Each must fail StoreAgreement.
An ordinary capture has neither observation.

## R-387

MODEL-CORRECTION in proof discovery. Eleven admitted context, effect and
ref relations were also checked properties. Asking for either spelling
of the same definition returned an ambiguity. Lookup now combines the
two views only for an admitted relation and the identical checked
definition. A collision with a private property still fails. The
[consumer table](../skills/react-tla/SKILL.md) and lookup use the same
allow-list. The regression resolves all 276 admitted relations by module
and path. A listed caller exercises the module. Consult its configuration
before assigning evidence to a particular relation.

The consumer checks also encountered caller errors. Mixing record or
integer actions with a string marker, comparing integer snapshots
against `"throws"`, omitting a transitive module, auditing a copied
environment as local code and supplying a list of premise objects all
failed before a valid check. Use homogeneous tokens, load dependencies
with `moduleLibraries`, audit the caller files and give premise IDs or
a map of justifications. The installed example uses this procedure.

## R-388

MODEL-CORRECTION in two consumer entry points. The context module printed
`react-tla/contracts/context.tla` as its export, but copying that value
into `explain` returned an unknown proof. The lookup now indexes the same
module summary under its exact package export. The sweep checks every
listed contract and environment against the package manifest.

An empty directory supplied by `withScratch` also raised `EEXIST`
before `stageProfile` wrote a file. Staging now creates missing targets
and reuses byte-identical ones. A conflicting model, configuration or
helper still raises `EEXIST` and identifies the path. The controls stage
the same profile twice and check that an existing conflict prevents
adding any missing files. Use a separate directory for each different
profile to keep the evidence independent.
