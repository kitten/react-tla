import { matchesScheduledPair } from './pairs.mjs';
import { observationDigest, retainedDigests } from './retained.mjs';
import { checkQueuePass, checkStrictEvidence, matchesRetentionFailure, validFailureDiagnostics, validPassDiagnostics } from './strict-evidence.mjs';
import { adjustmentCheck, completeCheckIds } from './proof.mjs';
import { readFileSync } from 'node:fs';
import { release } from '../../harness/adapter/load-react.mjs';
import { fixtures, claimedOrdinaryFixtures } from '../../tree/l0/root-schedule/drive.mjs';
import { generatedCoverage } from '../replay/leaves.mjs';
import { missingGesture, permitsSkip } from '../replay/capabilities.mjs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadLLPs } from '../../src/reference/verification/llps.mjs';
import { isDeepStrictEqual } from 'node:util';
import { alphabet, bound, positionsFor, queueCoverage, queuePublications, repeatedPublicationFinding, scheduledExamples, seed, wordKey } from '../replay/explore.mjs';
import { transitionPositions } from '../../harness/adapter/transition-counter.mjs';
import {
  flightCitations, isCollectionAliasId, matchesCollectionAliasFailure,
  latePipeOwedItemId, matchesLatePipeOwedItemFailure, matchesRejectingRepeatableFailure, rejectingRepeatableId,
  matchesNativeConstructorAliasFailure, nativeConstructorAliasId,
} from './flight-wire-findings.mjs';

const root = new URL('../../', import.meta.url);
const pin = readFileSync(new URL('react.sha', root), 'utf8').trim();
const retained = JSON.parse(readFileSync(new URL('./retained.json', import.meta.url), 'utf8'));
const failAdjudications = new WeakMap();
function variantKey(variant) {
  const { source, mode, hostMode } = variant ?? {};
  if (!['main', 'release'].includes(source) || !['development', 'production'].includes(mode) ||
      !['mutation', 'persistence'].includes(hostMode)) return null;
  return `${source}/${mode}/${hostMode}`;
}

function selectedVariants(variants) {
  const active = new Set(Array.from(variants, variantKey));
  if (active.has(null) || active.size !== variants.length) throw new Error('Invalid report selection');
  return active;
}

const rulingId = /^R-\d+$/;
const fixtureId = /^[a-z0-9-]+\/[a-z0-9-]+\/((?:main|release)\/(?:development|production)\/(?:mutation|persistence))$/;

const count = value => Number.isSafeInteger(value) && value >= 0;
const observation = result => typeof result.accepted === 'boolean' && (!result.accepted || result.finding === undefined) &&
  queuePublications(result.publications) && count(result.observedCalculations);

// LLP 0010 R-158 records the four-operation observations. The allow-list
// checks the exact word, position and variant separately. These projections
// are evidence for those words, not a prediction for an arbitrary queue.
function repeatedProjection(sequence) {
  const [first, second, third, last] = sequence;
  const projection = (values, main, release) => ({ values, main, release });
  if (third === 'repeat-adjust') return projection(['', '2', '23'], 4, 2);
  if (third !== 'yield') return false;
  if ([first, second].some(op => op === 'adjust' || op === 'repeat-adjust')) {
    return projection(['', '4'], 3, 3);
  }
  const label = first === 'deferred-identity' ? '2' : '1';
  if (['adjust', 'urgent-adjust', 'adjust-unless'].includes(last)) return projection(['', label, '4'], 5, 4);
  const identity = last === 'eager' || last === 'deferred-identity';
  return projection(['', label, identity ? label : '4' + label], 6, 4);
}

function matchesRepeatedPublication({ sequence, pinned, replays }) {
  if (sequence.length !== bound) return false;
  const projection = repeatedProjection(sequence);
  return projection && isDeepStrictEqual(pinned, projection.values) &&
    replays.every(r => r.observedCalculations === projection[r.source]);
}

function completeReplays(replays) {
  if (!Array.isArray(replays) || replays.length !== 8) return false;
  const keys = new Set();
  for (const replay of replays) {
    const key = variantKey(replay);
    if (!key || !observation(replay)) return false;
    keys.add(key);
  }
  return keys.size === 8;
}

