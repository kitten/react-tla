# Element inputs, server JSX and optimistic slots

**Type:** Explainer
**Status:** Active
**Systems:** React element constructors, JSX runtimes and child reconciliation

## Intent and status

Extend [LLP 0326](0326-element-record.explainer.md) to defaulted fields,
property descriptors, both server JSX entry points and the state that
survives substitution of an experimental key.

## Behaviour

<a id="b1"></a>
### B1: Default an undefined field after choosing children

For a function with defaults on label and children, `createElement`
fills both absent and undefined fields. Null survives. One null child
overrides configured children. Two positional children replace the
configured value with the pair in order. This is the element record,
before any function executes.

TLA tree/l0/element-inputs/ElementInputs.tla#DefaultChoice

<a id="b2"></a>
### B2: Distinguish key selection from copying the other fields

On the client and under `react-server`, the JSX runtimes leave undefined
fields undefined. An empty key stays the empty string. Null as a key
becomes the string `null`. An ordinary symbol throws. An inherited key
wins over a separate argument. An undefined key leaves the separate
argument in force, yet its presence still forces a copy.

For an ordinary non-reserved string field use this descriptor rule.

* `createElement` copies own enumerable fields to fresh data properties.
* With a key anywhere in the config chain, JSX copies enumerable fields
  including inherited ones. Both copies skip symbol and hidden fields.
  A copied getter runs once, and a thrown value escapes construction.
* Without a key in config, JSX reuses the object. A getter survives,
  including a deferred throw on read. The prototype, hidden fields and
  symbol survive too. Development freezes the resulting props, including
  a reused config. Freezing leaves accessor setters intact.

The single-field rule composes over the enumeration order when reads
and writes leave the remaining descriptors and enumeration unchanged.
At each name the copy either skips it or performs one read followed by
a data assignment to a fresh ordinary slot. The same argument applies
to the remaining names until completion or the first abrupt read.
This excludes proxies, inherited setters on the destination, special
names such as `__proto__` and getters that change later fields.

TLA tree/l0/element-inputs/ElementInputs.tla#DescriptorCopy
TLA tree/l0/element-inputs/ElementInputs.tla#SpecialKeys
TLA tree/l0/element-inputs/PropDescriptor.tla#CopyShape
TLA tree/l0/element-inputs/PropDescriptor.tla#ReadOnce

<a id="b3"></a>
### B3: Use an explicit optimistic key and check which slot survives

At the pin, pass `optimisticKey` directly to JSX with no key in props,
or as the config key to `createElement`. Both preserve the symbol.
Avoid combining it with a spread key, as detailed in [R-236](#r-236).

In three successive publications, let t denote the sentinel. Each
child of the same type stores a fresh increasing number at mount.
The following rows give the IDs visible after each commit.

| Keys by commit | Pin | 19.3.1 with an ordinary temporary key |
|---|---|---|
| t → a → b | 1 → 1 → 2 | 1 → 2 → 3 |
| t,tail → a,tail → b,tail | 12 → 12 → 12 | 12 → 32 → 42 |
| t,a → a,b → a,b | 12 → 23 → 23 | 12 → 23 → 23 |
| old,tail → t,tail → a,tail | 12 → 32 → 32 | 12 → 32 → 42 |

Each digit is a separate child. An exact sibling key takes precedence
over claiming a temporary slot at the same index.

TLA tree/l0/element-inputs/ElementInputs.tla#OptimisticInput
TLA tree/l0/element-inputs/OptimisticSlots.tla#SingleReplacement
TLA tree/l0/element-inputs/OptimisticSlots.tla#ArrayReplacement
TLA tree/l0/element-inputs/OptimisticSlots.tla#ExactMatch

## Sources

- OBSERVED B1, `Source packages/react/src/jsx/ReactJSXElement.js:610@bd1b10d8245d` and `Source packages/react/src/jsx/ReactJSXElement.js:704@bd1b10d8245d`.
- OBSERVED B2–B3, `Source packages/react/src/jsx/ReactJSXServer.js:17@bd1b10d8245d`, `Source packages/react/src/jsx/ReactJSXElement.js:312@bd1b10d8245d` and `Source packages/react/src/jsx/ReactJSXElement.js:559@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react/src/ReactClient.js:132@bd1b10d8245d`, `Source packages/react/src/ReactServer.experimental.js:102@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactChildFiber.js:601@bd1b10d8245d`, `Source packages/react-reconciler/src/ReactChildFiber.js:999@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactChildFiber.js:1737@bd1b10d8245d`.

## Invariants

B1 checks the chosen label and children. B2 checks identity, materialized
descriptor flags, getter count and key coercion. B3 checks symbol
availability, key priority and the complete sequence of published IDs.

## Model

ElementInputs walks twelve input shapes per constructor. PropDescriptor
enumerates the Cartesian product of own or inherited, enumerability,
configurability, data or accessor, writable or setter present, and key
presence. OptimisticSlots checks the four three-commit words on a
mutation host. The release control uses the string `temporary`.

## Rulings

[R-234](#r-234) records the bounds. [R-235](#r-235) covers export
availability and diagnostics. [R-236](#r-236) and [R-237](#r-237)
distinguish the two surprising outcomes at the pin.

## Verification and completion

In the source checkout run `pnpm exec vitest run tree/l0/element-inputs/inputs.test.mjs` and
`react-tla check --only ElementInputs --only PropDescriptor --only OptimisticSlots`.
The driver checks resolved file conditions in development and production
at `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1.

## R-234

Checked bound. The three models reach 364, 260 and 32
distinct states respectively and catch nine mutants. The four
development and three production constructors across two targets and
two conditions give 28 traces per constructor model. The client gives
16 reconciliation traces. Each trace has a rejected variant. These
checks give no cutoff for later updates or effectful descriptors.

## R-235

INTENDED. Both development runtimes diagnose key spread.
Production omits the warning and exposes no callable jsxDEV. Ordinary
symbol keys fail coercion in both modes. Both React 19.3.1 conditions
omit the experimental sentinel. Their ordinary-key controls show the
baseline remount behavior only.

## R-236

REACT-BUG. The pinned production JSX spread branch checks
the separate key for the sentinel before coercing the config key.
A spread sentinel with an ordinary separate argument throws TypeError.
An ordinary spread key with a separate sentinel incorrectly keeps the
sentinel. Development checks the config key and honors its precedence.
Both client and server reproduce both differences.

## R-237

REACT-BUG on the experimental pin. The single-child update saves the real key.
In an array the map lookup tries an exact key first and then the
optimistic index. The matched element update reuses the fiber without
writing the replacement key. A second change of name still retains the
first child's state in the checked pair. Do not assume a one-use
temporary identity for this array case.

The canonical-key control assigns each mounted row a fresh state ID.
In development and production, `[temporary,z] → [a,z] → [z,a]` renders
`t1z2 → a1z2 → z2a3`. Starting with real key a instead gives `z2a1` on
reorder. The transferred row loses its state even though its canonical
key still exists. ReactAsyncActions-test.js:1858–1868 checks the initial
transfer. ReactChildFiber.js:1735–1740 explicitly saves the real key for
one child. The array fallback at 997–1002 fails to establish the same
identity. React 19.3.1 lacks the sentinel. Reproduce with
`NODE_ENV=production pnpm exec node conformance/observations/store-seal/dom-witnesses.mjs main`
and repeat in development.
