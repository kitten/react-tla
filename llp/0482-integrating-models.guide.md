# Checking several models on one execution

**Type:** Guide
**Status:** Active
**Systems:** Configured models, joint behavior and coverage

Use `@0no-co/react-tla/integration` to test a hypothesis about **one shared execution**.
For example, can the parent of a portal target issue a click update, share
a root with a gesture, and read a Flight result at the sync checkpoint?
Which cases allow a fallback? Which deliveries reach the error boundary?

```sh
node --input-type=module <<'JS'
import { integrationExamples, checkIntegration } from '@0no-co/react-tla/integration'
for (const [name, request] of Object.entries(integrationExamples())) {
  const run = await checkIntegration(request)
  console.log(name, run.pass, run.evidence.execution, run.result.distinct, run.missing)
  if (!run.pass) {
    console.log(run.result.name, run.result.message)
    for (const step of run.result.trace ?? [])
      console.log(Object.fromEntries(run.variables.map((v, i) => [v, step.state[i]])))
    process.exitCode = 1
  }
}
JS
```

Await `checkIntegration(request)` on every path. It returns a promise
because participant graph extraction is asynchronous. The other three
functions remain synchronous.

These are finite hypotheses about model behavior. Each run checks **all**
the properties of the selected configurations on the product and the
caller's additional assertions. The caller supplies the environment,
including which inputs and interleavings to allow. A pass applies only
to those executions. Use [public audit](0458-joint-profiles.guide.md)
for library admission and [model links](0481-model-links.guide.md) for
source evidence. The product grants no new public operators, transfer
of evidence to another profile, or claim about a runtime capture.

## Selecting the scope

1. List each producer, consumer and shared resource. Include callbacks,
   cancellation, retries, possible host service, and any visible effects
   of a stopped event or failed delivery. Use `find`, `explain` and
   `integrationProfiles` to locate the configured callers.
2. Give preference to a caller that already supplies the needed mapping.
   For example, `FlightSuspenseBridge` binds a read to its delivered slot,
   visible frame and error observation. Review its actual configuration,
   allowed actions, missing behavior, and [premises](0459-composition-assessment.guide.md).
3. Inspect `buildIntegration(request)` before paying for a large search.
   It returns the generated `modules.Integration`, unchanged transitive
   sources, `config`, selected `profiles`, and required witnesses. Review
   `bridges` for other configurations whose overlap with the selected
   sources spans multiple instances and fits inside no one instance.
   Review `pairs` for every pair of public contracts in those sources,
   including directional inputs, unresolved pairs and companion properties.
   Both lists are leads. A shared import alone establishes no binding.
4. For each applicable behavior, include the corresponding profile and
   map its interactions, or check it under an explicitly separate scope.
   Revisit the choice when adding a coupling. Two independent copies of
   the same scheduler still have independent queues. To model one common
   scheduler, give it one instance and send both producers through it.

```js
import { integrationProfiles } from '@0no-co/react-tla/integration'
const hits = integrationProfiles(['RootScheduleContract', 'LaneSelection', 'SchedulerContract'])
console.log(hits.filter(x => x.touches.length === 3))
```

The keys identify modules in the model catalogue, including helpers.
Results cover the union of callers and sort by the number of distinct
requested modules in each closure. With no keys, the static scan at this
revision finds 835 configuration files. It can extract named machines for
621 profiles across 405 modules from L0 through L5 and addons. The other
214 entries carry an `unsupported` reason. This counts parsed profiles,
not successful runs. The scan does not execute the checker. It cannot
infer semantic applicability from imports, discover a missing behavior
from application code or decide which public assumptions actually hold.

## Describing a new caller

The [request type](../src/integration/integration.d.ts) takes trusted TLA+
expressions. The following caller tests whether two bounded lane selectors
with different deferred domains can admit and schedule a shared sync
request while also receiving private deferred work.

