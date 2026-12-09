const file = 'FlightRefRelease.tla';
const property = 'RefReleaseLemma';
export default [
  // Benign for the final values: the loop visits the list from its end,
  // so an owner with two slots is released at its first one.
  { name: 'ref-release-reverse-wake', file, property,
    find: 'Item(j) == j', replace: 'Item(j) == Len(L) + 1 - j' },
  // Benign for the final values: one decrement per owner takes all of
  // its listed references at its first slot.
  { name: 'ref-release-bulk-decrement', file, property,
    find: "/\\ deps' = [deps EXCEPT ![L[Item(i)].h] = @ - 1]",
    replace: "/\\ deps' = [deps EXCEPT ![L[Item(i)].h] = IF Item(i) = CHOOSE j \\in Pos(L, L[Item(i)].h) : \\A k \\in Pos(L, L[Item(i)].h) : j <= k THEN @ - Cnt(L, L[Item(i)].h) ELSE @]" },
  { name: 'ref-release-at-one', file, property,
    find: 'IF deps[h] = 0 /\\ ost[h] = "blocked"', replace: 'IF deps[h] <= 1 /\\ ost[h] = "blocked"' },
  { name: 'ref-release-skips-last-slot', file, property,
    find: "/\\ fill' = [fill EXCEPT ![Item(i)] = Sym]",
    replace: "/\\ fill' = [fill EXCEPT ![Item(i)] = IF i = Len(L) THEN Null ELSE Sym]" },
  // The empty-key update without the stale-null test overwrites an
  // ordinary owner's object with the symbol.
  { name: 'ref-release-empty-key-ignores-null-test', file, property,
    find: 'IF L[Item(i)].e /\\ hv[h] = Null THEN', replace: 'IF L[Item(i)].e THEN' },
  { name: 'ref-release-no-empty-key-update', file, property,
    find: 'IF L[Item(i)].e /\\ hv[h] = Null THEN', replace: 'IF FALSE THEN' },
];
