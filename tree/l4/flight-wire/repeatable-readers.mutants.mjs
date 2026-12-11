const file = 'FlightRepeatableReaders.tla';
const alt = 'FlightRepeatableReaders.alt.cfg';
// LLP 0157 B9. Each fault breaks one fact of B4-B6: a reservation per call
// instead of a shared boundary, a fast path that advances the cursor, the
// single-shot fast-path law applied to a lagging reader, per-reader copies
// of a designated cell, a post-latch append for a single-shot reader, one
// cursor shared by the readers of X, a close loop that copies the terminal
// into the extras and one that leaves an extra pending.
export default [
  { name: 'rr-reserve-per-call', file,
    find: 'grow == cur[p] = Len(buf[h]) /\\ h \\notin latched', replace: 'grow == h \\notin latched',
    property: 'Storage' },
  { name: 'rr-fast-advances-cursor', file,
    find: "cur' = IF fast THEN cur ELSE", replace: "cur' = IF FALSE THEN cur ELSE",
    property: 'Storage' },
  { name: 'rr-fast-past-terminal', file,
    find: 'fast == cur[p] = Len(buf[h]) /\\ h \\in latched', replace: 'fast == cur[p] >= T(h) /\\ h \\in latched',
    property: 'SiteLaw' },
  { name: 'rr-cell-per-reader', file,
    find: 'ELSE Cell(h, cur[p] + 1))]', replace: 'ELSE <<"cell", h, cur[p] + 1, p[2]>>)]',
    property: 'SharedDesignated' },
  { name: 'rr-single-late-append', file, config: alt,
    find: 'fast == cur[p] = Len(buf[h]) /\\ h \\in latched\n         grow == cur[p] = Len(buf[h]) /\\ h \\notin latched',
    replace: 'fast == FALSE\n         grow == cur[p] = Len(buf[h])',
    property: 'SingleReaderNoRetainedRead' },
  { name: 'rr-shared-cursor', file,
    find: 'ELSE [cur EXCEPT ![p] = cur[p] + 1]', replace: 'ELSE [q \\in Readers |-> IF q[1] = h THEN cur[p] + 1 ELSE cur[q]]',
    property: 'CursorAgrees' },
  { name: 'rr-close-copies-terminal', file,
    find: 'IF j > w THEN Done ELSE b[j]', replace: 'IF j > w THEN b[w] ELSE b[j]',
    property: 'CompletedAgrees' },
  { name: 'rr-close-skips-extra', file, config: alt,
    find: 'IF j > w THEN Done ELSE b[j]', replace: 'IF j > w THEN b[j] ELSE b[j]',
    property: 'EventuallyCompletes' },
  { name: 'rr-terminal-drops-return', file,
    find: 'ELSE Ret(h))\n', replace: 'ELSE Done)\n', property: 'TerminalAtClose' },
  { name: 'rr-alt-close-leaves-reserved', file, config: alt,
    find: 'IF j > w THEN Done ELSE b[j]', replace: 'IF j > w THEN b[j] ELSE b[j]',
    property: 'SurplusAtClose' },
];