```sh
node --input-type=module <<'JS'
import { checkIntegration } from '@0no-co/react-tla/integration'
const result = await checkIntegration({
  models: { A: 'LaneSelection', B: 'LaneSelection.alt.cfg' },
  state: { phase: '0' },
  steps: {
    Private: { when: 'phase = 0', advance: { B: 'B!Next' },
      where: String.raw`B_Sync \notin B_pending'` },
    Admit: {
      when: 'phase = 0', enabledWhen: 'phase = 0',
      advance: { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' },
      set: { phase: '1' }
    },
    Flush: {
      when: 'phase = 1', enabledWhen: 'phase = 1',
      advance: { A: 'A!Select({A_Sync}, {})', B: 'B!Select({B_Sync}, {})' },
      set: { phase: '2' }
    }
  },
  terminal: 'phase = 2',
  invariants: {
    Coupled: String.raw`(A_Sync \in A_pending) = (B_Sync \in B_pending)`
  },
  covers: { Residue: 'phase = 2 /\\ B_pending # {}' }
})
console.log(result.pass, result.result.distinct, result.missing)
JS
```

* **State and bounds.** Use a module key for the primary profile or an
  exact configuration key for another bound. Each named instance gets
  fresh variables and constants, including inherited declarations.
  `A_pending` names a variable, `A_Sync` a constant and `A!Request` an
  operator. Equal model value tokens still denote equal values across
  instances. Use letter-led alphanumeric names and reserve the prefix
  `Joint` for the generator. Give extra caller variables initial values
  in `state`. The optional `initial` predicate narrows the product of the
  configured initial states.
* **Steps.** The step list is exhaustive for this caller. Each enabled
  branch can run next. In `advance`, `true` admits every configured next
  step of that participant. A string adds a filter **after** generating
  its successor. Later entries may refer to earlier primed variables.
  Use `where` for a relation over all successors, `when` for a guard
  and `set` to update caller state. Omitted participants and caller
  fields stutter. A caller-only step must update caller state.
  Include a private branch for every intended source of interference.
  An action filter constrains a state pair. Two operators with the same
  before and after values are indistinguishable without a recorder.
* **Obligations.** Put facts that must hold in `invariants` or temporal
  `properties`. A filter can silently remove a bad transition. Use
  `enabledWhen` to check that **every** reachable state meeting the
  predicate admits a joint successor changing all participants.
  This is existential over successor choices. To require all distinct
  inputs, separate the offers or enumerate a caller-owned input first.
  Check the binding itself, such as common root identity, in an assertion.
  Follow the [projection argument](0480-composition-proofs.explainer.md)
  for obligations beyond the tested product.
* **Service.** Deadlock checking is on. `terminal` permits a stutter there
  and leaves all other branches intact. It does not guarantee termination.
  Each selected `SPECIFICATION` is a property of the product, including
  any fairness it demands. For `INIT` and `NEXT` profiles the generator
  uses both predicates directly. An enabledness invariant preserves a
  local deadlock check when configured. Supply `fair: 'WF'` or `'SF'` on
  a product step only with the corresponding service premise. Fairness
  uses model and caller state, excluding the coverage recorder.
* **Witnesses.** Read `pass` alongside the engine status. In addition to a
  completed nonempty exploration, every step must occur with all named
  participants changing, and every `covers` predicate and `enabledWhen`
  trigger must occur. The checker records witness labels in the same search. Separate witnesses can occur on different paths.
  Put a conjunction in one cover or record the history for a single-path
  claim. On failure, `missing` may describe a partial search.

## What the result establishes

`pass` requires a completed, nonempty search with a drained queue, all
configured and joint checks satisfied, no detected assumption of a claim,
all requested witnesses and every extra obligation satisfied. A successful
engine status alone is insufficient. By default the extra guarantees are
bounded safety, global deadlock checking and existential reachability.
Temporal properties in the profiles or request still apply. No extra
progress condition is inferred from two steps sharing a value.

### What is assumed and what is checked

Treat `initial`, `when`, constraints in `advance`, caller assignments and
`where` as premises. For instance, `where: "A_pending' = B_pending'"`
selects equal outcomes. That may be the intended shared identity. It
cannot establish that two independent requests always agree. To check
that claim, remove the equality filter and put
`bindings: { Same: "A_pending' = B_pending'" }` on the step. This checks
every outcome, even stutters. A single disagreement fails
`Binding_Offer_Same` for a step called `Offer`.

The report lists coupling expressions under `premises`. Each entry in
`claims` gives the name, section, formula, premise references and
`assumedBy` locations. A detected overlap prevents a pass even when all
witnesses exist. The check follows equality through nested record and
tuple fields, caller assignments, literal projections and local `LET`
aliases. When a local operator takes another operator as an argument,
the check follows calls through that parameter, including forwarding to
another local operator. For example, with `Apply(F(_), x) == F(x)` and
`Box(v) == <<v>>`, equating `Apply(Box, a)` and `Apply(Box, b)` assumes
`a = b`. A body that ignores its argument imposes no such equality.
A literal index may come from a local name, an operator parameter
or a caller assignment in the same premise group (initialization or one step).
The check compares state invariants with both the input and the output
of a step. Within a binding it keeps these states distinct. For example,
`UNCHANGED A_selected` and `A_selected' = A_selected` both assume a
binding written as `A_selected = A_selected'`.
Comparing two records that contain the pending sets still
assumes that their corresponding fields agree. In the other direction,
assuming equality for every field of two explicit records or tuples of
the same shape also assumes equality of the whole values, including
through caller assignments. Matching only some fields is insufficient.
A function with one index over an explicit enumeration of literal
numbers (including negative integers) or strings has one field per distinct key, including when a
local `LET` name or parameter supplies the enumeration. Such a function can
agree with a tuple or record of the same domain. An empty domain imposes
no equality between the bodies.
For a single named index, `DOMAIN [x \in S |-> e]` is `S` even when
`S` comes from a participant's state. A filter comparing these domains
therefore assumes equality of the input sets regardless of the index
names or function bodies. Multiple indices can give a product domain
and do not support this inference.
For explicit sets, order and repeated members do not matter. An equality
with a singleton fixes each enumerated member to its sole value. A filter
such as `x \in {y}` also assumes `x = y`. Two larger equal sets imply
no correspondence by position.
Equal inputs assume equal results of the same operator. The check follows
applications, membership tests, `IF`, `CASE`, products, sets of records
or functions, and matching `EXCEPT` updates. For example, filtering on
`A_pending' = B_pending'` assumes the binding
`[lane : A_pending'] = [lane : B_pending']`. The converse need not hold
for a record set with another field ranging over the empty set.

