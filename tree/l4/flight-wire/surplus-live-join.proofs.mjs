import bridge from './surplus-dispatch-bridge.proofs.mjs';
import binding from './transport-binding.proofs.mjs';

const proof = 'FlightSurplusLiveJoinProof.tla';
const bridgeProof = 'FlightSurplusDispatchBridgeProof.tla';
const bindingProof = 'FlightTransportBindingProof.tla';
// LLP 0176 B9. LiveJoined applies Joined of B8 to the live count of
// LiveBinding. Joined is not the goal of the B8 entry; the bridge entry pins
// its statement, and its premises and live pins are pinned again here.
const staged = [{ file: bridgeProof, extends: bridge.extends, instances: bridge.instances }, ...bridge.deps];
export default {
  module: proof,
  instances: ['FlightTransportBindingProof'],
  deps: [
    ...staged,
    { file: bindingProof, extends: binding.extends, instances: binding.instances },
    ...binding.deps.filter(({ file }) => !staged.some((dep) => dep.file === file)),
  ],
  extends: 'EXTENDS FlightSurplusDispatchBridgeProof',
  goal: 'THEOREM LiveJoined == ASSUME LiveRowConsts, BP!RegHyp, NReg = ER!Done',
  laws: "\\* Along the live Spec, with NReg = Done, the first NSub live entry rows are\n\\* pushed and the rows of the decoded IDs are dispatched.\n",
  uses: [
    { file: bridgeProof, goal: bridge.goal },
    { file: bindingProof, goal: binding.goal },
  ],
  premises: [
    { file: proof, text: "LB == INSTANCE FlightTransportBindingProof\n" },
    { file: proof, text: "THEOREM LiveJoined == ASSUME LiveRowConsts, BP!RegHyp, NReg = ER!Done\n  PROVE BP!Spec => [](InvOf(SubSeq(LW, 1, LB!NSub), ItAt(LB!NSub), WdAt(LB!NSub),\n                            DnAt(LB!NSub), DRows))\n" },
    ...bridge.premises,
    ...binding.premises,
  ],
  live: [...bridge.live, ...binding.live],
  mutants: [
    // statement edits: one more pushed row than submitted; no NReg = Done
    { name: "live-join-count-shift", file: proof,
      find: "PROVE BP!Spec => [](InvOf(SubSeq(LW, 1, LB!NSub), ItAt(LB!NSub),",
      replace: "PROVE BP!Spec => [](InvOf(SubSeq(LW, 1, LB!NSub + 1), ItAt(LB!NSub),", theorem: "LiveJoined" },
    { name: "live-join-no-done", file: proof,
      find: "ASSUME LiveRowConsts, BP!RegHyp, NReg = ER!Done", replace: "ASSUME LiveRowConsts, BP!RegHyp", theorem: "LiveJoined" },
    // dependence edits: the proof without LiveBinding or without Joined
    { name: "live-join-without-binding", file: proof,
      find: "BY SameSpec, LB!LiveBinding", replace: "BY SameSpec", theorem: "LiveJoined" },
    { name: "live-join-without-joined", file: proof,
      find: "  BY Joined\n", replace: "  OBVIOUS\n", theorem: "LiveJoined" },
  ],
};
