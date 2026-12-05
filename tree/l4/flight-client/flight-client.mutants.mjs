const contract = 'FlightClientContract.tla';
const work = 'FlightClient.tla';
const loseClose = {
  file: contract, find: 'THEN Missing ELSE @[i]', replace: 'THEN Waiting ELSE @[i]',
  property: 'ReadResults',
};
export default [
  { ...loseClose, name: 'Flight client leaves missing reads pending at close' },
  { ...loseClose, name: 'Flight client leaves missing reads pending at alternate bounds',
    config: 'FlightClientContract.alt.cfg' },
  { name: 'Flight client keeps the completed binary row buffered', file: work,
    find: "/\\ ResetFraming\nStringRow", replace: "/\\ Framing\nStringRow",
    property: 'FramingSafety' },
  { name: 'Flight client initializes a model without demand', file: work,
    find: '![i] = "resolved_model"', replace: '![i] = "fulfilled"', property: 'Lifecycle' },
  { name: 'Flight client exposes the escape marker', file: work,
    find: 'tok[1] = "escaped" -> Result("fulfilled", tok[2][2], 0)',
    replace: 'tok[1] = "escaped" -> Result("fulfilled", tok[2][1], 0)', property: 'PublicRefinement' },
  { name: 'Flight client accepts a same-slot string row while a binary row is unfinished', file: work,
    find: "buffered = Empty /\\ FinishRow(r) /\\ Framing",
    replace: "buffered # Empty /\\ r.slot = buffered.slot /\\ FinishRow(r) /\\ Framing", property: 'FramingSafety' },
  { name: 'Flight client accepts an alternate-slot string row while a binary row is unfinished', file: work,
    find: "buffered = Empty /\\ FinishRow(r) /\\ Framing",
    replace: "(buffered = Empty \\/ r.slot # buffered.slot) /\\ FinishRow(r) /\\ Framing", property: 'FramingSafety' },
  { name: 'Flight client drops retained models at end', file: work,
    find: '!.closed = TRUE,\n                !.results',
    replace: '!.closed = TRUE, !.rows = [i \\in Slots |-> Empty],\n                !.results',
    property: 'PublicRefinement' },
  { name: 'Flight client imports the explorer budget into its offer', file: contract, module: 'FlightClientCaller.tla',
    find: 'CASE e.kind = "row" ->', replace: 'CASE e.kind = "row" /\\ MaxEvents > 0 ->',
    property: 'CallerProgress' },
];