The same comparison applies to set filters and maps, bounded quantifiers
and functions over state-dependent domains. It matches corresponding
domains and bodies with bound names identified by position and nesting.
For example, `[i \in A_pending |-> i]` and `[j \in B_pending |-> j]`
agree under equality of the pending sets. A nested function returning
the outer index has a different body from one returning its own index.
Matching binder syntax does not enumerate state-dependent inputs or
infer equality of function bodies from equality of function values.

A membership or subset filter assumes the matching
predicate, including when a record, tuple or literal function projects
it. For example, `[ok |-> lane \notin pending'].ok` selects exactly the
same outputs as `lane \notin pending'`. Only the selected predicate must
hold. If the selected field is a conjunction, each conjunct holds.
Conversely, establishing every conjunct establishes the field. A false
conjunction alone does not identify which conjunct failed.

The check follows comparisons and negation through caller assignments
in both directions. For example, when a step assigns
`flags' = [ok |-> A_pending' # B_pending']`, filtering on `~flags'.ok`
assumes equality of the two pending sets. Filtering on equality of the
sets also assumes the state claim `~flags.ok`. Equality and inequality
are symmetric, so filtering on `~(a' = b')` assumes `b' # a'` even when
caller assignments supply the operands. Negated membership likewise
matches nonmembership. Equality also suffices for membership in a
singleton and for a subset claim. Comparing two predicate results alone
does not assert either predicate. A subset premise cannot force equal inputs.

