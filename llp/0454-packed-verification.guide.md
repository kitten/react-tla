# Packed consumer verification

**Type:** Guide
**Status:** Active
**Systems:** Consumer contracts, observation environments, replay and proof lookup

## Intent and status

This is a bounded verification record. The package revision and React pin
identify the code under test. A runtime observation of a library does
not extend a checked property to other branches of that library.

## Contract profiles

At `cc97a08e` the public surface included 23 contracts and 14 standard
environments. The new checks covered [store attempts and hydration](0447-store-attempt.explainer.md),
[resource outcomes](0448-resource-attempt.explainer.md), [actions and interruption](0449-action-queue.explainer.md),
[commit observations](0451-commit-observations.explainer.md),
[lifetime histories](0452-lifetime-history.explainer.md) and
[hook observations](0453-hook-observations.explainer.md). Eighteen selected
profiles caught 87 mutants. The separate 880 conformance checks passed
across the pin and React 19.3.1. [Evidence correspondence](0450-evidence.guide.md)
reports duplicate and unrelated evidence separately from the grade.

## Conditions for consumer claims

- [Capture](0457-trace-capture.guide.md) is opt-in. A missing event matters
  when a selected profile or replay needs it.
- Dependency reuse, discard and restore, committed refs and comparator
  behaviour are bounded observations with [specific premises](0455-cache-observations.explainer.md).
- [Root choice, transfer, preemption and progress](0456-scheduler-environment.explainer.md)
  depend on clock, cancellation, arrival, delivery and settlement. Host
  and scheduler steps use weak fairness unless a profile explicitly
  needs strong fairness.
- [Correspondence warnings](0450-evidence.guide.md) are advisory. Adding
  an unrelated counter replay and a duplicate GoodHistory run changed
  the evidence label but left one distinct bound and the same verdict.
- The [versioned trace codec](0457-trace-capture.guide.md) distinguishes
  values injectively. Legacy words fail only when ambiguity affects the
  property under test.
- Each of the [six joint profiles](0458-joint-profiles.guide.md) guarantees
  its listed observations under the stated premises.
- The audit clears the composition notice only for an exact group match
  with every premise supplied. Partial matches can miss interference.

## Installed consumer checks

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
`@0no-co/react-tla/contracts/context.tla` as its export, but copying that value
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
