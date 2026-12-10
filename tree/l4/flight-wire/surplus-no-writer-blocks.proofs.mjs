import rows from './surplus-no-writer-row.proofs.mjs';
import binding from './transport-binding.proofs.mjs';
import bound from './submitted-bound.proofs.mjs';

const module = 'FlightSurplusNoWriterBlocksProof.tla';
const blocks = 'FlightPublicationBlocks.tla';
const goal = 'THEOREM LiveRows == ASSUME LayoutHyp PROVE BlocksSpec => []RowSafety';
const dep = (entry) => ({ file: entry.module, extends: entry.extends, instances: entry.instances });
const projection = String.raw`BlocksNext == Next /\ (InJob => Push \/ Read)
BlocksSpec == Init /\ [][BlocksNext]_vars
`;
const liveRows = String.raw`YWire == CRows(SubIds)
DecRows == CRows(dec)
`;
const laws = String.raw`Authored == CRows([k \in 1 .. NW!JobNReg |-> k])
`;
const unique = (entries) => [...new Map(entries.map((entry) => [entry.file, entry])).values()];

export default {
  module,
  extends: 'EXTENDS FlightTransportBindingProof, FlightYieldJobs',
  instances: ['FlightSurplusNoWriterRowProof', 'FlightSubmittedBoundProof'],
  deps: unique([dep(rows), dep(binding), dep(bound), ...rows.deps, ...binding.deps, ...bound.deps]),
  goal,
  laws,
  uses: [...[rows, binding, bound].map(({ module: file, goal }) => ({ file, goal })),
    ...rows.uses, ...binding.uses],
  premises: [
    ...rows.premises, ...binding.premises, ...bound.premises,
    { file: module, text: projection },
    { file: module, text: String.raw`Spans == {<<NW!EStart(a), NW!ELast(a)>> : a \in {a \in 1 .. NItems : NW!IsRec(a)}}
First(b) == b[1]
Last(b) == b[2]
InJob == \E b \in Spans : First(b) <= reg /\ reg < Last(b)
` },
    { file: module, text: String.raw`Out == wire \o sub
SubIds == RIds(Out)
CRows(s) == NW!CRows(s)
` + liveRows },
    { file: rows.module, text: String.raw`THEOREM DoneNat == JobNReg \in Nat /\ JobNReg >= 3
` },
    { file: rows.module, text: String.raw`THEOREM SameBounds == JobNReg = LR!ER!RetStart /\ JobNReg = LR!ER!Writer /\ JobNReg = LR!ER!Done
` },
    { file: module, text: String.raw`LayoutHyp == NRoot = 2 /\ NReg = NW!JobNReg /\ RPair = NW!JobRPair
` },
    { file: binding.module, text: String.raw`NSub == Len(RIds(wire \o sub))
` },
    { file: 'FlightEntryTransportProof.tla', text: String.raw`THEOREM Dispatched == ASSUME NEW s, NEW n, TOK(s, n), NEW F(_)
  PROVE /\ Len(dec) <= n
        /\ [j \in 1 .. Len(dec) |-> F(dec[j])] = SubSeq([k \in 1 .. n |-> F(k)], 1, Len(dec))
` },
  ],
  live: [
    ...rows.live, ...binding.live,
    { file: blocks, text: projection },
    { file: blocks, text: String.raw`Spans == {<<EStart(a), ELast(a)>> : a \in {a \in 1 .. NItems : IsRec(a)}}
ASSUME NReg = JobNReg /\ RPair = JobRPair
\* A definition carries a long value, so its content is not empty.
ASSUME \A b \in Spans : \A k \in b[1] .. b[2] - 1 : RB(k) > 0
` },
    { file: blocks, text: String.raw`First(b) == b[1]
Last(b) == b[2]
Block(b) == First(b) .. Last(b)
Defs(b) == First(b) .. Last(b) - 1

\* Some job has pushed a strict nonempty prefix of its block.
InJob == \E b \in Spans : First(b) <= reg /\ reg < Last(b)
` },
    ...['Out == wire \\o sub', 'SubIds == RIds(Out)', 'YWire == CRows(SubIds)', 'DecRows == CRows(dec)']
      .map((text) => ({ file: blocks, text: `${text}\n` })),
  ],
  mutants: [
    { name: 'no-writer-blocks-unrestricted-step', file: module,
      find: projection.trimEnd(), replace: projection.replace(/BlocksNext == .*/, 'BlocksNext == TRUE').trimEnd(),
      theorem: 'Projects' },
    { name: 'no-writer-blocks-skip-submitted-id', file: module,
      find: 'SubIds == RIds(Out)', replace: 'SubIds == Tail(RIds(Out))', theorem: 'OrderStep' },
    { name: 'no-writer-blocks-dispatch-all-submitted', file: module,
      find: 'DecRows == CRows(dec)', replace: 'DecRows == CRows(SubIds)', theorem: 'RowsAtState' },
    { name: 'no-writer-blocks-count-units-as-entries', file: module,
      find: String.raw`        /\ \A k \in 1 .. NReg : NW!CRow(k).u = Len(Chunks(k))`,
      replace: String.raw`        /\ \A k \in 1 .. NReg : NW!CRow(k).u = 1`, theorem: 'LayoutAndUnits' },
  ],
};