function repeatedWitness(row, witness) {
  return row.source === 'release' && witness.finding === repeatedPublicationFinding &&
    (witness.sequence.length > bound || matchesRepeatedPublication(witness)) &&
    isDeepStrictEqual(witness.publications, [...witness.pinned, witness.pinned.at(-1)]) &&
    witness.replays.every(replay => replay.accepted &&
      isDeepStrictEqual(replay.publications, replay.source === 'main' ? witness.pinned : witness.publications) &&
      (variantKey(replay) !== variantKey(row) || replay.observedCalculations === witness.observedCalculations));
}

// R-158 is assigned only when the pinned publications differ.
// Minimization preserves the ruling, including for longer failures
// that disappear into a shorter witness at the same position.
function differentialFits(witnesses, different, failures) {
  const differences = witnesses.filter(w => w.pinned !== undefined || w.ruling === 'R-158').length;
  if (!count(different) || different < differences) return false;
  if (failures === undefined) return true;
  if (witnesses.every(w => w.ruling === 'R-158')) return different === failures;
  return failures - different >= witnesses.length - differences;
}

// A direct allowance query can supply only the scoped word, position and
// ruling. If it offers R-158 observations, check the entire witness.
function directQueueEvidence(row) {
  const { counterexamples, words, runs, matched, mismatches, differential, observedCalculations } = row;
  if ([row.bound, words, runs, matched, mismatches, observedCalculations].some(value => value !== undefined && !count(value))) return false;
  if (row.seed !== undefined && row.seed !== seed) return false;
  const witnessedWords = new Set(counterexamples.map(w => JSON.stringify(w.sequence))).size;
  if (words !== undefined && words < witnessedWords) return false;
  // A release comparison counts the same positions as the exploration.
  // Reconcile every available total, even when the runs field is absent.
  const sum = matched !== undefined && mismatches !== undefined ? matched + mismatches : undefined;
  const minimum = (matched ?? 0) + (mismatches ?? counterexamples.length);
  if (!count(minimum) || (words !== undefined && minimum > words * transitionPositions)) return false;
  const total = runs ?? differential?.compared ?? sum;
  // Distinct positions of the same word cannot cover any other word.
  if (words !== undefined && total !== undefined && total - counterexamples.length < words - witnessedWords) return false;
  if (total !== undefined && (!count(total) || (sum !== undefined && sum !== total) ||
      (words !== undefined && total > words * transitionPositions))) return false;
  // A scoped word query need not describe an exploration. Once supplied,
  // the population identifies its bound even if the caller leaves it out.
  const inferred = [bound, 5].find(depth => {
    const coverage = queueCoverage(depth);
    return words === coverage.words || total === coverage.runs;
  });
  const limit = row.bound ?? inferred;
  if (inferred !== undefined && limit !== inferred) return false;
  if (row.samples !== undefined && limit !== 5) return false;
  const coverage = limit === bound || limit === 5 ? queueCoverage(limit) : undefined;
  if (coverage) {
    if ((words !== undefined && words !== coverage.words) || (total !== undefined && total !== coverage.runs)) return false;
    if (limit === bound) {
      if (row.source === 'release' && observedCalculations !== undefined && observedCalculations !== releaseCalculations) return false;
    } else if (row.source === 'release' && [words, runs, matched, mismatches, observedCalculations, differential, row.samples]
      .some(value => value !== undefined)) {
      // The five-operation population also contains unallowlisted failures.
      if (!scheduledObservations(row)) return false;
    }
  }
  if (limit !== undefined && counterexamples.some(w => !Array.isArray(w.sequence) || w.sequence.length > limit)) return false;
  const positions = total ?? coverage?.runs;
  const failures = mismatches ?? (positions !== undefined && matched !== undefined ? positions - matched : undefined);
  const maximal = limit !== undefined && counterexamples.every(w => w.sequence.length === limit);
  // Minimizing deletes operations. Equal-length witnesses cannot absorb
  // another position of a witnessed word. A non-null allocator position
  // must also survive every deletion (LLP 0010 B5).
  let capacity = maximal ? counterexamples.length : Infinity;
  if (words !== undefined && counterexamples.every(w => w.position !== null &&
      Array.isArray(w.sequence) && w.sequence.length === counterexamples[0].sequence.length)) {
    const perWord = new Set(counterexamples.map(w => w.position)).size;
    capacity = Math.min(capacity, counterexamples.length + (words - witnessedWords) * perWord);
  }
  if (positions !== undefined && positions < counterexamples.length) return false;
  if (failures !== undefined) {
    if (failures < counterexamples.length || (positions !== undefined && failures > positions)) return false;
    if (failures > capacity) return false;
  }
  if (differential !== undefined && (row.source !== 'release' || !count(differential?.compared) ||
      differential.compared !== positions || !differentialFits(counterexamples, differential.different, failures) ||
      differential.different > capacity || differential.different > differential.compared)) return false;
  let witnessedCalculations = 0;
  for (const witness of counterexamples) {
    if (witness.ruling !== 'R-158') continue;
    if (failures === undefined && !['accepted', 'publications', 'pinned', 'finding', 'replays', 'observedCalculations']
      .some(field => field in witness)) {
      if (observedCalculations !== undefined) {
        if (!Array.isArray(witness.sequence) || witness.sequence.length !== bound) return false;
        const projection = repeatedProjection(witness.sequence);
        if (!projection) return false;
        witnessedCalculations += projection.release;
      }
      continue;
    }
    if (!observation(witness) || witness.accepted || !queuePublications(witness.pinned) ||
        !Array.isArray(witness.sequence) || !completeReplays(witness.replays) || !repeatedWitness(row, witness)) return false;
    witnessedCalculations += witness.observedCalculations;
  }
  return observedCalculations === undefined || (positions === counterexamples.length
    ? observedCalculations === witnessedCalculations : observedCalculations >= witnessedCalculations);
}