This is a conservative syntactic check. It can flag equalities in
alternatives or at different times. It cannot decide arbitrary TLA+
implication, expand opaque model operators or prove that the caller
allowed all relevant inputs. Review the listed premises. To test
sensitivity, start with a passing case, weaken just the suspected
restriction or change just the input, then require the exact named
failure with its trace. An empty search, an unreachable fault and a
different earlier failure give no such evidence.

### Branches and histories

`coverage.kind` is `existential`. Inspect `searchComplete`, `required`,
`reached` and `missing`. Even after a complete search this list accounts
only for requested occurrences. A step witness can exercise just one
disjunct. Give the step named `branches` with predicates on the before and
after state to require particular alternatives. The predicates observe
transitions without filtering them. As with step witnesses, every named
participant must move. Use a caller variable to distinguish causes that
give identical transitions.

`sameHistory` requires an ordered sequence of observations on one path.
Each label consumes a distinct position, beginning with the initial state
or a generated successor. Repetitions are allowed. For simultaneous facts
use one conjunction. Each named sequence earns its own witness, so two
separate sequences can still occur on different executions.

### Handoffs and bounds

This example requests a sync admission, checks the shared result, and
requires a path from waiting to a particular branch.

```js
const report = await checkIntegration({
  models: { A: 'LaneSelection', B: 'LaneSelection.alt.cfg' },
  state: { done: 'FALSE' },
  steps: {
    Offer: {
      when: '~done', fair: 'WF',
      advance: { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' },
      set: { done: 'TRUE' },
      bindings: { Same: "A_pending' = B_pending'" },
      branches: { Sync: "A_Sync \\in A_pending'" }
    }
  },
  terminal: 'done',
  covers: { Waiting: '~done' },
  sameHistory: { Delivery: ['cover:Waiting', 'branch:Offer:Sync'] },
  handoffs: { Save: { pending: '~done', response: 'done', service: ['Offer'] } }
})
```

* The main `deadlock` field reports `none`, `deadlock` or `inconclusive`
  for the whole product. Unrelated polling can prevent global deadlock
  forever while a delivery remains impossible.
* Each handoff needs a reachable state with `pending` true and neither
  `response` nor its optional `terminal` true. This local terminal is an
  alternative release such as cancellation. It adds no transition.
  Encode the request identity in the predicates so an earlier reply
  cannot discharge a fresh request.
* Supplying `service` adds a `Blocked` invariant. In every such state at
  least one listed step must be able to move all its participants. The
  caller chooses which steps count as service. A caller-only step must
  change caller state. Availability alone allows indefinite delay.
* A `Response` temporal property requires eventual response or release
  from **every** outstanding state under the declared fairness. Removing
  a service premise can expose a fair suffix with no completion.
  Set `progress: false` with a service list to check availability alone.
* Use `budgetStops` for explicit exhaustion predicates, for example
  `F_events = F_MaxEvents /\\ F_response.phase # "closed"` for an
  unfinished Flight response. Each `Budget` invariant fails if its
  predicate is reachable, even if another participant can move.
  Exhaustion identifies a limit of the chosen bounds.

### How the checker runs the obligations

