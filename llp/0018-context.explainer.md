# Context

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, context

## Intent and status

Model what a consumer reads from a bounded provider tree. The algorithm and
its refinement check use three nodes. A library can instantiate the public
contract at its own bounds. The contract does not name fiber fields.

Use ContextContract through the [audited consumer table](0331-contract-catalogue.guide.md)
for Place, Publish, OracleNearest and Expected. Other helper definitions belong to
the internal refinement unless the table admits them.

## Behaviour

<a id="b1"></a>
### B1: Read the nearest provider, or the default

A consumer reads the value of the nearest provider of its context above
it. A provider closer to the consumer hides an outer provider of the same
context. A consumer with no provider of its context above it reads the
default value. In the primary configuration the default is 0.

Pushing a provider stores the previous current value and installs the
provider's value. Popping restores the previous value. A read returns the
installed value. Updating a provider pushes its new value. An early bailout
of a provider still pushes the value it already has, so a nested provider
that does not itself change still hides the outer value.

After the inner provider completes, a following sibling consumer still
inside the outer provider reads the outer value, not the inner value or
the default.

TLA tree/l0/context/Context.tla#readsNearest
TLA tree/l0/context/ContextContract.tla#ReadsNearest
TLA tree/l0/context/ContextRefinement.tla#RefinesContextContract

<a id="b2"></a>
### B2: A changed value reaches the consumers it covers

Publishing a new value makes every consumer whose nearest provider is that
one read the new value. The consumer is revised for that commit. Publishing
the same value again does not revise those consumers, and the value they
read stays that value. Equality is Object.is. The primary configuration
uses 0, 1, and 2, where model equality agrees with Object.is.

The revised bit records that the value read in this commit differs from the
provider's previous committed value. It does not claim that React skipped
calling the consumer. Decided context read: the skip belongs with render. The model
does not represent the propagation walk. The host replay checks its
visible result when an unchanged inner provider bails out.

TLA tree/l0/context/Context.tla#changedValueReachesConsumers
TLA tree/l0/context/Context.tla#unchangedKeepsReading
TLA tree/l0/context/ContextContract.tla#ChangedValueReachesConsumers
TLA tree/l0/context/ContextContract.tla#UnchangedKeepsReading

<a id="b3"></a>
### B3: Contexts do not interfere

A consumer of one context does not read a provider of another context.
Changing the other context does not change the value it reads and does not
revise it. A provider matches a dependency only when the dependency is that
same context.

TLA tree/l0/context/Context.tla#contextsDoNotInterfere
TLA tree/l0/context/ContextContract.tla#ContextsDoNotInterfere

<a id="b4"></a>
### B4: One commit shows one value per provider

In one commit, every consumer that shares a nearest provider reads that
provider's one published value. Consumers with no provider of their context
all read the default. This is the leaf reading of context consistency for a
single provider. It does not model stores, and it does not state INV-STARVE
or the R-003 qualification of INV-ATOMIC.

TLA tree/l0/context/Context.tla#oneCommitOneValue
TLA tree/l0/context/ContextContract.tla#OneCommitOneValue

<a id="b5"></a>
### B5: Fixture traces are behaviours of the model

An arrange, offer, and commit trace is well typed. A behaviour that consumes
the whole trace is witnessed by a counterexample to `NeverAccepted`. The
checker verifies the cursor starts at zero and advances once per step
through the supplied length. The committed observation is the happy path. The other fixtures are checked by
the leaf's trace checker. The gate replays those fixtures on React and
checks the steps with that checker. The kit independently matches the
reported parent links, provider offers and all three committed readings
in step order. Each step requires its own observation. The host
driver requires exactly one reading from each declared consumer of its
configured context, including when the expected default value is zero.
Only non-consumer slots receive zero without a reading.

TLA tree/l0/context/TraceContext.tla#WellTyped
TLA tree/l0/context/TraceContext.tla#NeverAccepted

<a id="b6"></a>
### B6: The configured fibers can be placed and published

Placement records a role for every ID from 1 through `MaxFibers`, with no
extra IDs. The alternate configuration checks this against the configured
bound independently of the implementation's `Ids` set. Before placement,
the checked next-state relation must admit every role at every configured ID.
For each configured ID, every role must be reachable in combination with
every subset of lower IDs as its ancestor chain. The lower-ID parent rule
allows each subset by linking its members in increasing order. Checking
roles and ancestry together rules out a fourth provider that can only be
a root and a fourth fiber that cannot reach full depth.

The alternate checks a reachable flat forest in which every fiber is a
provider. In that forest, publishing any configured value vector must
install that vector, including a nondefault value at the fourth provider.

TLA tree/l0/context/ContextContract.tla#PlacementCoversConfiguredIds
TLA tree/l0/context/ContextContract.tla#PlacementCoversConfiguredParents
TLA tree/l0/context/ContextContract.tla#ConfiguredProvidersCanPublish

## Sources

- B1, COMMENTED. `Source packages/react-reconciler/src/ReactFiberNewContext.js:82@f732f2ad70f3`
  pushes the previous value, and
  `Source packages/react-reconciler/src/ReactFiberNewContext.js:91@f732f2ad70f3`
  installs the provider value.
  `Source packages/react-reconciler/src/ReactFiberNewContext.js:129@f732f2ad70f3`
  and
  `Source packages/react-reconciler/src/ReactFiberNewContext.js:137@f732f2ad70f3`
  restore it.
  `Source packages/react-reconciler/src/ReactFiberNewContext.js:553@f732f2ad70f3`
  reads during render, and
  `Source packages/react-reconciler/src/ReactFiberNewContext.js:585@f732f2ad70f3`
  returns the installed value.
  `Source packages/react-reconciler/src/ReactFiberBeginWork.js:3552@f732f2ad70f3`
  pushes on update, and
  `Source packages/react-reconciler/src/ReactFiberBeginWork.js:3793@f732f2ad70f3`
  pushes the same value on an early bailout.
