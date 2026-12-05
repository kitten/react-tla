# Draft only — Flight model drops an explicit undefined field

A plain record with one enumerable own field set to undefined successfully
passes through webpack Node Flight, but the field is absent from the
decoded record. Ordinary JavaScript can distinguish the two with
`Object.hasOwn(value, 'fruit')`.

Compare two successful `renderToPipeableStream` model renders with an
empty manifest, one with `{}` and the other with `{fruit: undefined}`. Read
the emitted bytes using `createFromNodeStream` with an empty consumer
manifest. There is no server error callback. The root model lines are
`0:{}` and `0:{"fruit":"$undefined"}`. The latter's explicit undefined
marker reaches `parseModelString`, but the record branch of `reviveModel`
deletes its field when the walked result is undefined
(`ReactFlightClient.js:3243,6541–6554` at the pin). Arrays do not use that
record-deletion branch.

Expected subject to maintainer confirmation: preserve the own field when
the server explicitly encoded the undefined value. The repository's value
comparison tests presence separately from a property read. No public
React guarantee of exact field presence is asserted here.

Observed with whole-word and byte-at-a-time delivery on React
`f732f2ad70f3334c7631b4cf7da413b0471521ea` and React 19.3.1, development
and production. See [the archived replay](flight-wire-round-3.md#q54-replay).
