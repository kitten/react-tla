import { readFileSync } from 'node:fs';
import blocks from './surplus-no-writer-blocks.proofs.mjs';
import binding from './transport-binding.proofs.mjs';
import client from './surplus-client.proofs.mjs';
import laws from './surplus-client-laws.proofs.mjs';
import word from './surplus-word.proofs.mjs';

const module = 'FlightSurplusYieldClientProof.tla';
const live = 'FlightSurplusYield.tla';
const goal = String.raw`THEOREM YieldClientLaws == ASSUME LayoutHyp, Want \in Nat PROVE CSpec => SC!SN!Spec /\ []MappedLaws`;
const lawStart = String.raw`\* The exact input branch of the live product, at a dispatch.`;
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const source = read(module);
const slice = source.slice(source.indexOf('CONSTANT Want'), source.indexOf('CP =='));
const mappedLaws = source.slice(source.indexOf('MappedLaws =='), source.indexOf('LEMMA SameImage')).trimEnd() + '\n';
const liveSource = read(live);
const liveSlice = liveSource.slice(liveSource.indexOf('CONSTANT Want'), liveSource.indexOf('(* Under the mapping'));
if (slice !== liveSlice.replace('ASSUME Want \\in Nat\n', '')) throw new Error(`${module}: live composition slice changed`);

const dep = ({ module: file, extends: parent, instances }) => ({ file, extends: parent, instances });
const unique = (entries) => [...new Map(entries.map((entry) => [entry.file, entry])).values()];

export default {
  module,
  extends: 'EXTENDS FlightSurplusNoWriterBlocksProof',
  instances: ['FlightSurplusClient', 'FlightSurplusClientLaws'],
  deps: unique([dep(blocks), dep(laws), ...blocks.deps, ...laws.deps]),
  goal,
  laws: lawStart,
  uses: [blocks, binding, client, laws, word].map(({ module: file, goal }) => ({ file, goal })),
  premises: [
    ...blocks.premises, ...client.premises, ...laws.premises, ...word.premises,
    { file: module, text: slice },
    { file: module, text: mappedLaws },
    { file: module, text: String.raw`CP == INSTANCE FlightSurplusClientLaws WITH
        drows <- CRows(dec), M <- NItems, Recs <- RecItems, Ret <- "none", RefHasDefs <- TRUE, K <- Want,
        WitnessKind <- CWitness
` },
    { file: blocks.module, text: 'THEOREM Projects == BlocksSpec => Spec\n' },
  ],
  live: [
    ...blocks.live,
    { file: live, text: 'EXTENDS FlightPublicationBlocks\n' },
    { file: live, text: liveSlice },
    { file: live, text: 'SurplusRefines == SC!SN!Spec\n' },
    { file: live, text: mappedLaws },
    { file: 'FlightPublicationBlocks.tla', text: 'ASSUME NRoot = 2\n' },
  ],
  mutants: [
    { name: 'yield-client-no-word-certificate', file: module,
      find: 'BY <1>5, <2>1, <2>2 DEF NW!LR!Cert', replace: 'BY <1>5, <2>1 DEF NW!LR!Cert', theorem: 'YieldDispatchInput' },
    { name: 'yield-client-no-post-prefix', file: module,
      find: "THEOREM YieldDispatchInput == ASSUME RowSafety, RowSafety',",
      replace: 'THEOREM YieldDispatchInput == ASSUME RowSafety,', theorem: 'YieldDispatchInput' },
    { name: 'yield-client-no-idle-gate', file: module,
      find: String.raw`Lift(Act) == Act /\ (rd' # rd => SC!Idle) /\ SC!DispatchStep`,
      replace: String.raw`Lift(Act) == Act /\ SC!DispatchStep`, theorem: 'YieldDispatchInput' },
    { name: 'yield-client-no-transport', file: module,
      find: 'BY TransportAlways', replace: 'OBVIOUS', theorem: 'YieldClientSpec' },
    { name: 'yield-client-no-publication-proof', file: module,
      find: 'BY PublicationProjection, LiveRows, PTL', replace: 'BY PublicationProjection, PTL', theorem: 'YieldClientSpec' },
    { name: 'yield-client-no-b5', file: module,
      find: ', CP!ClientLaws', replace: '', theorem: 'YieldClientLaws' },
  ],
};
