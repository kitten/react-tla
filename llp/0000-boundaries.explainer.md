# react-tla boundaries

**Type:** Explainer
**Status:** Active
**Systems:** react-tla
**Role:** Root

## Intent and status

Find React bugs through counterexamples that replay on real builds. Make
React's public contracts independently importable as assumptions in models
of libraries built on React.

## Behaviour

### B1: build coverage from the leaves

Prose-only. Check isolated state machines at L0, subsystem compositions at L1,
the reconciler at L2, and renderer host contracts at L3. At L4 cover Fizz with
hydration, then Flight/RSC over one binding, then React Native Fabric with
imperative paths and native event priorities. At L5 map every public export
to the nodes that define it. Class components follow the completed L2
reconciler as a parity branch.

### B2: adopt behaviour and then check invariants

Prose-only. Start with React's docs, tests, source comments, and observed
behaviour. Check real build traces for conformance, then check the model
against implementation-independent invariants. Apply the ruling process in
@ref LLP 0003#rulings to backwards failures.

### B3: keep public contracts independent

Prose-only. Write public contract modules in observable API vocabulary.
Keep them importable without the harness, renderer builds, or concrete
algorithm models. A library composes its state machine with these
contracts and checks its own properties, such as which state can become
visible after a restart. State the library's input and scheduling premises
so the result can be reused by callers within the same scope.

### B4: read input claims at the checked bounds

