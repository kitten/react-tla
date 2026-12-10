import { readFileSync } from 'node:fs';
import plain from './surplus-plain-row.proofs.mjs';
import binding from './transport-binding.proofs.mjs';
import bound from './submitted-bound.proofs.mjs';

const proof = 'FlightSurplusPlainCompositionProof.tla';
const demand = 'FlightReturnDemand.tla';
const product = 'FlightSurplusReturn.tla';
const goal = 'THEOREM PlainJoined == ASSUME Calls \\in Nat, NRoot = 2, NReg = RetNReg /\\ RPair = RetRPair';
const laws = '\\* Project initialization and steps, including product stutters.\n';
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const source = read(proof);
const dependencies = [plain, binding, bound];
const deps = [...new Map(dependencies.flatMap((entry) => [
  { file: entry.module, extends: entry.extends, instances: entry.instances },
  ...entry.deps,
]).map((dep) => [dep.file, dep])).values()];

function wholeLive(file, text) {
  const parts = read(file).split(text);
  if (parts.length !== 2 || !parts[0].endsWith('\n') || /^[ \t]/.test(parts[1])) {
    throw new Error(`${proof}: expected whole live declarations in ${file}: ${text.split('\n')[0]}`);
  }
  return { file, text };
}

function span(file, first, next) {
  const start = source.indexOf(first);
  const end = source.indexOf(next, start + first.length);
  if (start < 0 || end < 0) throw new Error(`${proof}: missing slice boundary at ${first} or ${next}`);
  return wholeLive(file, source.slice(start, end).trimEnd() + '\n');
}

const pins = [
  span(demand, 'Stream ==', '\\* Every job'),
  span(demand, '\\* Every job', 'U =='),
  span(demand, 'U ==', 'JobNext =='),
  span(demand, 'JobNext ==', 'VARIABLES qbuf'),
  span(product, 'VARIABLES qbuf', laws),
];

export default {
  module: proof,
  extends: 'EXTENDS FlightTransportBindingProof, FlightYieldJobs',
  instances: ['FlightItemLayout', 'FlightSurplusClient', 'FlightSurplusPlainRowProof', 'FlightSubmittedBoundProof'],
  deps,
  goal,
  laws,
  uses: dependencies.map(({ module, goal }) => ({ file: module, goal })),
  premises: [
    ...dependencies.flatMap(({ premises }) => premises),
    ...pins.map(({ text }) => ({ file: proof, text })),
    { file: proof, text: 'THEOREM PlainCore == CSpec => Spec\n' },
    { file: proof, text: 'THEOREM PlainBinding == CSpec => /\\ [](TR!TOK(sub, NSub))\n'
      + "                                  /\\ [][TR!TStep(sub, sub', NSub, NSub')]_vars\n" },
    { file: proof, text: 'Authored == CRows([k \\in 1 .. Done |-> k])\n'
      + 'Submitted == SubSeq(Authored, 1, NSub)\n'
      + 'PlainInv == PR!LR!InvOf(Submitted, PR!LR!ItAt(NSub), PR!LR!WdAt(NSub), PR!LR!DnAt(NSub), CRows(dec))\n' },
    { file: proof, text: `${goal}\n  PROVE CSpec => [](PlainInv /\\ Submitted = CRows(RIds(wire \\o sub)))\n` },
  ],
  live: [
    ...dependencies.flatMap(({ live }) => live),
    ...pins,
    wholeLive(demand, 'ASSUME NRoot = 2\n'),
    wholeLive(demand, 'ASSUME NReg = RetNReg /\\ RPair = RetRPair\n'),
    wholeLive(product, 'EXTENDS FlightReturnDemand\n'),
    wholeLive(product, 'ASSUME Calls \\in Nat /\\ Want = 0\n'),
  ],
  mutants: [
    { name: 'plain-composition-drop-init', file: proof, find: '  /\\ Init\n',
      replace: '  /\\ TRUE\n', theorem: 'PlainInit' },
    { name: 'plain-composition-client-unframed', file: proof,
      find: '(SC!ClientNext /\\ UNCHANGED dvars)', replace: 'SC!ClientNext', theorem: 'PlainStep' },
    { name: 'plain-composition-without-binding', file: proof,
      find: 'BY PlainCore, LiveBinding', replace: 'BY PlainCore', theorem: 'PlainBinding' },
    { name: 'plain-composition-without-dispatch-order', file: proof,
      find: 'BY <1>4, TR!Dispatched DEF d, L, CRows', replace: 'BY <1>4 DEF d, L, CRows',
      theorem: 'JoinedPrefix' },
    { name: 'plain-composition-without-authored-word', file: proof,
      find: ', PR!PlainWord DEF s', replace: ' DEF s', theorem: 'JoinedPrefix' },
    { name: 'plain-composition-without-submitted-bound', file: proof,
      find: ', BP!SubmittedBound\n', replace: '\n', theorem: 'PlainJoined' },
  ],
};