- B2, COMMENTED. `Source packages/react-reconciler/src/ReactFiberNewContext.js:35@f732f2ad70f3`
  is Object.is, and
  `Source packages/react-reconciler/src/ReactFiberNewContext.js:446@f732f2ad70f3`
  ignores a provider whose value is unchanged.
- B3, COMMENTED. `Source packages/react-reconciler/src/ReactFiberNewContext.js:242@f732f2ad70f3`
  matches a dependency to one context.
- B4, DERIVED. @ref LLP 0486#invariant-catalogue. The single installed value
  is `Source packages/react-reconciler/src/ReactFiberNewContext.js:91@f732f2ad70f3`.
- B5, DERIVED. React's own tests state the same reads. Their titles are
  not in the test index, so they are not cited here: "simple mount and
  update", "nested providers", "should provide the correct (default) values
  to consumers outside of a provider", "consumers bail out if context value
  is the same", "compares context values with Object.is semantics",
  "multiple consumers in different branches", and "can read other contexts
  inside consumer render prop" in ReactNewContext-test.js, and "context
  consumer bails out if context hasn't changed" in
  ReactContextPropagation-test.js.

## Invariants

- INV-TEAR — TLA tree/l0/context/Context.tla#oneCommitOneValue
- INV-TEAR — TLA tree/l0/context/ContextContract.tla#OneCommitOneValue

## Model

The algorithm model is a tree of three fibers. A parent link points at a
lower index, or at no parent. Each fiber is a provider, a consumer, or
plain, and names context `a` or `b`. `offer` sets a provider's pending
value to 1 or 2. `commit` publishes every provider, then each consumer
reads the nearest provider of its own context, walking parents. The walk
is the push and pop stack, unrolled for three fibers. A consumer with no
such provider reads 0.

`revised` is true for a consumer when that nearest provider's published
value differs from its previous committed value. Propagation that schedules
a consumer under an unchanged nested provider is not part of this model.
Suspense, dehydrated fragments, host transitions, and lanes are not either.

`ContextContract` is the assumption a library imports. Decided explicit configuration: the
configuration sets `MaxFibers`, `Contexts`, `InitialContext`, `Values`, and
`DefaultValue`. The initial context and default value must belong to their
respective finite sets, and `MaxFibers` is a positive natural number.
When using the parameterized actions directly, supply one role, context
and parent per id to `Place`, using parent 0 or a lower id. The parent
order makes the ancestor walk terminate and lets the greatest matching
ancestor id identify the nearest provider. Supply one value from `Values`
per id to `Publish(values)`. It publishes the provider values together
and sets each consumer's reading from the nearest provider of its context.

The primary configuration keeps all six three-node placements, contexts
`a` and `b` (initially `a`), and values 0, 1, and 2 (default 0).
`ContextContract.alt.cfg` checks four nodes with values 0 and 1, including
placements with three ancestors. It checks the public contract only.
`ContextRefinement` checks contract initialization and each mapped step
or stutter at the primary bounds. It maps fibers 0, 1 and 2 to contract
ids 1, 2 and 3 and expands parent links into ancestor sets. An `offer`
changes only pending values, so it stutters in the projection. A
`commit` maps to the joint `Publish` of the provider values and consumer
readings. This context model excludes store-specific INV-TEAR, INV-STARVE,
and INV-ATOMIC's R-003 qualification.

The trace alphabet is arrange, offer, and commit. Fixtures: `happy-path`,
`nested-providers`, `restore-outer-provider`, `consumer-outside-provider`,
`inner-only`, `two-contexts`, `bailout-propagation`, `unchanged-value`, and
`same-provider-consumers`.
`inner-only` is a chain of an outer provider, an inner provider, and a
consumer under the inner one. An outer value change does not change that
consumer. An inner value change does.
`restore-outer-provider` places a childless inner provider first and its
consumer sibling second, both under the outer provider. The providers
swap values across two commits. After the inner provider pops, the
sibling reads 1 and then 2, the outer value in both commits. A leaked
inner value would give 2 and then 1, and resetting to the default would
give 0 both times. The model checks the sibling's nearest-provider reads,
while the host replay exercises the push and pop.
`bailout-propagation` nests a consumer of `a` under an unchanged provider
of `b` and changes the outer provider of `a` from 1 to 2. The replay
reuses the inner provider element, including its children, across the
update. With no child work already pending, the bailout is where React
must propagate the change to reach the consumer. The planted transform
removes the lazy propagation call before the bailout's child-lane recheck,
leaving the first reading at 1 and the second stale at 1 instead of 2.

Element identity is a host replay input, not part of the model trace.
The algorithm and fixture bound is three fibers. A React tree with both an
inner consumer and a following sibling consumer is outside this model’s
scope and belongs at L2.

## Rulings

No backwards failure is recorded for this leaf.

## Verification and completion

Run
`react-tla check --only Context --only ContextContract --only ContextContract.alt --only ContextRefinement`
for the ordinary profiles and their mutants. Run
`node node_modules/@0no-co/react-tla/tree/l0/context/checks.mjs` to stage fixture steps for
`TraceContext.trace.cfg`. An accepted trace reaches the end, violating
`NeverAccepted` with `WellTyped` intact.
The rendered readings are host-visible. The fixtures run on the pinned
build and on React 19.3.1, in development and production, on both hosts.
The strict gate checks each fixture against the model before that replay.
`ImplementedNearest` and `OracleNearest` are the same rule. They stay
separate so a mutant can change the implementation and leave the oracle.
There is no separate generator. The nine fixtures are the host traces.