// Measured on the four-operation matrix in LLP 0010. Scheduled runs
// include this prefix and additional adjustment-producing words.
const historicalPin = 'f732f2ad70f3334c7631b4cf7da413b0471521ea';
const releaseCalculations = 468_135;
function mainBuild(mode, sha) {
  return { source: 'main', mode, observation: 'grey-box', sha, releaseChannel: 'experimental',
    patches: ['0001-enable-scheduling-profiler.patch'] };
}

function queueCalculations(row, build, complete) {
  if (!count(row.observedCalculations)) return false;
  if (row.source === 'main' && build.sha === historicalPin) {
    return !complete && isDeepStrictEqual(build, mainBuild(row.mode, historicalPin)) &&
      row.bound === bound && row.runs === queueCoverage(bound).runs && row.observedCalculations === 1_260_180;
  }
  const recorded = row.source === 'main' ? 1_259_416 : releaseCalculations;
  if (row.bound === bound && row.runs === queueCoverage(bound).runs) return row.observedCalculations === recorded;
  if (row.bound <= bound) return true;
  return scheduledObservations(row);
}

function scheduledObservations(row) {
  const main = row.source === 'main';
  const samples = scheduledExamples.map(([key, pin, release, pinCalls, releaseCalls]) => ({
    key, accepted: true, publications: main ? pin : release, observedCalculations: main ? pinCalls : releaseCalls,
  }));
  const coverage = queueCoverage(5);
  if (row.bound !== 5 || row.words !== coverage.words || row.runs !== coverage.runs ||
      row.observedCalculations !== (main ? 23_437_575 : 8_804_705) ||
      !isDeepStrictEqual(row.samples, samples)) return false;
  // All shorter differences are trailing duplicates. None has the same
  // finding as these three longer words, so minimization preserves them.
  return main || scheduledExamples.every(([key, pin, release, pinCalls, calls]) =>
    row.counterexamples.some(w => wordKey(w) === key && w.ruling === undefined &&
      w.finding === 'Publications differ from pinned main' && w.observedCalculations === calls &&
      isDeepStrictEqual(w.pinned, pin) && isDeepStrictEqual(w.publications, release) &&
      w.replays?.every(r => r.accepted && r.observedCalculations === (r.source === 'main' ? pinCalls : calls) &&
        isDeepStrictEqual(r.publications, r.source === 'main' ? pin : release))));
}

