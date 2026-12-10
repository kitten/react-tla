const core = 'FlightEmptyItemCore.tla';

export default {
  module: 'FlightEmptyItemProof.tla',
  extends: 'EXTENDS FlightEmptyItemCore, TLAPS',
  deps: [{ file: core, extends: 'EXTENDS Naturals, Integers, Sequences' }],
  goal: 'THEOREM NextByte == ASSUME NEW size \\in Nat, NEW j \\in Nat, Available(size, j)',
  laws: 'Available(size, j) == j < size\n\n\\* @ref LLP 0180#b7\n',
  live: [
    { file: 'FlightEmptyPlacement.tla', text: 'EXTENDS FlightEmptyItemCore, FiniteSets\n' },
    { file: 'FlightEmptyPlacement.tla', text: String.raw`BinaryItem(s, z) ==
  /\ s \in sopen \ iw
  /\ W' = AppendBinary(W, s, z)
  /\ UNCHANGED <<next, tasks, open, defs, streams, sopen, iw>>` },
    { file: 'FlightEmptyPlacement.tla', text: String.raw`Close(s) ==
  /\ s \in sopen \ iw
  /\ W' = AppendClose(W, s)
  /\ sopen' = sopen \ {s}
  /\ UNCHANGED <<next, tasks, open, defs, streams, iw>>` },
    { file: 'FlightEmptyPlacement.tla', text: 'ClosedHaveClose(W, streams \\ sopen)' },
    { file: 'FlightEmptyPlacement.tla', text: 'CloseAfterItems(W)' },
    { file: 'FlightLengthFrame.tla', text: 'EXTENDS FlightEmptyItemCore\n' },
    { file: 'FlightLengthFrame.tla', text: 'Finish(st, c, i, LengthEnd(i, st.len, Len(c)))' },
    { file: 'FlightLengthFrame.tla', text: 'Res(Reset, Resume(lastIdx, st.rs = "nl"), <<ev>>, FALSE)' },
  ],
  mutants: [
    { name: 'empty-item-uses-other-id', file: core,
      find: 'Append(w, ItemRow(s, z))', replace: 'Append(w, ItemRow(0, z))', theorem: 'BinaryAppend' },
    { name: 'empty-close-is-item', file: core,
      find: 'Append(w, Rw("close", s))', replace: 'Append(w, ItemRow(s, FALSE))', theorem: 'CloseAppend' },
    { name: 'empty-item-close-order-reversed', file: core,
      find: '=> p < q', replace: '=> q < p', theorem: 'LaterClose' },
    { name: 'empty-item-eats-trigger', file: core,
      find: 'IF newline THEN 1 ELSE 0', replace: 'IF newline THEN 1 ELSE 1', theorem: 'NextByte' },
  ],
};
