# Flight string preservation across the pin refresh

**Type:** Explainer
**Status:** Active
**Systems:** Ordinary Flight Node string values

## Intent and status

The refreshed producer preserves a lone UTF-16 surrogate in a
nested string above the ordinary text threshold.

## Behaviour

### B1: Keep a lone surrogate in the escaped model payload

In the checked nested string profiles, JSON preserves the lone code unit.
The UTF-8 text route replaces a lone code unit with U+FFFD.

TLA tree/l4/flight-wire/FlightSurrogate.tla#PreserveCodeUnitClass

### B2: Keep the ordinary text route for well-formed long controls

The checked long ASCII and paired-surrogate strings use the text route.

TLA tree/l4/flight-wire/FlightSurrogate.tla#PreserveTextRoute

### B3: Allow the string observation at zero exploration budget

The caller can submit the long lone-surrogate case and observe its
escaped route and preserved code-unit class.

TLA tree/l4/flight-wire/FlightSurrogateCaller.tla#CallerRecovery

## Sources

- COMMENTED B1 and B2, `Source packages/react-server/src/ReactFlightServer.js:5306@bd1b10d8245d`.
- DERIVED B3 from the pure observation action.

## Model

The model projects code-unit length and trailing code-unit class.
Main lets two observations choose independently among lengths 1
(short lone unit), 1,025 (long lone unit), 1,026 (paired surrogate)
and 1,024 (ASCII). The alternate allows one observation of either
long surrogate case. The caller starts at zero budget with an empty
exploration case set and can still observe the long lone unit.
`CallerRecovery` checks enabledness initially and validates the route
and decoded class after the action. Each observation in the explorer must
spend one turn, and every configured case must remain available until
the bound. The check derives expected lengths and classes from the
authored case names, including in the zero-budget caller. It checks
the lossy text alternative directly for each lone-unit profile. The
caller must select the long case, preserve zero budget and stop. The model abstracts UTF-8 and JSON
encoding as route and class functions. The public replay compares full
strings through the encoder and decoder. Arbitrary malformed sequences
and debug payloads remain outside the checked bound.

## Rulings

[R-157](0327-flight-lone-surrogate.explainer.md#r-157) records the release discrepancy
and the checked profiles.

## Verification and completion

Run the main, alternate and caller profiles and their fault
controls:

```sh
react-tla check --only FlightSurrogate --only l4/flight-wire/FlightSurrogate.alt.cfg --only FlightSurrogateCaller
```

The profiles exhaust 9, 3 and 2 distinct states, respectively. The
fault controls reach the long lone text route, loss of the well-formed
text route, and disabled caller action at zero budget.

With lock-matched dependencies and the stamped `bd1b10d8245d` build at
`pinned_artifacts` (the local `.react` directory), run the public
pin/release comparison in both build modes:

```sh
for mode in development production; do
  pnpm flight pin-refresh --mode "$mode" -- main "$pinned_artifacts"
  pnpm flight pin-refresh --mode "$mode" -- release
done
```

Both modes on React 19.3.1 use the lossy text route for the long lone
surrogate, changing the final unit from U+D800 to U+FFFD. Both modes
at the refreshed pin preserve U+D800 through the JSON route. The
short lone unit, paired surrogate and ASCII inputs are route controls.

<!-- Ruling records -->

## R-157

correspondence. REACT-BUG in React 19.3.1, corrected on refreshed
main. Encoding a nested string of 1,024 ASCII units followed by
`U+D800` through a raw text row changes the last unit to `U+FFFD`.
Public Node Flight reproduces this in development and production.
At `bd1b10d8245d`, the `isWellFormedString` guard routes the same
authored string through the escaped JSON payload, preserving
`U+D800`. The short lone-surrogate and long ASCII and paired-surrogate
controls agree with their expected routes on both builds. The release
difference is asserted explicitly in `src/flight/pin-refresh.mjs`.

LLP 0327 checks one nested string over the four authored profiles
through two observations, the two long-text alternate cases through
one observation, and a zero-budget caller. Everystate exhaustion
reaches 9, 3, and 2 distinct states respectively. The faults check the lossy route,
the valid text route, case selection, remaining budget and caller service.
Arbitrary string lengths, arbitrary malformed inputs, and debug-side
emission are outside this checked bound.
