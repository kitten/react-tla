const pin = 'f732f2ad70f3334c7631b4cf7da413b0471521ea';
export const rejectingRepeatableId = 'flight-wire/rejecting-repeatable-surplus-next/main/production/mutation';

// A source-backed counterexample, not a replay or a grade for the whole leaf.
// @ref LLP 0130#b8
export function rejectingRepeatableFinding(variant, sha) {
  const { source, mode, hostMode } = variant;
  // The webpack Node binding is independent of reconciler host mode. Count it once.
  if (sha !== pin ||
      source !== 'main' || mode !== 'production' || hostMode !== 'mutation') return null;
  return {
    id: rejectingRepeatableId,
    sourceTag: 'DERIVED', level: 'MUST', ...variant, status: 'FAIL', ruling: 'Q64',
    finding: 'A\'s third next() rejects if reserved before E but fulfills done/undefined if first called after E in the audited late schedule.',
  };
}

export function matchesRejectingRepeatableFailure(check, reports) {
  if (!Array.isArray(reports)) return false;
  const lane = reports.filter((report) => report?.build?.source === 'main' && report.build.mode === 'production');
  const owners = reports.flatMap((report) => Array.isArray(report?.checks) ?
    report.checks.filter((row) => row?.id === rejectingRepeatableId).map(() => report) : []);
  if (lane.length !== 1 || owners.length !== 1 || owners[0] !== lane[0]) return false;
  const { build, checks } = lane[0];
  if (!checks.includes(check) || build.observation !== 'grey-box') return false;
  const expected = rejectingRepeatableFinding({
    source: check.source, mode: check.mode, hostMode: check.hostMode,
  }, build.sha);
  return expected !== null && check.id === expected.id && check.status === expected.status &&
    check.ruling === expected.ruling && check.finding === expected.finding;
}
