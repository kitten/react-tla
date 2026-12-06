const resplit = 'FlightHintResplit.tla';
export default [
  { name: 'hint-resplit-no-move', file: resplit,
    find: 'THEN si[(CHOOSE j \\in 1 .. N - 1 : Moves(j) /\\ p = NextReg(j)) + 1]', replace: 'THEN si[p]', property: 'ResplitSameLog' },
  { name: 'hint-resplit-moved-first', file: resplit,
    find: 'SliceW(t, k) == Bytes(Stay(t, k) \\o Moved(t, k))', replace: 'SliceW(t, k) == Bytes(Moved(t, k) \\o Stay(t, k))', property: 'ResplitPartition' },
  { name: 'hint-resplit-second-byte', file: resplit,
    find: `  IF \\E j \\in 1 .. N - 1 : Moves(j) /\\ p = NextReg(j)
    THEN si[(CHOOSE j \\in 1 .. N - 1 : Moves(j) /\\ p = NextReg(j)) + 1]`,
    replace: `  IF \\E j \\in 1 .. N - 1 : Moves(j) /\\ p = NextReg(j) + 1
    THEN si[(CHOOSE j \\in 1 .. N - 1 : Moves(j) /\\ p = NextReg(j) + 1) + 1]`, property: 'ResplitMinimal' },
  { name: 'hint-resplit-drop-pending', file: resplit,
    find: 'ELSE LET e == IF pend # 0 THEN Append(ev, pend) ELSE ev', replace: 'ELSE LET e == ev', property: 'RowsOnce' },
];
