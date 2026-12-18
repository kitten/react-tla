# Request caches, refresh and conditional reads

**Type:** Explainer
**Status:** Active
**Systems:** Flight on Node and client rendering on a mutation host

## Intent and status

Trace a cached computation through consecutive and overlapping Flight requests and a resource
through two client refreshes. The pin is React
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. The release is React
19.3.1. Both use the ordinary builds in development and production.

## Behaviour

<a id="b1"></a>
### B1: Keep results and thrown errors by argument tuple for one request

In a Flight request, `cache` returns the same object or throws the same
error for a repeated tuple. Two distinct empty objects give different
entries. NaN matches NaN and the two signs of zero match. Omitting the
second argument differs from passing undefined. A retry reuses the
first result and error. A second request starts fresh with the same
wrapper and arguments. Outside a request and on the client each of
two identical calls runs the function. Two simultaneously suspended
requests reading the same object key through the same wrapper also
have distinct values and distinct cached exceptions. Retrying either
request reuses only its own entries.

TLA tree/l0/request-cache/RequestCache.tla#RequestMemo
TLA tree/l0/request-cache/OverlappingRequests.tla#SeparateEntries
TLA tree/l0/request-cache/ClientCache.tla#ClientBypass

<a id="b2"></a>
### B2: Tie cancellation to the request

`cacheSignal` gives null outside a request and on this client. Each
Flight request has one distinct AbortSignal. It stays live during
suspension and on retry. Normal completion, including a completed
response carrying a rejected read, aborts the signal once with a
completion reason. Explicit abort delivers the caller's reason once.
When two requests are suspended, finishing one leaves the other signal
live until its own request finishes. The test covers both finish orders.

TLA tree/l0/request-cache/RequestCache.tla#SignalLifetime
TLA tree/l0/request-cache/OverlappingRequests.tla#IndependentCancellation
TLA tree/l0/request-cache/ClientCache.tla#ClientBypass

<a id="b3"></a>
### B3: Key resources by factory in the active cache

At the pin, `unstable_getCacheForType` calls the factory directly outside
render. Flight shares a defined result across repeated reads and a retry
of the same request. Different factories and subsequent requests receive
fresh resources. A factory returning undefined runs on both reads.
Client reads share a resource until refresh. React 19.3.1 omits this
export from both entries.

TLA tree/l0/request-cache/RequestCache.tla#RequestFactories
TLA tree/l0/request-cache/ClientCache.tla#ClientFactory

<a id="b4"></a>
### B4: Replace the root cache and retain the refresh function

`unstable_useCacheRefresh` returns a stable function across updates.
On the pin, refreshing this reader replaces the resource and causes a
render. An unseeded refresh calls the factory. A refresh seeded with
its key supplies the exact seed without calling it. In React 19.3.1
the fixture has no factory subscription. Neither refresh re-renders
this reader and the seed argument warns only in development.

TLA tree/l0/request-cache/ClientCache.tla#Refresh

<a id="b5"></a>
### B5: Distinguish the experimental server transition entry