By default, `checkIntegration` first tries to check the product using
[participant graphs](#composing-participant-graphs). It uses `tla-ts`
`stateGraph` callbacks and an `ALIAS` observation record to group local
states that have the same visible values and future choices. Everystate
validates the root, local checks and graph counts. The joint search
retains caller variables, witness histories and participant groups.
Only a complete, validated pass with every witness can finish here.

Unsupported expressions, a size limit, an invalid or incomplete graph,
a validation mismatch, a parse or evaluation error, a possible violation
or a missing witness all discard this attempt. The next path combines
compatible handoff and budget obligations in one Everystate search.
With no extra obligations or when combining is unsafe, the checker goes
straight to the direct path. There is no public search selector.

The combined configuration includes the same
specification, constants, model checks, caller assertions and global
deadlock detection. It adds the individual invariants and temporal
properties. All model, caller and recorder state stays visible.

A combined result is usable only after a nonempty exhaustive search with
a drained queue, no violation and every witness present. The premise
checks still apply. Combining checks changes the cost of establishing a
result. Its scope remains bounded safety, global deadlock detection,
existential witnesses and the explicitly selected temporal obligations.

The checker uses the original separate checks automatically in these cases.

* The generated configuration shapes, specification or constants differ.
* A caller references generated recorder or step operators, or a module
  uses stateful or random checker operations such as `TLCGet`, `TLCSet`,
  `Print`, `RandomElement` or trace access. Conservative name checks may
  also match text in comments or string literals.
* The combined search encounters a failure, reports an incomplete result,
  lacks a required witness, produces trace evidence or raises a checker
  error. The checker discards that attempt and starts the direct searches
  from the same built product. An error in a direct search remains visible.

Direct checking runs the main configuration with global deadlock detection
and each obligation separately with global deadlock reporting off. A
shorter failure cannot mask another obligation. The retry costs extra on
failing products. Invalid assumptions and unsupported profile inputs
still stop the build before product exploration.

Inspect `blocked`, `non-completion`, `budget-stop`, `unwitnessed`,
`inconclusive` and `satisfied` separately. Every counterexample comes
from the original direct configuration. A temporal counterexample can
include a repeating suffix or a final stutter. The WASM result preserves
the loop-closing action when available. The native JSON comparison checks
the loop destination and trace steps because it omits the closing action.

### Identifying a run

The catalogue guides discovery. A single parse of each selected
configuration supplies the generated checks, normalized bounds, resolved
initial and next operators, properties and sections reported in `profiles`.
`evidence` records the request including
joint formulas, generated configuration, checker name, runtime, version
and binary digest. SHA-256 values identify the selected configurations,
module sources including the generated product, assumption probes and
obligation configurations. The digest covers those inputs, the execution
mode and the request.

`buildIntegration` exposes the direct configurations for inspection.
In the checked report, `evidence.execution` names the execution that
produced the result. It is one of `seam`, `combined` or `direct`.

For `seam`, the configuration and obligation hashes identify the joint
specification being checked. The checker composes participant graphs
instead of running that whole configuration in Everystate.
`evidence.seam` records the extractor version and entry file hash, the
root validation input and each participant's graph input (including
`ALIAS SeamObservation`) and Everystate validation inputs. The evidence
digest includes these identities. In `result`, `distinct` counts reachable
joint locations after grouping. `generated` counts initial combinations
accepted and generated step outcomes, excluding the implicit terminal
stutter. Depth starts at one. These counts exclude local extraction
and validation. Count the joint search once across obligations.

For `combined`, each obligation has its own formula
and status and shares the main configuration, result and state counts.
The hashes in `evidence.runs` all equal `evidence.inputs.configHash`.
Count this search once. For `direct`, including after a retry, the main
configuration and each obligation's own configuration, hash and result
describe the separate checks. Discarded attempts supply no evidence.

Compare these identities before comparing runs with the same
property names. Read the exact diagnostic name, including any qualified
action property such as `P!FlushBoundary`.

## Exercised interactions

The [examples](../src/integration/integration-examples.mjs) use the pinned checkers.
The first two use direct checking. The third reaches 136 joint locations
with `seam`. The table gives the full direct counts for comparison.
The native and WebAssembly Everystate checks agree on these counts. The configured column counts the original
invariants and temporal properties. The total also includes projections,
local deadlock obligations, availability and new joint assertions.