function checkGeneratedLeaf(row) {
  const leaf = row.id.split('/')[0];
  const coverage = generatedCoverage(leaf);
  const { ran, invalid, outside, stutter = 0, unwindSuffix = 0, counterexamples } = row;
  if (Object.entries(coverage).some(([field, value]) => !isDeepStrictEqual(row[field], value)) ||
      row.level !== 'MUST' || row.sourceTag !== 'DERIVED' ||
      ![ran, invalid, outside, stutter, unwindSuffix].every(count) || ran === 0 ||
      (leaf !== 'render-phase' && unwindSuffix !== 0) ||
      (!['lanes', 'effects', 'commit-phase'].includes(leaf) && stutter !== 0) ||
      ran + invalid + outside + stutter + unwindSuffix !== coverage.words ||
      !Array.isArray(counterexamples) || row.mismatches !== counterexamples.length ||
      row.status !== (row.mismatches === 0 ? 'PASS' : 'FAIL')) {
    throw new Error(`Invalid generated coverage: ${row.id}`);
  }
}

function checkInventory(checks, { reports, variants, complete, scheduled }, expected) {
  const limit = scheduled ? 5 : bound;
  const coverage = queueCoverage(limit);
  const active = selectedVariants(variants);
  if (!active.size ||
      typeof complete !== 'boolean' || !Array.isArray(expected) || reports.length !== expected.length) {
    throw new Error('Invalid report selection');
  }
  const seen = new Set();
  const builds = new Set();
  const grading = expected[0]?.grading;
  if (grading !== 'strict' && (complete || grading !== 'standard')) throw new Error('Invalid report grading');
  const fields = ['id', 'source', 'mode', 'hostMode', 'level', 'sourceTag', 'version', 'seed', 'bound', 'words', 'runs'];
  let index = 0;
  for (const [i, report] of reports.entries()) {
    const { build, checks: rows } = report;
    const wanted = expected[i];
    const lane = `${build.source}/${build.mode}`;
    if (builds.has(lane) || !isDeepStrictEqual(build, wanted.build) ||
        report.projection !== wanted.projection ||
        (report.projection !== undefined && (complete || report.projection !== 'drained')) ||
        report.grading !== grading || wanted.grading !== grading) {
      throw new Error(`Unexpected report identity: ${lane}`);
    }
    builds.add(lane);
    if (!Array.isArray(rows) || !rows.length || rows.length !== wanted.checks.length) {
      throw new Error(`Wrong check count: ${lane}`);
    }
    for (const [j, row] of rows.entries()) {
      const key = variantKey(row);
      if (checks[index++] !== row || seen.has(row.id) || !active.has(key) || !['MUST', 'INFO'].includes(row.level) ||
          row.source !== build.source || row.mode !== build.mode || !row.id.endsWith('/' + key) ||
          fields.some(field => row[field] !== wanted.checks[j][field])) {
        throw new Error(`Unexpected check identity: ${row.id}`);
      }
      if (!['PASS', 'FAIL', 'SKIP'].includes(row.status) && !(row.status === 'INFO' && row.level === 'INFO')) {
        throw new Error(`Invalid check status: ${row.id}`);
      }
      if (row.id.startsWith('update-queue/generated/')) {
        const words = row.counterexamples.map(witnessKey);
        const { differential } = row;
        if ((complete && scheduled && !matchesScheduledPair(row)) ||
            (complete && (row.bound !== limit || row.seed !== seed || row.sourceTag !== 'DERIVED' ||
              row.level !== 'MUST' || row.words !== coverage.words || row.runs !== coverage.runs)) ||
            !count(row.matched) || !count(row.mismatches) || !queueCalculations(row, build, complete) ||
            (row.source === 'main' && differential !== undefined) ||
            (row.counterexamples.every(w => w.sequence.length === row.bound) && row.mismatches !== words.length) ||
            row.mismatches < words.length ||
            (row.source === 'release' && (!differential || differential.compared !== row.runs ||
              !differentialFits(row.counterexamples, differential.different, row.mismatches))) ||
            row.matched + row.mismatches !== row.runs || new Set(words).size !== words.length ||
            row.status !== (row.mismatches === 0 ? 'PASS' : 'FAIL') ||
            (words.length === 0) !== (row.mismatches === 0)) {
          throw new Error(`Invalid generated result: ${row.id}`);
        }
        for (const witness of row.counterexamples) {
          const { replays } = witness;
          if (!observation(witness) || witness.accepted || witness.sequence.length > row.bound ||
              ![...positionsFor(witness.sequence)].some(input => input.position === witness.position) ||
              ((witness.ruling === 'R-158' || witness.pinned !== undefined) && !queuePublications(witness.pinned))) {
            throw new Error(`Invalid generated witness: ${row.id}`);
          }
          if (!completeReplays(replays)) throw new Error(`Incomplete generated replay: ${row.id}`);
          if (witness.ruling === 'R-158' && !repeatedWitness(row, witness)) {
            throw new Error(`Inconsistent generated R-158 replay: ${row.id}`);
          }
        }
      } else if (!complete && row.id.startsWith('update-queue/') && row.status === 'PASS') {
        checkQueuePass(row, report.projection);
      } else if (row.id.includes('/generated/')) {
        checkGeneratedLeaf(row);
      }
      if (!complete && row.status === 'PASS' && !validPassDiagnostics(row)) {
        throw new Error('Invalid pass diagnostics: ' + row.id);
      }
      // Queue comparisons have their own projection and count rules above.
      // Empty roots take the version from the plan, including custom adapters.
      if (!complete && (row.id.startsWith('dom-events/') || (row.status === 'PASS' &&
          !row.id.startsWith('update-queue/') && !row.id.startsWith('empty-root/')))) {
        checkStrictEvidence([row]);
      }
      if (!complete && row.status === 'PASS' && row.observed !== undefined && !build.adapter) {
        const historical = build.source === 'main' && build.sha === historicalPin;
        const digest = (historical ? retained['historical/' + row.id] : undefined) ?? retained['observed/' + row.id];
        if (digest !== observationDigest(row.observed)) throw new Error('Changed retained observations: ' + row.id);
      }
      seen.add(row.id);
    }
  }
  if (index !== checks.length || !isDeepStrictEqual(active, new Set(checks.map(variantKey)))) {
    throw new Error('Report coverage does not match selection');
  }
  if (!complete) return;
  for (const variant of variants) {
    for (const id of completeCheckIds(variant, pin)) {
      if (!seen.delete(id)) throw new Error(`Incomplete strict report: ${id}`);
    }
  }
  if (seen.size) throw new Error(`Unknown strict check: ${seen.values().next().value}`);
  checkStrictEvidence(checks);
  for (const [key, digest] of Object.entries(retainedDigests(checks, scheduled))) {
    if (retained[key] !== digest) throw new Error('Changed retained observations: ' + key);
  }
  for (const { build } of reports) {
    const { source, mode } = build;
    const identity = source === 'main'
      ? mainBuild(mode, pin)
      : { source, mode, observation: 'black-box', release };
    if (!isDeepStrictEqual(build, identity)) throw new Error(`Unexpected strict report build: ${source}/${mode}`);
  }
}