Prose-only. Each model describes React behaviour for the inputs its LLP
lists, at the bounds checked under @ref LLP 0003#cutoff.
The models make no security claim. [LLP 0295](0295-flight-server-actions.explainer.md#rulings)
uses the `AuthorizedEffect` invariant to check the consistency of its
abstract state machine. The issuance guard already requires the handler
to be allowed for the caller. This invariant is not a security property.
No LLP states a security property as a checked claim, so do not infer one.
Where an LLP includes malformed input, it lists the shapes checked.
The functional result applies only to those shapes.

- **Composition evidence.** [Publication replay](0468-composition-discharge.guide.md#one-publication-on-a-root)
  requires a complete ordered record. The observation window closes independently
  of whether the recorded operation passes the contract.

- **Bounded inputs.** [The scheduler model](0012-scheduler.explainer.md#b8-check-generated-mock-turns-against-the-queue) checks words
  that cancel before any schedule and requires that none completes.
  Flight checks nested strings ending in a lone surrogate at
  [1 and 1,025 UTF-16 code units](0327-flight-lone-surrogate.explainer.md#model).
  See also [inline escaping](0099-flight-wire-value-eof.explainer.md#scalar-leaves), the [fixed token replays](0189-flight-inline-tokens.explainer.md#b1-preserve-the-inline-leaf-at-its-own-destination)
  and [symbol keys](0133-flight-date-symbol.explainer.md#shared-shell-measurements). The [adversarial case](0133-flight-date-symbol.explainer.md#date-and-symbol-traces)
  concerns delivery order.
- **Flight exclusions.** The following scopes exclude or leave open
  malformed input or security checks.
  - Rows, values and paths — [client](0092-flight-client.explainer.md#model), [text outlines](0093-flight-wire.explainer.md#first-backpatch-case-and-remaining-obligations),
    [constructors](0098-flight-wire-constructors.explainer.md#model), [mixed collections](0117-flight-mixed-collections.explainer.md#closed-outline-measurements),
    [shared Promises](0164-flight-same-holder-shared-promise.explainer.md#b9-limits), [reference release](0170-flight-reference-release-lemma.explainer.md#b5-exact-residual),
    [framing](0175-flight-length-row-framing.explainer.md#b5-what-stays-open-for-the-producer-rows), [publication](0177-flight-definition-publication.explainer.md#b6-what-stays-open) and [plain text](0199-flight-plain-text-bound.explainer.md#rulings).
  - Iterators and roots — [producer](0126-flight-iterator-producer.explainer.md#b10-valid-dates-in-item-trees-and-record-returns-sut), [repeatable](0130-flight-repeatable-iterator.explainer.md#b16-valid-dates-in-the-outcomes-of-one-x-mx1t-and-mx1t0),
    [synchronous](0131-flight-sync-self-iterator.explainer.md#boundary-contract), [scalar returns](0145-flight-iterator-scalar-return.explainer.md#text-yield-slices),
    [record yields](0152-flight-iterator-record-yields-scalar-return.explainer.md#record-yield-slices), [surplus calls](0155-flight-iterator-surplus-next.explainer.md#b9-observation-equality-and-limits),
    [multiple fields](0156-flight-multiple-iterator-fields.explainer.md#normalized-producer-and-fixed-word), [mixed readers](0157-flight-repeatable-x-readers-mixed-root.explainer.md#b17-development-mixed-roots-with-blob-fields-dates-and-registry-symbols-mxsb-mxsb-p-mxsbq-mxsbq-p-mxsd-and-mxsd-p),
    [Blob leaves](0158-flight-blob-leaves-mixed-root.explainer.md#b33-footprint-table-of-date-symbol-and-blob-leaves-across-the-proposed-positions), [root fields](0159-flight-blob-root-fields.explainer.md#b34-the-compatible-union-of-mra-mrax-mrm-and-mrmx),
    [callbacks](0161-flight-chunk-callback-delivery.explainer.md#b12-limits) and [hint calls](0162-flight-final-tree-lift.explainer.md#b20-joint-roots-with-hints-before-the-first-suspension).
  - Host and transport — [flush cuts](0135-flight-flush-cut.explainer.md#boundary-contract), [rejecting iterators](0136-flight-rejecting-x-flush.explainer.md#intent-and-status)
    and [late pipes](0138-flight-late-pipe-owed-item.explainer.md#intent-and-status). The [host premises](0112-flight-ordinary-end-to-end.explainer.md#b7-adapt-the-pinned-r-088-production-fragment-with-ledgers-enabled)
    also exclude adversarial work.
- **Conformance checks.** Malformed exchanges, IDs, frames, scripts and
  keys concern the [adapter](0002-using-llp-in-react-tla.guide.md#follow-an-adapter-session), [gate](0004-conformance-and-verification.explainer.md#b3-the-gate-enforces-the-strict-report),
  [test renderer](0072-test-renderer-host.explainer.md#verification-and-completion), [DOM mutations](0073-dom-mutation-host.explainer.md#verification-and-completion),
  [resources](0074-dom-resources.explainer.md#verification-and-completion), [singletons](0075-dom-singletons.explainer.md#verification-and-completion),
  [Fizz fixture decoder](0077-fizz-streaming.explainer.md#b7-conformance-requires-a-whole-stream-word) and [mapped-key decoder](0325-children-map-replacement.explainer.md#verification-and-completion).
- **Resource input.** The [attempt checks](0448-resource-attempt.explainer.md#b3)
  exercise inconsistent fallback fields and cohorts.
- **Interrupt input.** The [reservation check](0445-transition-schedule.explainer.md#b2)
  rejects a deferred commit over an outstanding sync request. Repeated
  caller aborts still exclude unconditional progress.
- **Compiler input.** The [native binding control](0440-plugin-entry.explainer.md#b2)
  checks rejection of an incomplete JSON object before program compilation.
- **Other limits.** The [inline Date controls](0166-flight-inline-date-composition.explainer.md#inline-date-controls)
  exclude malformed input and security cases. See also the limits on
  [diagnostic mutations](0167-flight-dev-production-noninterference.explainer.md#model), [ordinary iterable examples](0240-flight-sync-iterable-row-bound.explainer.md#rulings)
  and the [cutoff conditions](0003-sources-and-rulings.explainer.md#cutoff).

Three REACT-BUG rulings concern valid webpack Node producer bytes for
the specified authored values. OBSERVED at the pins recorded in each
ruling, [R-092](0093-flight-wire.explainer.md#r-092) varied legal
logical-row delivery order for the same producer output in development
and production. A Map entry's alias could remain null after drain.
In production, [R-093](0096-flight-wire-collections.explainer.md#r-093)
varied which Promise settled first. Bare-result-first row order split
a shared Map or Set in two. Field-first preserved the alias.
[R-096](0245-flight-native-constructor-row.explainer.md#r-096) varied
demand on the same production word. Demand before the first byte left
repeated Blob and FormData slots null after clean EOF. Demand after EOF
preserved both aliases. These observations end at the client's decoded
model. Third-party control of the bytes and application consequences of
the decoded results fall outside the scope of these three rulings.
This scope statement makes no security assessment.

Under [R-107](0090-flight.explainer.md#r-107), the reply replays pass complete client encoder
outputs to the server's `decodeReply` for [four string bodies](0294-flight-ordinary-reply.explainer.md#b1-encode-authored-arguments-and-replay-the-complete-body), [one multipart record](0296-flight-ordinary-multipart.explainer.md#b1-round-trip-the-encoders-formdata)
and [five value profiles](0298-flight-reply-values.explainer.md#b1-observe-each-authored-data-profile-through-the-public-reply-apis). [Three invocation slots](0295-flight-server-actions.explainer.md#boundary-contract)
and [two forms](0297-form-progressive-enhancement.explainer.md#intent-and-status) assume trusted, pre-resolved
handlers and valid arguments, while [result delivery](0300-flight-action-result.explainer.md#boundary-contract)
starts with a captured result after handler selection.

## Sources

See [the renderer boundaries and cutoff criteria](0003-sources-and-rulings.explainer.md#decisions).

## Invariants

The catalogue in @ref LLP 0003#invariant-catalogue applies at the
applicable tree levels.

## Model

See @ref LLP 0005#model for the module boundary.

## Rulings

The project-wide process is in @ref LLP 0003#rulings.

## Verification and completion

The first implementation milestone is @ref LLP 0001#verify. Later slices
pair each behaviour rule with checked properties under @ref LLP 0002#pairing.

<!-- Ruling records -->

## R-120

class parity, coverage ruling. Class state and lifecycle parity,
PureComponent's shallow comparison and the base class's updater behavior
remain assigned to package under class parity. ReactBaseClasses.js defines these
surfaces. LLP 0023 B1–B5 check the error-boundary seam. That seam does
not establish general class parity.

## R-121

class parity, coverage ruling under coverage audit. The ViewTransition
component and transition type admission, gesture transitions and the
Compiler memo-cache ABI remain assigned to correspondence. At the pin the
ViewTransition token reaches the reconciler via ReactClient.js,
gesture admission starts in ReactStartTransition.js, and
ReactCompilerRuntime.js forwards memo-cache calls to the dispatcher.
The equivalent FB aliases retain the same disposition. The ordinary
transition contract does not establish gesture or view semantics.

## R-122

class parity, coverage ruling under coverage audit. Record unmodeled runtime
families for the correspondence expansion. The relevant source groups are
ReactChildren.js and jsx/ReactJSXElement.js for record construction and
traversal, ReactMemo.js and ReactHooks.js for memo and event hooks,
ReactCacheClient.js and ReactCacheServer.js for cache dispatch,
ReactLedgers.js and ReactTaint.js for server experiments, and
ReactClient.js with the reconciler/Flight dispatcher for special
component tokens, IDs and optimistic keys. The inventory names each
affected export and its source availability. Generic reconciliation
or Flight delivery is insufficient to claim these API contracts.
LLP 0025 explicitly excludes fragments. At the pin,
ReactChildFiber.js handles Fragment creation, reuse and top-level
unwrapping, and ReactFiberConfigDOM.js implements Fragment instances.
correspondence owns those paths.

## R-123

class parity, coverage ruling under coverage audit. Preserve the bounded
nodes listed for partly covered APIs and assign their missing behavior
to correspondence. The inventory states each missing facet. ReactHooks.js
exposes more dispatcher paths than these nodes exercise, including
server snapshots and request-scoped use. [R-185](0019-external-store.explainer.md#r-185)
now checks the server snapshot facet for Fizz Node and DOM hydration.
[R-215](0405-request-cache.explainer.md#r-215) checks conditional and
request-scoped use. [R-213](0404-client-wrappers.explainer.md#r-213)
covers allocation and forwarding, insertion setup and cleanup, and lazy
selection through settlement. [R-209](0403-ledger-aggregation.explainer.md#r-209)
checks overlapping captures for five ledger types. Each correspondence
is limited to the cited profiles.

## R-124

class parity, coverage ruling. Version and private internals
are recorded as build surface entries with no library behavioral
contract. Profiler, act, captureOwnerStack and useDebugValue behavior
remain in the correspondence API sweep under coverage audit. DevTools integration is
DevTools within the optional DevTools scope. The inventory distinguishes own-property presence
from development-only observable functionality. See ReactAct.js,
ReactOwnerStack.js, ReactHooks.js and ReactVersion.js.

## R-125

class parity, coverage ruling. The Flow exports of the literal
index are compile-time aliases and are erased from the checked
JavaScript entry points. Record them separately from runtime behavior.
Static type checking and Flow alias consistency remain for the
correspondence full surface audit under coverage audit.

## R-126

class parity, renderer events coverage ruling. The DOM event map references
LLPs 0306–0310 and R-115–R-119. The Fabric event map references LLPs
0304–0305 and R-113–R-114. These are the existing checked profiles.
Broader plugin families, root topologies, blockers, platform listeners
and native event policies outside those profiles remain for the
correspondence full surface audit. This map makes no new cutoff claim.

## R-148

correspondence. Uncovered static-tool and compatibility surfaces
under coverage audit. The compiler workspace package manifests separate the plugin,
diagnostics adapter, runtime compatibility package, healthcheck CLI,
editor integration, tool server, and fixture and development utilities.
The React hook lint package has a separate Rollup entry. The compiler
fixtures exercise the transform, including skipped memo cache work.
LLP 0322 and R-143 exercise cache calls issued against the React runtime.
They provide no oracle for transformed program equivalence, diagnostic
output, or the compatibility runtime's pre-native helper behavior.
The package coverage rows record the exact affected entries.
The additional bounds are [lint](0436-compiler-lint.explainer.md#b1),
[healthcheck](0437-compiler-health.explainer.md#b1),
[editor and tool servers](0438-compiler-tools.explainer.md#b1),
[fixtures](0439-compiler-snap.explainer.md#b1),
[transforms](0440-plugin-entry.explainer.md#b1) and
[compatibility](0441-compiler-helpers.explainer.md#b1).

## R-149

correspondence. Uncovered test and inspection helpers under coverage audit.
The pinned `JestReact.js` checks pending scheduler yields before matching
the renderer's visible result. `ReactSuspenseTestUtils.js` swaps a dispatcher
and retries on a thenable. The noop and test renderer implementation files
also expose standalone inspection and driver operations. LLPs 0071 and
0072 check host protocols and LLP 0320 checks its configured act scopes.
These do not exercise the helper error, lookup, projection, serialization
or mocked event behavior in the package coverage rows.
See [LLP 0426](0426-test-output.explainer.md#b1) for inspection and
matching and [LLP 0427](0427-test-utils.explainer.md#b1) for the
input, task and suspension helpers.

## R-150

correspondence. Uncovered alternate hosts and platform adapters
under coverage audit. The pinned ART host config issues vector drawing operations
covered by its own tests. The markup server links Flight decode to Fizz
and has explicit HTML-only rejection paths. The Facebook DOM server
provides its own stream pull and finish interface. The native and
postTask Scheduler entry points delegate to different host schedulers.
LLPs 0411, 0416–0418, 0420–0425 and 0430–0431 now supply
platform-specific observations for the
[package map](../tree/l5/api-coverage/react-package-coverage.md). React Native Paper remains excluded
within the Fabric scope and bundler resolution remains excluded with Node webpack/shared Flight scope.

## R-151

correspondence. Uncovered element inspection, refresh and resource
cache behavior under coverage audit. At the pin, `ReactIs.js` branches separately
on an outer element or portal brand, a reserved symbol type, and wrapper
type markers. The package tests cover these branches. LLP 0326 checks the
public React brand projection over its fixture records. `ReactFreshRuntime.js`
compares family and hook signatures before updating or remounting a type,
with integration cases in `ReactFreshIntegration-test.js`.
`ReactCacheOld.js` uses a package-wide LRU with resource read and preload,
with eviction tests in `ReactCacheOld-test.internal.js`. The separate
[resource and type checks](0428-resources-and-types.explainer.md#b1)
and [refresh profiles](0429-refresh-families.explainer.md#b1) cover
those entries at their own bounds.

## R-152

correspondence. Uncovered selector and compatibility shim behavior
under coverage audit. At the pin, `useSubscription.js` calls the shim with the provided
subscription pair. The fallback client uses its own effect checks and the
fallback server reads a snapshot directly. The selector package tracks the
last input and selection inside the memoized getter closure. It may retain
selection identity across a changed input and the first call after a
selector change. The native, shared and server tests exercise distinct
branches. LLPs 0019 and 0043 check the core hook and its render composition.
[LLP 0431](0431-store-adapters.explainer.md#b1) adds the fallback,
subscription and selector branches.

## R-154

correspondence. Residual core runtime coverage at the pin under
Coverage audit. The [API table](../tree/l5/api-coverage/react-api-coverage.md) distinguishes the checked
profiles by entry. `ReactCacheClient.js` and
`ReactCacheServer.js` select different dispatch behavior. The request
cache in `ReactCacheImpl.js` follows argument identities and stores
returned values or exceptions. `ReactLedgers.js` implements the distinct
aggregate domains. `ReactTaint.js` and the taint registry track references
or unique values outside the checked Flight grammar. The development
debug path uses `ReactOwnerStack.js` and the hook dispatcher. The ref and
lazy wrapper files own allocation, invocation and loader status beyond
the attachment and suspension contracts. The corresponding reconciler
Scope, SuspenseList, LegacyHidden, cache and transition-tracing paths use
forks and lifecycle state outside the configured tree. See LLPs
0403–0405, 0410–0411 and 0432–0433 for the additional profiles
and their release controls. Code using debug labels for
inspection stays within the optional DevTools scope.

## R-155

correspondence, model and inventory corrections. The initial
element model accepted the scalar projection of the static JSX call.
The replay now supplies the original element brand and observes the
array shape in TLA. Development and production on the pin and release
return the configured singleton array. The model rejects flipping its
shape and the flattening mutant violates `Construction`. Numeric key
coercion and the enumerable key check are also inside that property.
R-147 records the corrected profile. The package inventory now accounts
for all 93 Rollup declarations and their 87 distinct names, including four
browser Flight entries whose values start on the next line. The shim and nested npm wrappers
are in the pinned source snapshot. The package map cites the renderer
dispositions directly as R-138/R-139, with the checked transition and
Fragment profiles cited separately.