| Caller | Configured | Total | Direct distinct states | Scope |
|---|---:|---:|---:|---|
| gestureFlight | 22 | 33 | 480 | Plain and portal paths, stops, parent bubble click, optional experimental gesture on the same root, one success or error row before or after demand |
| preemption | 6 | 11 | 151 | One concurrent offer, a possible click between yield and restart, a sync receipt before resuming deferred work |
| streamTasks | 15 | 20 | 1,896 | One normal scheduler task per Fizz stream output or end, external readiness and abort with pending retries, two regions |

The first caller requires both model and error arrivals. Its
`history:Portal` witness links the click, gesture, checkpoint, visible
fallback, model arrival and successful portal retry on one path.
We posit a sync checkpoint that reads Flight and
allow a gesture update after dispatch and before the checkpoint. These
are host choices. The [root work-loop model](../tree/l1/lanes-scheduler-work-loop/RootScheduleWorkLoopComposition.tla)
appears in `bridges`. It explicitly excludes suspended gestures. We use
its full scheduling and receipt mapping in the second caller, with no
gesture, and the experimental root schedule in the first. Neither check
covers a gesture interrupting that work-loop model. Flight here begins
with a logical client row, with no server encoding or network claim.

To inspect a witness, negate its predicate as a temporary invariant. The
portal example gives one trace through parent invocation, gesture request,
checkpoint, fallback, row arrival and reveal. The last state alone would
lose the fallback, so the caller records it when the row arrives.

```js
const { gestureFlight } = integrationExamples()
gestureFlight.invariants.NoPortalRetry = '~(' + gestureFlight.covers.PortalRetry + ')'
const { result } = await checkIntegration(gestureFlight)
if (result.status !== 'invariant' || result.name !== 'NoPortalRetry')
  throw Error('Expected the portal retry witness')
console.log(result.trace.map(step => step.action?.name))
```

The integration controls change the lane, read too early, target another gesture root,
admit input during a running callback, count an external event as output
or retain a completed task. Each produces its named violation. Removing
error delivery loses both the error branch and its visible outcome. Increasing the Fizz region
count to three while keeping two external actions admits a deadlock.
Removing weak fairness from a separate synchronized hidden-batch example
violates the original service property.

## Limits

The loader accepts ordinary and addon configurations with fixed value
bindings and identifiable named initial and next predicates. It rejects
constraints, operator substitutions, special runners and unsupported spec
shapes. Symmetry reduction is omitted because a caller can distinguish
otherwise interchangeable identities. Everystate 0.4.13 can skip an
`ASSUME` inside a named `INSTANCE`. Before composition the builder checks
each selected module and its inherited assumptions through a one-state
wrapper with the configured constants. It follows every named instance
path and its inherited modules, naming anonymous assumptions in a probe
copy and checking qualified expressions through the actual substitutions.
A false or unevaluable assumption stops the build. Unsupported scopes
include inner modules, local instances inside expressions and assumptions
behind unnamed, local or parameterized instance bindings. The probe
does not validate the caller's premises.

The product can grow rapidly. Bound caller state and use small profiles.
The Everystate fallback has no time or state cutoff. Parsing a profile
does not guarantee that every nested operator or liveness check will
execute in WebAssembly. A setup error can reject the promise. The result carries no
general cutoff, trace inclusion, runtime correspondence, or completeness
claim for behaviors the caller omitted.

## Direct and combined search counts

The combined fallback checks obligations with identical specifications
and constants in one search, including global deadlock detection. An early
failure leaves other obligations undecided. Only a direct rerun supplies
counterexamples. The public checker never applies a TLA+ `VIEW`.