function scheduleInventoryErrors(checks, active) {
  const ids = [...fixtures, ...claimedOrdinaryFixtures].map(fixture => fixture.id);
  ids.push('generated');
  if (new Set(ids).size !== ids.length) throw new Error('Duplicate root-schedule fixture');
  const missing = new Set();
  for (const variant of active) {
    for (const id of ids) missing.add(`root-schedule/${id}/${variant}`);
  }
  const errors = [];
  for (const row of checks) {
    if (!row.id.startsWith('root-schedule/')) continue;
    if (!missing.delete(row.id) || !row.id.endsWith('/' + variantKey(row)) || row.level !== 'MUST' ||
        !['PASS', 'FAIL', 'SKIP'].includes(row.status)) errors.push('invalid/' + row.id);
  }
  return errors.concat([...missing].map(id => 'missing/' + id));
}

export async function evaluateGate(checks, options, expected) {
  if (arguments.length >= 3) checkInventory(checks, options, expected);
  const path = 'conformance/allowed.public.json';
  const allowed = JSON.parse(await readFile(new URL(path, root), 'utf8'));
  const rulings = new Map();
  const docs = loadLLPs(fileURLToPath(root), rulings);
  const citations = new Set(rulings.keys());
  for (const [id, anchor, citation] of [
    ['0130', 'b8', flightCitations.surplus],
    ['0138', 'b6', flightCitations.latePipe],
  ]) {
    if (citation !== id + '#' + anchor || !docs.get(id)?.rules.has(anchor) || citations.has(citation)) {
      throw new Error('Missing or duplicate Flight authority for ' + citation);
    }
    citations.add(citation);
  }
  return evaluateAllowList(checks, allowed, citations, options);
}

