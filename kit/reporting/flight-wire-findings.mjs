import { existsSync, readFileSync } from 'node:fs';

// Source archives contain private history. Use the packaged citation keys
// unless the caller explicitly requests the historical identifiers.
const source = new URL('../../llp/private/flight-citations.json', import.meta.url);
export const sourceCitations = process.env.REACT_TLA_PRIVATE_CITATIONS === '1' && existsSync(source);
export const publicCitations = { surplus: '0130#b8', latePipe: '0138#b6' };
export const flightCitations = sourceCitations
  ? JSON.parse(readFileSync(source, 'utf8'))
  : publicCitations;

// Each SHA is backed by the exact public scenarios recorded under R-156.
const auditedPins = new Set([
  'f732f2ad70f3334c7631b4cf7da413b0471521ea',
  'bd1b10d8245dafb4aa78bd459ea546464fd0faa0',
]);
export const rejectingRepeatableId = 'flight-wire/rejecting-repeatable-surplus-next/main/production/mutation';
export const latePipeOwedItemId = 'flight-wire/late-pipe-owed-item/main/production/mutation';
export const nativeConstructorAliasId = 'flight-wire/blob-formdata-root-alias/main/production/mutation';

const collectionAliasRows = new Map(['Map', 'Set'].map((collection) => {
  const id = `flight-wire/${collection.toLowerCase()}-bare-field-alias/main/production/mutation`;
  return [id, {
    id,
    rest: {
      ruling: 'R-093',
      finding: `For the audited shared ${collection} pair, bare-result-first splits the alias and field-first preserves it, with authored iteration intact in both orders.`,
    },
  }];
}));

const nativeConstructorAliasRow = {
  id: nativeConstructorAliasId,
  rest: {
    ruling: 'R-096',
    finding: 'For the audited shared root [a, a, b, form, form] and its 243-byte word (SHA-256 8a392bf3b0add8abe3495008a00998db4673de4d855916f72cd37e660bfbc62a), the same consumer retains [Blob A, null, Blob B, FormData F, null] after clean EOF when demand starts before the first byte, and [Blob A, Blob A, Blob B, FormData F, FormData F] when demand starts after clean EOF. The surviving values retain their bytes and entry order.',
  },
};

// Source-backed counterexamples, not replays or grades for the whole leaf.
// The webpack Node binding is independent of reconciler host mode. Count each once.
function pinnedFinding(variant, sha, row) {
  const { source, mode, hostMode } = variant;
  if (!auditedPins.has(sha) ||
      source !== 'main' || mode !== 'production' || hostMode !== 'mutation') return null;
  return { id: row.id, sourceTag: 'DERIVED', level: 'MUST', ...variant, status: 'FAIL', ...row.rest };
}

// @ref LLP 0130#b8
export function rejectingRepeatableFinding(variant, sha) {
  return pinnedFinding(variant, sha, {
    id: rejectingRepeatableId,
    rest: {
      ruling: flightCitations.surplus,
      finding: 'A\'s third next() rejects if reserved before E but fulfills done/undefined if first called after E in the audited late schedule.',
    },
  });
}

// @ref LLP 0138#b6
export function latePipeOwedItemFinding(variant, sha) {
  return pinnedFinding(variant, sha, {
    id: latePipeOwedItemId,
    rest: {
      ruling: flightCitations.latePipe,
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

export function isCollectionAliasId(id) {
  return collectionAliasRows.has(id);
}

export function matchesCollectionAliasFailure(check, reports) {
  const row = collectionAliasRows.get(check.id);
  return row !== undefined && matchesPinnedFailure(check, reports, row.id,
    (variant, sha) => pinnedFinding(variant, sha, row));
}

export function matchesNativeConstructorAliasFailure(check, reports) {
  return matchesPinnedFailure(check, reports, nativeConstructorAliasId,
    (variant, sha) => pinnedFinding(variant, sha, nativeConstructorAliasRow));
}

export function pinnedFlightFindings(variant, sha) {
  return [
    rejectingRepeatableFinding(variant, sha),
    latePipeOwedItemFinding(variant, sha),
    ...Array.from(collectionAliasRows.values(), (row) => pinnedFinding(variant, sha, row)),
    pinnedFinding(variant, sha, nativeConstructorAliasRow),
  ].filter(Boolean);
}