The fanout comparison adds three weakly fair `LaneSelection` consumers to
`streamTasks`. Each output requests sync work from all three and waits
for all receipts before the next output. The bounds are two Fizz regions,
three chunks, two external actions, three scheduler IDs, a clock bound
of one, zero delay and two deferred classes per selector. The caller
requires delivery with empty queues, receipt availability and eventual
clearance of pending work.

With Everystate 0.4.13, each of seven direct searches visited 26,175
distinct states. Together they generated 472,269 states. The combined
search visited the same 26,175 distinct states and generated 67,467.

## Composing participant graphs

The [default search](../src/integration/seam/integration-seam.mjs) starts with
the freshly built product. Invalid assumptions, including nested
instance bindings, stop the build. A claim already assumed by a premise
goes to Everystate. The premise still prevents a pass.

A participant's **seam** consists of the values the caller observes and
the choices it can make on each named step. For example, two selectors
can both have pending work while only one can select the sync class.
Merging on the pending bit alone can hide a blocked handoff.

1. Keep the generator's exact bindings, declarations and operator arities
   and an independent snapshot in a private map at build time. Check the entire
   product against that snapshot before and after extraction so edits
   cannot leave stale bindings in use. Parse the root and caller expressions
   with `tla-ts`.
   Resolve identifiers and qualified operator applications
   against these bindings. The syntax tree distinguishes current and
   primed variables from field names and string contents. Reuse the local
   TLA+ expressions in a participant specification with the configured
   initial and next predicates. A local initial restriction can also be
   applied here. Dropping other participants and caller guards admits
   extra paths. The specification allows stuttering by other participants.
2. Run `tla-ts` with `stateGraph` callbacks. Read concrete state through
   `getRecord()` and a separate observation record through `ALIAS` and
   `getAlias()`. Compare each fingerprint with the normalized state in
   both directions. Sets and functions compare by content. Require the
   same observations on every visit. Keep explicit self-loops. Wrap each
   local action in a conjunction even for a true filter, since a bare
   alias can report the underlying action name. Reject unknown labels.
   Check the counts and local obligations with Everystate before grouping.
3. Group states by observed values. Split groups until every member has
   the same set of triples of step name, actual movement and destination
   group. A change to hidden state can count as movement even when the
   destination group stays the same. This strong bisimulation lets any
   representative realize each outgoing choice. A path lifts one step at
   a time starting from a concrete initial member.
4. Visit only reachable combinations of groups, caller variables and
   ordered history positions. At a shared step, index each receiver's
   outcomes by the output values already chosen by earlier participants.
   Keep all matches, including different deliveries with the same key.
   Check bindings on every outcome. Credit steps and branches only for
   qualifying movement. Update history before deduplicating destinations.
   A terminal stutter preserves the recorder.
5. Before accepting a pass, run Everystate with the generated configuration,
   including all check directives. An operator name such as `INIT` can be
   valid in a module yet reserved in a configuration. The probe keeps
   the declarations, initial states and fairness conditions. It changes
   only the action in `JointSpec` to `UNCHANGED JointVars` so validation
   stops at the initial states. Its configuration hash matches the joint
   configuration hash. Any failure requires the full product check.

Each participant has three basic Everystate checks. The initial-only search
counts initial states. The full local search checks distinct states and
generated transitions, including repeated outcomes. It retains configured
invariants, action and temporal properties, the specification and any
requested local enabledness. It also evaluates the observation record to
catch local evaluation errors. A third search drops only explicit self-loops.
The reachable state count must stay fixed and the generated count must
fall by the number of self-loops seen by the callbacks. For each action
except the last, repeat its disjunct in the local next relation. This
keeps reachability fixed and increases the generated count by that
action's transition count. The total determines the remaining count.
Each must match the callbacks for that label.

A private failure may be impossible jointly, so it always requires a full
product check.
Agreement of counts alone cannot establish that two graphs have identical
labelled edges. The independent direct product remains the reference for
the full decision and all traces.