function witnessKey(witness) {
  const { position, sequence } = witness ?? {};
  const validPosition = position === null || (Number.isInteger(position) && position >= 0 && position < transitionPositions);
  if (!validPosition ||
      !Array.isArray(sequence) || ![...sequence].every((operation) => alphabet.includes(operation))) {
    throw new Error('Invalid minimized generated witness');
  }
  return wordKey(witness);
}

// Proof links are annotations added by the CLI after adjudication.
function gradingRows(checks) {
  return checks.map(({ proof: _proof, ...row }) => row);
}

export function failAdjudicationFor(unexpected, checks, unused) {
  if (!Array.isArray(unexpected) || !Array.isArray(checks)) return null;
  const record = failAdjudications.get(unexpected);
  if (!record) return null;
  // An in-process result that has changed cannot fall back to the
  // ID-only interpretation used for externally assembled summaries.
  if (!isDeepStrictEqual(record.checks, gradingRows(checks)) ||
      !isDeepStrictEqual(record.unexpected, unexpected) ||
      (unused !== undefined && !isDeepStrictEqual(record.unused, unused))) {
    throw new Error('Conformance evidence changed after grading');
  }
  return {
    allowedFailIndices: new Set(record.allowedFailIndices),
    unexpectedFailIndices: new Set(record.unexpectedFailIndices),
  };
}

function matchesFailureIdentity(check) {
  const lane = fixtureId.exec(check.id)?.[1];
  if (!lane) return false;
  if (check.id.startsWith('update-queue/generated/')) return lane === variantKey(check);
  // A fixture ID alone identifies a configuration in the allowance API.
  // Explicit fields, if supplied, must still describe that configuration.
  const [source, mode, hostMode] = lane.split('/');
  return (check.source === undefined || check.source === source) &&
    (check.mode === undefined || check.mode === mode) &&
    (check.hostMode === undefined || check.hostMode === hostMode);
}

