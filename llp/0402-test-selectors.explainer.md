# Reconciler test selectors on a supporting host

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, mutation host

## Intent and status

A renderer with `supportsTestSelectors` can use the returned reconciler
methods to inspect a committed tree. These rules narrow the selector gap
in [R-139](0070-host-config-contracts.explainer.md#r-139) for a custom
host that supplies roles, text, hidden flags, rectangles, focus decisions
and an observer. The observations apply at the [R-205](#r-205) bounds.

## Behaviour

<a id="b1"></a>
### B1: Select by component identity

`createComponentSelector` retains the function in a `selector.component`
descriptor. Two functions named Card return different panels. Selecting
either function yields only its own panel.

TLA tree/l3/test-selectors/TestSelectors.tla#ComponentIdentity

<a id="b2"></a>
### B2: Require a path within the candidate

`createHasPseudoClassSelector` retains the input array in a
`selector.has_pseudo_class` descriptor. Filtering groups by a link
with text Private returns panel a only when its private branch is visible.
Searching for a button followed by the name of its ancestor returns no group.

TLA tree/l3/test-selectors/TestSelectors.tla#HasPath

<a id="b3"></a>
### B3: Use the host role predicate

`createRoleSelector` carries the supplied role in a `selector.role`
descriptor. Searching for links finds help first and then the deeper
secret link if visible. An absent role yields an empty array.

TLA tree/l3/test-selectors/TestSelectors.tla#RoleMatch

<a id="b4"></a>
### B4: Compare the entire test name without case

`createTestNameSelector` preserves the input spelling in a
`selector.test_id` descriptor. The name eDiT matches the
`data-testname` value EdIt. The prefix Ed misses.

TLA tree/l3/test-selectors/TestSelectors.tla#TestNameMatch

<a id="b5"></a>
### B5: Match a case-sensitive substring

`createTextSelector` carries the input in a `selector.text` descriptor.
The query ave finds the host label Save changes. AVE misses.

TLA tree/l3/test-selectors/TestSelectors.tla#TextMatch

<a id="b6"></a>
### B6: Return the first matching host roots in traversal order

`findAllNodes` returns the edit and cancel buttons in order and omits the
nested button under edit. The name edit and text ave can match the same
host. Starting from the named panel a or selecting its component then
a link yields just secret when visible. The reverse path yields nothing.
The adapter also checks that an unnamed host and an unknown container
throw distinct errors.

TLA tree/l3/test-selectors/TestSelectors.tla#InstanceRoots

<a id="b7"></a>
### B7: Combine aligned rectangles

`findBoundingRects` removes a contained second rectangle. A touching
rectangle with the same horizontal or vertical span extends the base on
the other axis. Horizontal overlap counts once. A gap or partial overlap
with neither span aligned leaves both rectangles in match order.

TLA tree/l3/test-selectors/TestSelectors.tla#RectGeometry

<a id="b8"></a>
### B8: Stop at the first accepted focus attempt

`focusWithin` tries the two groups before their children. When cancel
and help are focusable it returns true on cancel. When only secret is
focusable it reaches that link last if visible. Otherwise it skips the
hidden branch and returns false after exhausting the visible hosts.

TLA tree/l3/test-selectors/TestSelectors.tla#FocusOrder

<a id="b9"></a>
### B9: Distinguish diagnostics from search results

`getFindAllNodesFailureDescription` returns null for Card then edit.
For Card followed by a missing role and text Save it reports the matched
component and the two remaining selectors. It consumes only one selector
per node and overflows the stack when formatting a failed `:has` query.
See [R-206](#r-206) and [R-207](#r-207) before relying on this diagnostic.

TLA tree/l3/test-selectors/TestSelectors.tla#FailureDescription

<a id="b10"></a>
### B10: Observe setup targets and disconnect

`observeVisibleRects` passes the matching objects, callback and options
to the host. Development calls unobserve for removed targets before
observe for added targets, relative to the **original** set at each
commit. Production skips these updates. Disconnect calls the host
disconnect method and a later commit sends no further calls.

TLA tree/l3/test-selectors/TestSelectors.tla#ObserverLifecycle

## Sources

- OBSERVED B1–B5, `Source packages/react-reconciler/src/ReactTestSelectors.js:81@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactTestSelectors.js:90@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactTestSelectors.js:99@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactTestSelectors.js:113@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactTestSelectors.js:106@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactTestSelectors.js:146@bd1b10d8245d`.
- OBSERVED B2 and B6, `Source packages/react-reconciler/src/ReactTestSelectors.js:120@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactTestSelectors.js:232@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactTestSelectors.js:272@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactTestSelectors.js:309@bd1b10d8245d`.
- OBSERVED B7 and B8, `Source packages/react-reconciler/src/ReactTestSelectors.js:419@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactTestSelectors.js:509@bd1b10d8245d`.
- OBSERVED B9, `Source packages/react-reconciler/src/ReactTestSelectors.js:214@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactTestSelectors.js:348@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactTestSelectors.js:377@bd1b10d8245d`.
- OBSERVED B10, `Source packages/react-reconciler/src/ReactTestSelectors.js:562@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactTestSelectors.js:584@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4268@bd1b10d8245d`.

## Invariants

B1–B6 compare descriptors and ordered host identities. B7 checks all
four coordinates. B8 checks each attempted host and the boolean return.
B9 compares the two diagnostic lines, null or a stack overflow.
B10 checks the ordered host calls at setup, both commits, disconnect
and a further commit. The adapter checks callback and options identity.

## Model

TestSelectors chooses a mode and one of three experiments. The query
experiment uses two components and eight host nodes, toggling visibility
of the mask above secret. The geometry experiment pairs a 4 by 4 base
at the origin with one of six boxes. The observer experiment keeps two
host objects mounted and changes their roles. It starts with a alone
and admits every subset in host order for each of two updates.

## Rulings

The driver records R-205–R-208.
All observations were replayed against the uninstrumented pin
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1 with
reconciler 0.34.0 in development and production. The two sources agree
in each mode.

## Verification and completion

Run `react-tla check --only TestSelectors` and
`pnpm exec vitest run tree/l3/test-selectors/selectors.test.mjs`.
The model catches twelve mutants across the ten properties. Each
source and mode accepts two query traces, six geometry traces and
sixteen observer traces. Twelve altered traces per run are rejected,
including a changed diagnostic, a different width, extra focus and
incorrect observer calls.

## R-205

Checked bound. TestSelectors generated 76 states and exhausted 46
distinct states at depth six. Credit covers the given query paths and
host inputs, rectangle pairs and commit words. Arbitrary trees, text
normalization, browser focus and intersection delivery, and minimum
rectangle covers are outside this profile.

## R-206

UNDOCUMENTED. B6 and B9, `InstanceRoots` and `FailureDescription`.
For the single host with name EdIt and label Save changes, the path
edit then ave finds the host. The diagnostic reports
`[data-testname="edit"]` matched and `"ave"` missing in all four runs.
The search loop at line 232 can advance twice on a node. The diagnostic
branch at line 377 advances once. Use the actual search result for
this path.

## R-207

REACT-BUG. B9, `FailureDescription`. A single `:has` selector
containing just the missing role reaches the formatter at line 214.
ReactTestSelectors.js:219–220 calls the formatter on the same selector
instead of descending into the role list. All four runs throw RangeError
for maximum call stack size. The property distinguishes this outcome
from null and a returned explanation.

## R-208

UNDOCUMENTED. B10, `ObserverLifecycle`. With a watched at setup, switch
to b, then back to a. Development unobserves a and observes b at the
first commit and issues no calls at the second. The loop at line 584
retains the setup array. Production sends no calls at either commit
because the work loop gates this hook on development. Both sources
exhibit this distinction. A host tracking membership from these calls
alone can retain b after the second development commit.