Local expressions run in TLA+. The caller language covers Boolean and
signed 32-bit integer operations, membership in explicit sets or integer ranges,
and equality of supported observations, including flat sets of untyped
model values. Comparisons across incompatible kinds, including indexed
joins and membership tests, go to Everystate for evaluation. An integer
overflow also requires the original checker diagnostic.
An `initial`, `when` or `terminal` expression containing a disjunction
goes to Everystate, even when the expression reads a single participant.
During state generation Everystate can enumerate both arms. Treating
the expression as a Boolean test could skip an error in the second arm
when the first arm is true.
Cross-participant `where` accepts conjunctions of equalities
between primed local outputs. Both `gestureFlight` and `preemption`
use another participant's output inside an `advance` expression, so
they take the Everystate path before extracting any graph.

Availability, budget stops and global deadlock are separate checks.
For each eventual response the seam search requires one fixed weakly or
strongly fair step with a moving outcome available in **every** pending,
unsettled location. Every outcome of that step must settle the request.
Other steps must settle it or keep it pending. Hence a path that waits
forever would continuously enable the fair step and never take it.
More general progress arguments and joint temporal formulas go to
Everystate.

The seam search assumes trusted deterministic models and caller expressions.
It uses syntax tree source ranges for single-line caller expressions.
Caller `LET` bindings, quantifiers, ambiguous or unresolved names, mixed
current and successor observations, unsupported lazy values, inconsistent
fingerprints and products copied without their private metadata all take
the Everystate path. Local model definitions can still use their
own binders. Unsupported inputs, incomplete graphs, failed checks,
missing occurrences and inconclusive progress all return to Everystate.
Only direct checking supplies traces. The focused tests compare the
full decision, including premises, ordered history labels, individual
obligations and diagnostic traces, against a separate direct search.
A successful seam search is bounded by the same configuration and
declared observations as the original request.

The larger example broadcasts to six `LaneSelection` instances with one
sync class and two deferred classes each. All queues must be empty before
a broadcast. Each receiver requires its old pending set to be a subset
of its successor. In this model a request preserves or grows that set
and a selection removes at least one class. This filter picks exactly
the request transitions without a caller quantifier. A comparison checks
this equivalence on all 448 configured selector transitions.
Receivers must agree on urgency, so there is one sync outcome
and up to 64 deferred combinations. Each receiver drains independently.
The caller checks single-item queues, both branches, complete drainage
and a deferred broadcast followed by receipt A and then a sync broadcast
on one history.

| Caller | Local states → observation groups → refined groups | Direct distinct per search | Joint locations | Joint transitions |
|---|---|---:|---:|---:|
| streamTasks | Scheduler 24 → 2 → 6, Fizz 67 → 13 → 26 | 1,896 | 136 | 233 |
| fanout | Same pair plus three selectors each 4 → 2 → 2 | 26,175 | 962 | 2,776 |
| broadcast | Six selectors each 32 → 10 → 12 | 232,810 | 414 | 1,272 |

| Participant | Initial states | Local transitions | Explicit self-loops |
|---|---:|---:|---:|
| Scheduler | 3 | 30 | 0 |
| Fizz | 1 | 79 | 0 |
| Each fanout selector | 1 | 6 | 2 |
| Each broadcast selector | 1 | 116 | 48 |

Joint locations exclude the local searches and the last occurrence
labels. Refinement scans all local
edges and sorts each state's distinct choices on every split pass.
Indexed lookup avoids enumerating rejected pairs. Matching outcomes
and reachable joint locations can still grow exponentially. The
collector stops before retaining more than 5,000 distinct states or
50,000 generated transitions per participant. It also limits initial
callbacks to 5,000. A callback error stops collection even if the checker
retries the failing step. The joint search allows 100,000 locations and
1,000,000 transitions. Exceeding any limit discards the attempted decision
and retries with Everystate. These count limits do not bound individual
value size, checker evaluation time or the fallback search.
