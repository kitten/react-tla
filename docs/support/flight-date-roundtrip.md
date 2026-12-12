# R-092

Plan 9, standing Q53. CONTRACT QUALIFICATION for the authored
round trip in the ordinary production webpack Node domain of
[LLP 0133](../../llp/0133-flight-date-symbol.explainer.md).
When one ordinary same-realm valid native Date with no added
properties occupies distinct materialized slots, the decode can
give each slot its own Date. Omit only the requirement that those
separate decoded slots alias. The covered slots are plain-record
own fields, dense-array indices and bare successful native Promise
results, including comparisons between these placements. Repeated
routes through one retained ordinary container still read the same
Date from the same slot. Date kind and epoch must survive, and
distinct authored Dates must remain distinct even at equal epochs.
A bare root Date is a single-slot kind and epoch control, not a
separate alias exception.

This is not a projection of completed decoded observations. Compare
every decoded Date identity in completed pairs as before. Q61's
completed-model and history-free rendered-tree obligations, Q62's
all-orders requirement and Q63's observation are unchanged. Q64
remains a counted FAIL with only its existing allowance, and Q62
remains pending. No invalid Date, other placement, development mode,
or other transport is added.

## Evidence

The [replay](flight-date-roundtrip/replay.mjs) uses only
`renderToPipeableStream` and `createFromNodeStream` from the public
webpack Node entry points. It holds authored epochs and fulfillments
fixed, waits for successful producer completion, and gives the
client the intact captured chunks in producer order through a
default Node readable. It awaits delivery, the decoded root and all
four designated Promise results. There is no alternate delivery or
settlement schedule in this check.

The [pin](flight-date-roundtrip/pin.json) and
[React 19.3.1](flight-date-roundtrip/release.json) agree in production.
The results enumerate the authored and revived equality partitions
independently of the epochs. Reusing one Date in two fields, two
indices and two bare Promise results does not preserve its alias
across those slots. Neither the distinct equal-epoch control nor
the distinct changed-epoch control merges with any other slot. Both
routes through the shared record retain one record and one Date
identity. All observed Dates retain kind and epoch, including the
bare root. These are authored round-trip controls, not an all-orders
test. The pinned slot-allocation argument is in LLP 0133 B1 and B4.

Replay from the repository root with the existing pinned Flight
build and release workspace dependencies installed. Run once per
target (`pin` and `release`) with a separate output directory.

```sh
NODE_ENV=production node --conditions=react-server \
  docs/support/flight-date-roundtrip/replay.mjs "$PWD" pin .react/date-replay-pin
```

The reports hash the resolved entry points and loaded production
bundles, and record the exact complete producer bytes by digest.
The pin uses the existing instrumented build stamped for
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, without enabling probe
callbacks. The source explanation archive is based on repository commit
`dc9e40ae8a09bcaec554e0c02478642ebf76e786` and its manifest has
SHA-256 `7ce2e6f6986c783ff469feb5aa827950ef88a1f0ad10aa8eed85a6b45bf427a6`.
