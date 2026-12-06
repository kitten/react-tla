const pin = 'f732f2ad70f3334c7631b4cf7da413b0471521ea';
export const rejectingRepeatableId = 'flight-wire/rejecting-repeatable-surplus-next/main/production/mutation';
export const latePipeOwedItemId = 'flight-wire/late-pipe-owed-item/main/production/mutation';

// Source-backed counterexamples, not replays or grades for the whole leaf.
// The webpack Node binding is independent of reconciler host mode. Count each once.
function pinnedFinding(variant, sha, row) {
  const { source, mode, hostMode } = variant;
  if (sha !== pin ||
      source !== 'main' || mode !== 'production' || hostMode !== 'mutation') return null;
  return { id: row.id, sourceTag: 'DERIVED', level: 'MUST', ...variant, status: 'FAIL', ...row.rest };
}

// @ref LLP 0130#b8
export function rejectingRepeatableFinding(variant, sha) {
  return pinnedFinding(variant, sha, {
    id: rejectingRepeatableId,
    rest: {
      ruling: 'Q64',
      finding: 'A\'s third next() rejects if reserved before E but fulfills done/undefined if first called after E in the audited late schedule.',
    },
  });
}

// @ref LLP 0138#b6
export function latePipeOwedItemFinding(variant, sha) {
  return pinnedFinding(variant, sha, {
    id: latePipeOwedItemId,
    rest: {
      ruling: 'Q65',
      finding: 'A\'s second next() fulfills with null when pipe() precedes the first pass but rejects when pipe() follows the queued error in the audited LLP 0138 pair.',
    },
  });
}

function matchesPinnedFailure(check, reports, id, make) {
  if (!Array.isArray(reports)) return false;
  const lane = reports.filter((report) => report?.build?.source === 'main' && report.build.mode === 'production');
  const owners = reports.flatMap((report) => Array.isArray(report?.checks) ?
    report.checks.filter((row) => row?.id === id).map(() => report) : []);
  if (lane.length !== 1 || owners.length !== 1 || owners[0] !== lane[0]) return false;
  const { build, checks } = lane[0];
  if (!checks.includes(check) || build.observation !== 'grey-box') return false;
  const expected = make({
    source: check.source, mode: check.mode, hostMode: check.hostMode,
  }, build.sha);
  return expected !== null && check.id === expected.id && check.status === expected.status &&
    check.ruling === expected.ruling && check.finding === expected.finding;
}

export function matchesRejectingRepeatableFailure(check, reports) {
  return matchesPinnedFailure(check, reports, rejectingRepeatableId, rejectingRepeatableFinding);
}

export function matchesLatePipeOwedItemFailure(check, reports) {
  return matchesPinnedFailure(check, reports, latePipeOwedItemId, latePipeOwedItemFinding);
}

export function pinnedFlightFindings(variant, sha) {
  return [rejectingRepeatableFinding(variant, sha), latePipeOwedItemFinding(variant, sha)].filter(Boolean);
}