export function evaluateAllowList(checks, allowed, citations, { variants, complete = false, scheduled, hasEntry, reports, ignoreUnused = false } = {}) {
  const exceptions = new Map();
  const used = new Set();
  const active = variants === undefined ? undefined : selectedVariants(variants);
  if (!Array.isArray(allowed)) throw new Error('Expected an allow-list array');
  const malformed = [];
  for (const { id, reason, citation, scope, finding } of allowed) {
    if (typeof id !== 'string' || !id.trim() || exceptions.has(id) ||
        typeof reason !== 'string' || !reason.trim() || !citations.has(citation) ||
        (finding !== undefined && (!fixtureId.test(id) || typeof finding !== 'string' || !finding.trim()))) {
      throw new Error(`Invalid allow-list entry for ${id}`);
    }
    if (!rulingId.test(id) && !fixtureId.test(id)) {
      if (complete) malformed.push(`malformed-allow-list/${id}`);
      continue;
    }
    const scopes = new Map();
    if (rulingId.test(id)) {
      if (id === 'R-093' || id === 'R-096') throw new Error(`${id} requires an exact Flight fixture`);
      if (id !== citation || !Array.isArray(scope) || !scope.length) {
        throw new Error(`Generated class ${id} requires a scoped list of minimized witnesses`);
      }
      for (const profile of scope) {
        const variant = variantKey(profile);
        if (!variant || scopes.has(variant) ||
            !Array.isArray(profile.witnesses) || !profile.witnesses.length) {
          throw new Error(`Invalid generated scope for ${id}: ${variant}`);
        }
        const witnesses = new Set(profile.witnesses.map(witnessKey));
        if (witnesses.size !== profile.witnesses.length) throw new Error(`Duplicate generated witness for ${id}`);
        scopes.set(variant, witnesses);
      }
    }
    exceptions.set(id, { citation, scopes, finding });
  }

  const unexpected = [...malformed];
  if (complete && active && reports) {
    const scheduleErrors = scheduleInventoryErrors(checks, active);
    unexpected.push(...scheduleErrors);
    // Scheduled runs and report refreshes have no saved plan to compare.
    // Check their own structure and generated witness arithmetic as well.
    if (!scheduleErrors.length) {
      try {
        checkInventory(checks, { reports, variants, complete, scheduled }, reports);
      } catch (error) {
        unexpected.push('invalid-report/' + error.message);
      }
    }
  }
  const unused = [];
  const allowedFailIndices = new Set();
  const unexpectedFailIndices = new Set();
  for (const [index, check] of checks.entries()) {
    const { id, status, ruling, counterexamples } = check;
    if (status === 'SKIP') {
      if (!permitsSkip(check, hasEntry)) unexpected.push(id);
      continue;
    }
    if (status !== 'FAIL') {
      if (missingGesture(check, hasEntry) && !unexpected.includes('invalid/' + id)) unexpected.push(id);
      continue;
    }
    if (!matchesFailureIdentity(check) || !validFailureDiagnostics(check) ||
        (id.startsWith('update-queue/generated/') && !directQueueEvidence(check))) {
      unexpected.push(id);
      unexpectedFailIndices.add(index);
      continue;
    }
    if (id.startsWith('update-queue/generated/')) {
      const variant = variantKey(check);
      const seen = new Set();
      const unmatched = counterexamples.filter((witness) => {
        const entry = exceptions.get(witness.ruling);
        const key = witnessKey(witness);
        if (seen.has(key) || !entry?.scopes.get(variant)?.has(key)) return true;
        seen.add(key);
        used.add(`${witness.ruling}:${variant}:${key}`);
        return false;
      });
      if (unmatched.length) {
        unexpected.push(id);
        unexpectedFailIndices.add(index);
      } else {
        allowedFailIndices.add(index);
      }
    } else {
      const entry = exceptions.get(id);
      const surplus = id === rejectingRepeatableId || entry?.citation === flightCitations.surplus;
      const latePipe = id === latePipeOwedItemId || entry?.citation === flightCitations.latePipe;
      const collectionAlias = isCollectionAliasId(id) || entry?.citation === 'R-093';
      const nativeConstructorAlias = id === nativeConstructorAliasId || entry?.citation === 'R-096' || ruling === 'R-096';
      if (!entry || ((rulingId.test(entry.citation) || entry.finding !== undefined) && entry.citation !== ruling) ||
          (entry.citation === 'R-002' && (!id.startsWith(adjustmentCheck + '/') || !matchesRetentionFailure(check) ||
            reports?.some(report => report.projection && report.checks.some(row => row.id === id)))) ||
          (entry.finding !== undefined && entry.finding !== check.finding) ||
          (surplus && (entry.citation !== flightCitations.surplus || !matchesRejectingRepeatableFailure(check, reports))) ||
          (latePipe && (entry.citation !== flightCitations.latePipe || !matchesLatePipeOwedItemFailure(check, reports))) ||
          (collectionAlias && (entry.citation !== 'R-093' || !matchesCollectionAliasFailure(check, reports))) ||
          (nativeConstructorAlias && (entry.citation !== 'R-096' || entry.finding !== check.finding ||
            !matchesNativeConstructorAliasFailure(check, reports)))) {
        unexpected.push(id);
        unexpectedFailIndices.add(index);
      } else {
        used.add(id);
        allowedFailIndices.add(index);
      }
    }
  }

  if (active && !ignoreUnused) {
    for (const [id, {scopes}] of exceptions) {
      if (scopes.size) {
        for (const [variant, witnesses] of scopes) {
          if (!active.has(variant)) continue;
          const generated = checks.some((check) => check.id?.startsWith('update-queue/generated/') &&
            variantKey(check) === variant);
          if (!complete && !generated) continue;
          for (const key of witnesses) {
            const scoped = `${id}:${variant}:${key}`;
            if (!used.has(scoped)) unused.push(scoped);
          }
        }
      } else if ((checks.some((check) => check.id === id) ||
          (complete && active.has(id.match(fixtureId)?.[1]))) && !used.has(id)) {
        unused.push(id);
      }
    }
  }
  failAdjudications.set(unexpected, {
    checks: structuredClone(gradingRows(checks)),
    unused: [...unused],
    unexpected: [...unexpected],
    allowedFailIndices,
    unexpectedFailIndices,
  });
  return { unexpected, unused };
}
