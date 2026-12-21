# Joint consumer profiles and premise discharge

**Type:** Guide
**Status:** Active
**Systems:** Bounded compositions, library audit and replay

## Intent and status

Six joint profiles cover six specific histories.
Each guarantee is conditional on the named premises and the consumer's
mapping to that history. To receive a named group result the audit requires an exact match to one binding. See also [private actions and shared steps](#check-a-private-product-or-a-shared-step). This supersedes the internal-only
status recorded in [R-383](0451-commit-observations.explainer.md#r-383).
The private helpers of each history remain private.

## Choose a joint profile

<a id="b1"></a>

Prose-only. Run `react-tla explain StoreAttempts`, or use any
name below. Each result includes the callable operators and both bounds.
The module fixes the constant from its primary configuration. Passing
`true` as the second argument to `jointProfile` selects the alternate.
Both use the original initialization and transitions. A temporal profile
also keeps its fairness conditions. Use the configuration returned with
the module. The audit needs that configuration beside the module or
supplied explicitly. Keep each generated invariant and temporal property
in its original section. You can add a monitor for an application assertion
on this same history. A missing or reclassified obligation leaves the
composition notice in place.

| Profile and primary / alternate distinct states | Required premise IDs and scope | Conditional guarantee |
| --- | --- | --- |
| [StoreTransitionTicket](0448-resource-attempt.explainer.md#b4) 508 / 396 | `registeredSamples` registers both readers of one source. `finiteBlockers` bounds blockers at two / one. `explicitSettlement` supplies the outcome for the owned ticket. `blockingRetry` services a failed review or refresh. | The protected screen survives suspension. A discarded attempt cannot seal. Publication and refresh use the reviewed cut and owner. |
| [CommitTicket](0451-commit-observations.explainer.md) 94 / 94 | `retainedChain` supplies the same parent chain at depth two / one through update. `singlePhaseSlots` fixes one slot per phase per node. `explicitService` supplies the commit and callback turns. `suppliedPaint` reports paint independently. | One sealed attempt supplies the provider, host, ref and complete ordered callback log. Development replay leaves the installed ticket unchanged. |
| [HydrationOwnership](0447-store-attempt.explainer.md#b3) 22 / 15 | `singleRegion` selects one region and reader. `isolatedRequests` separates server and client stores. `transferredReading` supplies the hydration reading independently of live text. `explicitDisposal` releases abandoned and removed registrations. | Markup and reading determine reuse or recovery, including a split at equal versions. Only the committed listener survives subscription. Removal retains none. |
| [StoreAttempts](0447-store-attempt.explainer.md#b1) 130 / 65 | `selectorAdapter` maps source epoch, reader, selector and input versions to the model's Select and Project. `selectorEquality` preserves the adapter's token classes. `notificationDelivery` supplies the specified immediate or deferred service. `explicitDisposal` releases provisional tracking and live registrations. | The review decision, selected output, listener balance and refresh agree for each attempt with two / one reader choices. |
| [LifetimeHistory](0452-lifetime-history.explainer.md#b4) 29 / 21 | `normalizedTopology` supplies parent and target identity, tags, holes and grouping. `stableIds` maps keys to application identities. `cachePolicy` keeps a saved draft independently of mounted rows. `editionPolicy` requires both current parts to print. | Across seven / five steps, replacement and removal retire tokens. A late wake cannot revive the old owner. Visibility, reset, cache and printing follow the supplied policies. |
| [QueueSearch](0449-action-queue.explainer.md#b2) 1,036 / 1,084 | `singleQueue` supplies one pure ID fold. `boundedArrivals` admits the checked early or late inputs and one / two linked deferred calls. `fairHost`, `fairClock` and `fairNetwork` weakly service continuously enabled host, timer and completion steps respectively. | Ticket order, transfer, interruption, rebase, action rollback and current request at each frame are safety obligations. Serviced is conditional progress for the finite history. |

These are histories at named bounds. They give no deadline. Even with
service, checks on the application's selector, edition or network policy
are conditional on the supplied adapter. To replay the selector adapter,
run `NODE_ENV=production node node_modules/@0no-co/react-tla/tree/l0/external-store/attempts.mjs release production`.
Use `development` in both positions for the development control.
The [adapter](../tree/l5/library-contracts/selector-attempts.mjs) exposes
`inputs`, `captureSelectorWord` and `validateSelectorWord`. Its independent
rows include committed text, sampled tokens, attempts and listener receipts.

## Audit the binding

<a id="b2"></a>

Prose-only. This installed example assumes the two reader choices, the
fixed pure selector and token equality, the bounded notification word and
explicit subscription cleanup of the supplied adapter.

```js
import { auditPublicBoundary, checkModule, jointProfile, moduleIndex,
  moduleLibraries, stageProfile, tree, withScratch } from '@0no-co/react-tla'

const p = jointProfile('StoreAttempts')
withScratch('reader-', home => {
  const file = stageProfile(home, p.module, p.source, p.config)
  const declaredPremises = {
    selectorAdapter: 'Use the two bounded Select inputs and Project',
    selectorEquality: 'Compare the v0 and v1 tokens within one reader scope',
    notificationDelivery: 'Use Deliver before draining a queued notification',
    explicitDisposal: 'Unmount and release all provisional tracking'
  }
  const audit = auditPublicBoundary([file], { declaredPremises })
  if (!audit.joint) throw Error(JSON.stringify(audit.notices))
  const libraries = moduleLibraries(tree, moduleIndex(tree), file)
  const run = checkModule(p.module + '.tla', p.module + '.cfg', home, 1, libraries)
  if (run.status !== 0) throw Error(run.output)
})
```

Keep the generated declarations, one named instance, bound substitution
and projection aliases intact. Append derived observations before the
closing delimiter. The audit compares this single module against the
generated binding, including its name and the separator closing the last
projection. Begin the suffix with a new operator definition. Even a harmless rewrite can forgo
automatic discharge. Pass only the caller file to the audit. The checker
loads the canonical dependencies from the installation. For original
in-process results, `consumerVerdict` checks the pristine caller and
the sources actually loaded against this binding. It also audits the
configuration actually checked for the pristine run and each alternate.
Supplying a full configuration after checking fewer obligations or adding
a constraint cannot discharge the composition notice. This rule also
applies to the private products below. For external diagnostics verify the
files and configuration separately.

Without an independent proof an additional
interface, a second instance, a different bound or an omitted premise
keeps `multiContractComposition`. The notice lists missing IDs. Declaring
the notice itself cannot waive it. The older StoreBoundaryEnvironment
and TransitionSchedule also retain this notice.
The audit counts public instances across the supplied modules, including
repeated bindings and environments with no underlying contract imports.

The audit establishes the scope of the binding. It cannot establish
that the declared premises hold in an application, authenticate a solver
run or prove a new property. Preserve the projections and directives
when checking additional derived observations. Grade the caller and the
original profiles separately. See [evidence correspondence](0450-evidence.guide.md).

## Check a private product or a shared step

A caller can also discharge coupling by showing that all actions are
independent or by implementing a published directional implication. The
[register](0476-composition-coverage.guide.md) names the residual inputs
for each pair. Only the six original bindings set `joint`. An unresolved
edge keeps the notice even if every other projection passes. A missing
required operator premise remains a separate grading failure.

The installed [profile builder](../src/composition/composition-profiles.mjs)
constructs closed callers from one to six components. Run this example
in an installed project. It checks the private traversal and gate, then a
two-reader publication. The negative observation must actually be reached.

```js
import { auditPublicBoundary, checkModule, moduleIndex, moduleLibraries,
  stageProfile, tree, withScratch } from '@0no-co/react-tla'
const { compositionProfile } = await import(new URL(
  './src/composition/composition-profiles.mjs', import.meta.resolve('@0no-co/react-tla/package.json')))
for (const parts of [['visit', 'reveal'], ['readers']]) {
  const p = compositionProfile(parts)
  withScratch('observations-', home => {
    const check = (name, cfg) => {
      const dir = home + '/' + name
      const file = stageProfile(dir, p.module, p.source, cfg)
      const libs = moduleLibraries(tree, moduleIndex(tree), file)
      if (name === 'safe') {
        const declaredPremises = parts.includes('readers')
          ? { sameStoreCut: 'Both positions sample one getter in this root frame' } : {}
        const audit = auditPublicBoundary([file], { declaredPremises })
        if (audit.notices.length || audit.requiredPremises.length) throw Error(JSON.stringify(audit))
      }
      return checkModule('Composition.tla', 'Composition.cfg', dir, 1, libs)
    }
    const safe = check('safe', p.config)
    const witness = check('reach', p.config.replace('INVARIANT Safe', 'INVARIANT Never'))
    if (safe.status !== 0 || witness.status !== 12) throw Error(safe.output + witness.output)
  })
}
```

The [audit](../src/composition/composition-audit.mjs) reconstructs all substitutions,
bounds, helper bodies, guards, frames, action choices and properties from
the binding. A comment naming a product cannot certify a different source.
Keep the matching configuration beside the source. The verdict checks the
supplied profiles too. The generator returns the required premise IDs.
Justify them independently in your application. Avoid copying the list
as evidence that the application satisfies them.

* **Private steps.** Each component has its own variables, including input
  cursors and histories. Init takes their product. A step changes only
  its owner's state, with an explicit equality frame on the complement.
  Each other enabled move stays enabled. The conjunction of local safety
  obligations is therefore invariant by induction on the global prefix.
  The terminal monitor never feeds a guard. This also covers copies of one
  component and `transfer` or `transferSmall` with a private observer. Those
  components preserve both HydrationOwnership checks, the original case
  set and all four premises. No other caller imports its internal helpers.
* **Traversal and reveal.** One leaf and one boundary have six joint
  states. The audit also recognizes the direct one-assignment form with
  local names, explicit frames and a nullary helper. Changing the reveal
  guard from `ready` to `visited /\ ready` reads the other owner's cursor.
  It leaves only five states and keeps the notice. A property can still
  pass in this caller. The notice concerns the unproved binding.
* **Root to batch.** In `readers`, supply `sameStoreCut`. The root has
  no pending request, empty children and two context slots. Each allowed
  publication gives the store batch its next ID and two equal values
  from the same frame, each chosen from 0 and 1. This satisfies the batch
  guard without assuming a postcondition from the batch. Layout leaves
  the batch unchanged. The reverse direction fails on a coherent singleton.
* **One effective word.** For `fold`, `attach` and `cohort` supply
  `completeSyncWord` for one selected submission followed by the prepared
  adjustment and `noFinishedIdentityNoops`. Their amounts are both 1 but
  IDs differ. Starting from zero, the common pure operation doubles the
  previous token then adds the amount. The complete word gives 3. In the
  reducer projection this is one measured render-phase batch with two
  renders and one frame. In the ref projection supply `sameAttachmentTicket`
  for the target `three`. Mutation publishes it in the very same queue
  step. Only finish installs it. The three-way `cohort` checks both
  conditions together. Removing either occurrence, splitting the step
  or changing a third participant's ticket loses the binding.
* **Dispatch.** `dispatch` and `priority` use independent inputs.
  `click` uses one atomic step with `oneOrdinaryClick` for the supplied
  target's one ordinary handler issuing one isolated request. Supply
  `suppliedDispatchPath` and `isolatedDOMRequest` as applicable.
* **Transport.** `panel` observes one two-branch response without replay.
  Supply `sameResponseEpoch` and the [transport premises](0331-contract-catalogue.guide.md#public-contract-exclusions-and-signatures).
  The content guard requires both demanded handles to have arrived.
  Try removing `Wire0!Ready(response0)` from that guard by replacing it
  with `TRUE`. Premature content violates `Safe`. Neither delivery nor
  eventual demand follows from the safety check.
* **Progress.** For the finite scripts other than `panel`, passing `true`
  as the second argument adds weak fairness for **each** move and checks
  eventual reachability of the terminal observation. Every unfinished
  script has a continuously available next advance until it takes that
  advance. There are finitely many such advances and each terminal
  observation persists. Fairness of the union alone would permit
  starvation. No endpoint assumes another's eventual progress.
* **Unresolved publication.** For `pair:FI`, an idle commit can coexist
  with an independent ref publication entering its layout window.
  [Commit phase evidence](0460-composition-commit.explainer.md) requires
  aligned mutation and finish and the companion projection. A matching
  pair name grants neither. Check `react-tla explain pair:FI --walk`.

Other helper imports, shared services, additional callbacks and arbitrary
temporal formulas require separate evidence. The audit leaves the notice
when it cannot establish the entire product. Each bound applies to that
component's own projection. The generator's size limit is not a cutoff
for other histories.


## Verification

Run `node node_modules/@0no-co/react-tla/examples/check-joint-consumer.mjs`
from an installation. The driver checks both bounds of all six profiles
and inverts one reachable observation on each. The version 2 evidence
inventory in `examples/group-evidence.mjs` records the observer digest,
module closure, directives, projections and solver results. The original
model mutants and pin and release observations remain attached to the
six linked specifications. Browser paint, arbitrary selector code and
eventual wall-clock service are outside those traces.

## R-394

INTENDED under joint profiles and exact matching. The twelve generated callers reproduce
the distinct counts above. Each inverted observation exits 12. For
CommitTicket the final paint is 3 and the next commit counter is 4.
A draft witness equating that counter to 3 was a mistake in the
test. The corrected witness uses the painted ticket. The audit tests
remove each premise in turn, duplicate the binding, change a projection
and mix in an unrelated interface. Every such composition keeps its
notice. Only the exact group supplies the shared history.

MODEL-CORRECTION in the consumer guidance. The initial descriptions of B4
in LLP 0448, QueueSearch in LLP 0449 and the earlier R-383 exemption
contradicted the binding tests. The six single-instance controls
discharge with all listed premises. Both former consumer observation exemptions retain
the notice in the audit regressions.

MODEL-CORRECTION in the lookup test budget. The full index sweep hit Vitest's
five-second limit under parallel suite load at 5,018 ms. The isolated
sweep passed in 711 ms with the same inputs. The sweep now has the
same 20-second budget as the pairing index test. All operator, premise
and alias assertions still run.

MODEL-CORRECTION in counting compositions by distinct transitive contracts
alone. A caller using cache Reuse and scheduler RootChoice had zero
contract imports and received no notice after declaring both operators'
premises. The two instances now retain the notice, as do a helper with a
second cache binding or a memo contract. One cache binding alone has no
coupling to declare.

MODEL-CORRECTION in the audit. Continuing the final OwnedListener definition
with a false conjunct preserved the prefix but failed the invariant in
the initial state. Such continuations keep the composition notice. A
local importer could also reach the private Listeners helper through
the inherited joint alias. The public operator check now follows that
alias through local importers. An inherited OwnedListener remains callable.
The generated separator prevents continuing an alias while permitting a
new higher-order definition such as Observed(F(_)) == F(TRUE). The first
signature check incorrectly excluded this valid definition.

MODEL-CORRECTION in alias scope. A LOCAL hydration instance did not export
its alias. The solver accepted an importer reusing that name for the
cache environment, but the inherited scan rejected the cache call.
The importer now receives the composition notice. Private helper access
inside the declaring module still fails.

MODEL-CORRECTION in the three-module variant. A middle module using LOCAL
INSTANCE could see the hydration alias, but its importer could not.
The audit followed that edge too far and rejected an unrelated cache
alias. The corrected scan stops at the middle module, where it still
rejects private access. Removing LOCAL restores the inherited check.

MODEL-CORRECTION in treating a LET instance as exported and in attributing
an importer's own cache call to the inherited hydration alias. Both legal
uses of Reuse now pass the operator check with the coupling notice.
Removing the local cache binding and calling the inherited private
Listeners helper still fails. A LET instance is checked inside its
declaring module. The scan remains conservative about name reuse there.

MODEL-CORRECTION in the companion CLI test budget. The five-process check
of full conformance IDs took 5,942 ms under suite load and 3,441 ms
in a focused pass. It now uses the pairing suite's 20-second CLI budget.

MODEL-CORRECTION in forwarding an additional binding. A middle module
exporting the cache Reuse operator under the inherited hydration alias
passed the solver, but its caller failed the audit. Resolve the admitted
operators at each use site, including re-exports. The caller passes with
the composition notice. A LOCAL cache binding does not export Reuse,
and a nested private hydration helper remains inaccessible.
