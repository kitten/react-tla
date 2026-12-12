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

The fixed nested inputs project code-unit length and the trailing
code-unit class. The model compares the route and decoded class.
It covers neither arbitrary malformed sequences nor debug payloads.

## Rulings

R-157 records the release discrepancy and the checked profiles.

## Verification and completion

Check both profiles, the zero-budget caller, and the three fault
controls. Compare the code units through public Flight at the pin and
on the published release.
