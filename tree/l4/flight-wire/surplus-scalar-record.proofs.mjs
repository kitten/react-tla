import { readFileSync } from 'node:fs';
import record from './surplus-record-client.proofs.mjs';

const module = 'FlightSurplusScalarRecordProof.tla';
const live = 'FlightSurplusScalarRecordReturn.tla';
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const product = read(live).split('SC == ')[1]?.split('\n\nMappedLaws')[0];
if (!product) throw new Error('Missing scalar product boundary');
const span = 'SC == ' + product;
const mappedLaws = record.live.find(({ text }) => text.startsWith('MappedLaws ==')).text;
const goal = String.raw`THEOREM ScalarClientLaws == ASSUME ScalarHyp, RetStart \in Nat, RetStart >= 3`;

export default {
  module,
  stackKiB: record.stackKiB,
  extends: 'EXTENDS FlightSurplusRecordClientProof',
  instances: ['FlightSurplusClientLaws'],
  deps: [{ file: record.module, extends: record.extends, instances: record.instances }, ...record.deps],
  goal,
  laws: String.raw`\* Making the writer object is independent of the absence of definitions.`,
  uses: [{ file: record.module, goal: record.goal }, ...record.uses],
  premises: [
    ...record.premises,
    { file: module, text: span.replace('SC ==', 'SCP ==').replaceAll('SC!', 'SCP!').replace('INSTANCE FlightSurplusClient WITH', 'INSTANCE FlightSurplusClientLaws WITH') },
  ],
  live: [
    ...record.live,
    { file: live, text: 'EXTENDS FlightSurplusRecordRelation\n\nASSUME ~RetText /\\ RetP = 0\n\nCWitness == "off"\n' + span },
    { file: live, text: mappedLaws },
    { file: live, text: 'SurplusRefines == SC!SN!Spec\n' },
  ],
  mutants: [
    { name: 'scalar-record-wrong-word', file: module,
      find: 'r == s[Len(d) + 1]', replace: 'r == s[Len(d) + 2]', theorem: 'ScalarDispatchInput' },
    { name: 'scalar-record-input-during-wake', file: module,
      find: " /\\ (rd' # rd => SCP!Idle) /\\ SCP!DispatchStep",
      replace: ' /\\ SCP!DispatchStep', theorem: 'ScalarDispatchInput' },
    { name: 'scalar-record-as-plain', file: module,
      find: 'Ret <- "ref"', replace: 'Ret <- "plain"', theorem: 'ScalarClientLaws' },
    { name: 'scalar-record-zero-width-definitions', file: module,
      find: 'RefHasDefs <- FALSE', replace: 'RefHasDefs <- TRUE', theorem: 'ScalarClientLaws' },
  ],
};