Calling the pin's server `startTransition` throws a TypeError before
entering the scope, both outside render and from a Flight component.
React 19.3.1 omits the server export. Client transition evidence stays
with [LLP 0021](0021-transitions.explainer.md#b1).

TLA tree/l0/request-cache/RequestCache.tla#ServerTransition

<a id="b6"></a>
### B6: Dispatch conditional use calls by the supplied value

The client conditionally calls `use` for a context and a fulfilled
thenable between a ref and state. Turning the reads on, off and on
again gives the provider value and the fulfilled value whenever enabled.
The ref identity and original state survive the changes.

Flight reads a fulfilled thenable immediately. A client context, 17 and
null throw distinguishable errors. After these probes the component
either skips a pending Promise or calls `use` on it. Fulfillment and
rejection each retry the component once. The first yields the value
and the second sends the rejection through the request error path.
Aborting while suspended sends the caller's error without a retry.
For an overlapping pair, each client receives only its own fulfillment
value or failure digest. Resolving a gate after abort does not add
a render by the next observed turn.

TLA tree/l0/request-cache/RequestCache.tla#FlightUse
TLA tree/l0/request-cache/OverlappingRequests.tla#RoutedReplies
TLA tree/l0/request-cache/ClientCache.tla#ConditionalUse

## Sources

- OBSERVED B1, `Source packages/react/src/ReactCacheImpl.js:61@bd1b10d8245d`.
- COMMENTED B1, `Source packages/react/src/ReactCacheClient.js:16@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react/src/ReactCacheImpl.js:165@bd1b10d8245d` and `Source packages/react/src/ReactCacheClient.js:43@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-server/src/ReactFlightServer.js:8279@bd1b10d8245d` and `Source packages/react-server/src/ReactFlightServer.js:8532@bd1b10d8245d`.
- OBSERVED B2 and B3, `Source packages/react-server/src/flight/ReactFlightAsyncDispatcher.js:25@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react/src/ReactHooks.js:44@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberAsyncDispatcher.js:18@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-reconciler/src/ReactFiberHooks.js:3627@bd1b10d8245d` and `Source packages/shared/ReactFeatureFlags.js:77@bd1b10d8245d`.
- OBSERVED B5, `Source packages/react/src/ReactServer.experimental.js:92@bd1b10d8245d`, `Source packages/react/src/ReactSharedInternalsServer.js:49@bd1b10d8245d` and `Source packages/react/src/ReactStartTransition.js:49@bd1b10d8245d`.
- OBSERVED B6, `Source packages/react-reconciler/src/ReactFiberHooks.js:1188@bd1b10d8245d`, `Source packages/react-server/src/ReactFlightHooks.js:127@bd1b10d8245d` and `Source packages/react-server-dom-webpack/src/ReactFlightWebpackReferences.js:29@bd1b10d8245d`.

## Invariants

Each cached object has a creation ordinal. A thrown error uses the
negative of its ordinal. The completion and error observations compare
identities on the server and the decoded value or digest on the client.
A separate host check compares the committed props after every refresh
and input change.

## Model

RequestCache uses one wrapper in two consecutive requests. For distinct
empty objects a and b, the nine calls use (a, NaN) twice, (b, NaN),
(a, −0), (a, 0), (a), (a, undefined) and (a, error) twice. Here error is
a string causing a fresh exception on a miss. The first request must see
1, 1, 2, 3, 3, 4, 5, −6, −6. The next uses ordinals 7 through 12.
A retry repeats the first and last calls. Each trace takes one of the
four outcomes in B6 for both requests. This distinguishes fresh from
reused identities, normal completion from cancellation and a rejected
read from a skipped one.

OverlappingRequests starts the second request after the first has
suspended. Both use the same wrapper and key. Each reads a successful
tuple and a throwing tuple twice before suspension and on each retry.
The driver assigns encounter ordinals independently for returned objects,
exceptions and signals. It checks the four underlying cache misses,
reason identities and error routing. The trace records both requests
when both are pending, after one finishes and after both finish.
Each request independently fulfills, rejects or aborts.

ClientCache mounts without reads, enables them, refreshes, disables
them, refreshes again and enables them. Both seed orders run. Resource
IDs 1 and 2 identify factory results and 17 identifies the supplied
object. ID 0 records the absent factory API. The client uses the ordinary
reconciler with a mock scheduler on a non-strict mutation root.

## Rulings

R-215 limits these profiles. R-216 distinguishes the release entries.
R-217 and R-218 record the two server exceptions.

## Verification and completion

Run `pnpm check --only RequestCache --only ClientCache --only OverlappingRequests`. After
`pnpm build react` and `pnpm build flight`, choose the matching replay.

- B1, B2, B3, B6 — `pnpm exec vitest run tree/l0/request-cache/request-cache.test.mjs`
- B4 — `pnpm exec vitest run tree/l0/request-cache/request-cache.test.mjs -t 'cache and use on client'`
- B5 — `pnpm exec vitest run tree/l0/request-cache/request-cache.test.mjs -t 'cache and use on server'`

The pinned server processes require the current Flight build stamp.

<!-- Ruling records -->

## R-215

Q69 checked bound under Q4. RequestCache reached 392 distinct states
and ClientCache 56. OverlappingRequests checks 54 states across 18
pairs of outcomes and finish orders. Eighteen mutants failed their
named properties.
They change primitive equality, error reuse, request isolation, signal
reason or identity, factory identity, transition initialization, retry,
context acceptance, client bypass, seed retention, invalidation, refresh
dispatch or conditional reading. The overlap mutants swap the cached
exception on retry, retry a cancelled request, cancel both signals or
route a fulfillment to the wrong client.

Each source and mode accepted four server and two client traces and
rejected five server and four client controls. Each also accepted 18
overlap traces and rejected five alterations. More than two requests,
simultaneous finishes, additional cache boundaries, interrupted
refreshes and other usable shapes are outside this bound.

## R-216

INTENDED under Q4, driver ruling on B3–B5. The experimental client and
server export the factory lookup and the experimental server exports
the transition entry. React 19.3.1 omits those names in the corresponding
entries in both modes. Both clients expose refresh. Calling it with a
factory and seed in the release gives the unsupported seed warning in
development. B4 checks the absence of an additional reader render here.
The release cannot show the identity of a resource through that omitted
lookup.

## R-217

REACT-BUG under Q4, driver ruling on B5 and ServerTransition.
With the pin's server condition, call `React.startTransition(() => {})`.
A counter in the callback remains zero. Development and production
throw a TypeError reading `types` on undefined before the scope runs.
The same exception occurs in a Flight component. The server internals
initialize H and A and omit T. The transition entry checks T against
null and reads the missing transition's types. The exposed function
therefore fails even on an empty scope. ServerTransition retains the
observed failure. The release cannot replay the call under R-216.

## R-218

UNDOCUMENTED under Q4, driver ruling on B6 and FlightUse. In the
webpack Node Flight component, `use(null)` throws a TypeError reading
`$$typeof` while `use(17)` gives the unsupported-type error. The client
reference check accesses the brand after the initial null guard. Both
modes of the pin and React 19.3.1 agree. Null is outside the accepted
input types. This diagnostic distinction is specific to this binding.
