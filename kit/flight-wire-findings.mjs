// A source-backed counterexample, not a replay or a grade for the whole leaf.
// @ref LLP 0130#b8
export function rejectingRepeatableFinding(variant, pin) {
  const { source, mode, hostMode } = variant;
  // The webpack Node binding is independent of reconciler host mode. Count it once.
  if (pin !== 'f732f2ad70f3334c7631b4cf7da413b0471521ea' ||
      source !== 'main' || mode !== 'production' || hostMode !== 'mutation') return null;
  return {
    id: 'flight-wire/rejecting-repeatable-surplus-next/main/production/mutation',
    sourceTag: 'DERIVED', level: 'MUST', ...variant, status: 'FAIL', ruling: 'Q64',
    finding: 'A\'s third next() rejects if reserved before E but fulfills done/undefined if first called after E in the audited late schedule.',
  };
}
