const file = 'FlightLengthFrame.tla';
const module = 'FlightLengthFrameStep.tla';
const config = 'FlightLengthFrameStep.cfg';
const step = { file, module, config, property: 'StepSquare' };
export default [
  // Header: the ID and length digit fold drops the four-bit shift.
  { ...step, name: 'length-frame-fold-no-shift',
    find: 'Fold(x, b) == x * 16 + Hex(b)', replace: 'Fold(x, b) == x + Hex(b)' },
  { ...step, name: 'length-frame-length-prefix-not-shifted',
    find: '!.len = Fold(@, b)', replace: '!.len = @ + Hex(b)' },
  // Header: "a" decodes on the decimal branch.
  { ...step, name: 'length-frame-hex-a-decimal',
    find: 'Hex(b) == IF b > 96 THEN', replace: 'Hex(b) == IF b > 97 THEN' },
  // Tag: "V" no longer selects a length row.
  { ...step, name: 'length-frame-v-tag-by-newline',
    find: '77, 109, 86}\nLengthTagged', replace: '77, 109}\nLengthTagged' },
  // Payload: a row whose last byte ends the slice is stashed, not dispatched.
  { ...step, name: 'length-frame-stash-at-slice-end',
    find: 'LengthEnd(i, st.len, Len(c))', replace: 'IF i + st.len >= Len(c) THEN -1 ELSE i + st.len' },
  // Payload: the end index ignores the bytes already parsed in the slice.
  { ...step, name: 'length-frame-end-ignores-index',
    find: 'LengthEnd(i, st.len, Len(c))', replace: 'IF i + st.len > Len(c) THEN -1 ELSE st.len' },
  // Payload: a length row skips the next byte, as a newline row does.
  { ...step, name: 'length-frame-skip-after-length-row',
    find: 'Resume(lastIdx, st.rs = "nl")', replace: 'lastIdx + 1' },
  // Payload: a stash does not count down the remaining length.
  { ...step, name: 'length-frame-stash-keeps-length',
    find: '!.buf = Append(@, rest), !.len = @ - (L - i)', replace: '!.buf = Append(@, rest), !.len = @' },
  // Payload: a stash puts the new slice first.
  { ...step, name: 'length-frame-stash-prepends',
    find: '!.buf = Append(@, rest)', replace: '!.buf = <<rest>> \\o @' },
  // Reset: the next row starts with the dispatched bytes buffered.
  { ...step, name: 'length-frame-reset-keeps-buffer',
    find: 'IN Res(Reset, Resume(lastIdx', replace: 'IN Res([Reset EXCEPT !.buf = Append(st.buf, last)], Resume(lastIdx' },
  // Zero length: the row dispatches at its comma, before a later byte.
  { ...step, name: 'length-frame-empty-at-comma',
    find: 'IF b = Comma THEN Res([st EXCEPT !.rs = "blen"], i + 1, <<>>, FALSE)',
    replace: 'IF b = Comma /\\ st.len = 0 THEN Res(Reset, i + 1, <<[k |-> "row", id |-> st.id, tag |-> st.tag, parts |-> <<>>]>>, FALSE)\n         ELSE IF b = Comma THEN Res([st EXCEPT !.rs = "blen"], i + 1, <<>>, FALSE)' },
  // Run: the same early dispatch makes a final empty row complete at EOF.
  { file, property: 'RunComplete', name: 'length-frame-run-empty-at-comma',
    find: 'IF b = Comma THEN Res([st EXCEPT !.rs = "blen"], i + 1, <<>>, FALSE)',
    replace: 'IF b = Comma /\\ st.len = 0 THEN Res(Reset, i + 1, <<[k |-> "row", id |-> st.id, tag |-> st.tag, parts |-> <<>>]>>, FALSE)\n         ELSE IF b = Comma THEN Res([st EXCEPT !.rs = "blen"], i + 1, <<>>, FALSE)' },
  // Run: a stash does not break the loop, so the pass repeats on one slice.
  { file, property: 'RunFramed', name: 'length-frame-run-stash-no-break',
    find: '!.len = @ - (L - i)], i, <<>>, TRUE)', replace: '!.len = @ - (L - i)], i, <<>>, FALSE)' },
];
