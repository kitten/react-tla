# Experimental resources and React type predicates

**Type:** Explainer
**Status:** Active
**Systems:** React Cache and React Is

## Intent and status

Describe which cache accesses can start work and which values React Is
classifies as elements or element types.
The fixtures compare `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
and React 19.3.1 in development and production.

## Behaviour

<a id="b1"></a>
### B1: Gate access and share the pending result

At the pin, calling either `read` or `preload` before render throws
without fetching. Inside render, preloading resource A returns undefined.
Reading A with another input hashing to the same key throws the exact
pending Promise. Resource B with that same key fetches independently.
Its read throws B's Promise and its preload returns undefined. After A
fulfills and B rejects, reads return A's value and throw B's original
error without another fetch.

TLA tree/l0/package-helpers/ResourceLRU.tla#ResourceRead

<a id="b2"></a>
### B2: Evict across resources after the last hit

Lower `unstable_setGlobalCacheLimit` to one while both settled entries
exist. Either one can still be read synchronously. Once scheduler idle
cleanup runs, the entry just accessed retains its result. The other
one fetches again and throws its Promise, even when that Promise has
already settled.

TLA tree/l0/package-helpers/ResourceLRU.tla#GlobalEviction

<a id="b3"></a>
### B3: Inspect elements without evaluating their types

For a host or function element, `typeOf` returns Element and
`isElement` is true. The same holds for the client and module reference
fixtures. For memo, lazy, forwardRef, context provider and consumer
elements, `typeOf` identifies the outer wrapper and exactly its category
predicate succeeds. Fragment, StrictMode, Profiler, Suspense and
SuspenseList elements likewise retain their own categories. A view
transition element returns the view transition symbol. All these
elements pass `isElement`. Bare types have no category. A portal has
its own category and fails `isElement`. The lazy initializer stays
uncalled.

TLA tree/l0/package-helpers/TypePredicates.tla#ElementCategory

<a id="b4"></a>
### B4: Test the candidate type separately

`isValidElementType` accepts the B3 types, including a client reference
brand and an object with defined `getModuleId` equal to zero. It rejects
the element and portal instances, null, a number, a plain object, and
the activity, scope, legacy hidden and tracing marker symbols. This
predicate describes React Is. Renderer support is a separate question.

TLA tree/l0/package-helpers/TypePredicates.tla#AdmissibleType

## Sources

- OBSERVED B1, `Source packages/react-cache/src/ReactCacheOld.js:50@bd1b10d8245d`, `Source packages/react-cache/src/ReactCacheOld.js:93@bd1b10d8245d`, `Source packages/react-cache/src/ReactCacheOld.js:145@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-cache/src/ReactCacheOld.js:189@bd1b10d8245d`, `Source packages/react-cache/src/LRU.js:42@bd1b10d8245d`, `Source packages/react-cache/src/LRU.js:116@bd1b10d8245d`, `Source packages/react-cache/src/LRU.js:146@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react-is/src/ReactIs.js:40@bd1b10d8245d`, `Source packages/react-is/src/ReactIs.js:139@bd1b10d8245d`, `Source packages/react-is/src/ReactIs.js:155@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-is/src/ReactIs.js:92@bd1b10d8245d`, `Source packages/shared/ReactSymbols.js:15@bd1b10d8245d`.

## Invariants

ResourceRead tracks fetch order and the distinction between return,
pending throw and error throw. GlobalEviction checks both possible
victims. ElementCategory checks the type symbol, element test and
exclusive category. AdmissibleType checks the raw candidate.

## Model

ResourceLRU uses two resources, one hash key, two Promises, both
last-access choices and a lower limit of one.
Each trace retains its build and chosen last access. The release
trace ends at incompatibility. The pin must reach the read after eviction. A component catches
each read during synchronous server rendering. A following idle callback
witnesses service after cleanup. TypePredicates inspects 24 raw values
and constructs elements for the 15 accepted ones.
The runtime grader checks both resource choices against their complete
checkpoint sequences. An independent list checks all 24 candidate
identities once each, including the wrapping checkpoint for each of the
15 admissible types. Inspection
preserves the input and every accepted candidate must reach wrapping
with the same input, even for two types with the same category. The portal uses a
minimal element destination. The candidate set does not classify every
possible object or feature fork.

## Rulings

R-301 and R-303 bound the checks. R-302 records package compatibility.

## Verification and completion

Run `react-tla check --only ResourceLRU --only TypePredicates`. Choose the matching source checkout replay.

- B1, B2 — `pnpm exec vitest run tree/l0/package-helpers/helpers.test.mjs -t 'resource'`
- B3, B4 — `pnpm exec vitest run tree/l0/package-helpers/helpers.test.mjs -t 'types all'`

The pin tests require the current helpers build.

<!-- Ruling records -->

## R-301

Checked bound. ResourceLRU reached 16 distinct states.
Suspending preload and evicting the most recent entry each violate
their property. Per mode, two pin traces pass and four changed fetch
or read controls fail. Both release invocations test R-302 and reject
two altered results.

## R-302

INTENDED, evidence for B1 and B2. The published
`react-cache@2.0.0-alpha.1` declares peer React `^16.3.0-alpha.1`.
With React 19.3.1, requiring the package throws TypeError while reading
ReactCurrentOwner from absent legacy internals in both modes. This
combination is outside the peer range. Neither mode reaches resource
creation. Only the private build from the pin exercises B1 and B2.

## R-303

Checked bound. TypePredicates reached 63 distinct states.
The wrapper erasure and element admission mutants fail. Each source and
mode accepts 24 traces and rejects 25 category or admission controls.
The release uses `react-is@19.3.1`.
