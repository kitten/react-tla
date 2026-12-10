// Standalone tla-ts 0.0.20 audit. Run with TLA_TS=<installed package dir>.
// --handoff checks the two-run guard and frames instead of the one-run interface.
// --parse-value checks the conditional parsed-value step induction.
// --parse-phase checks its composition through both parse ends.
// --commit-phase checks the one-flag bridge and the second P1237 edge.
// --committed-pair checks the two-run post-commit frame.
// --post-parse checks the one-run committed-root frame.
// --import-key checks conditional import provenance and its paired read.
// --paired-allocated-read checks the retained-allocation handoff to paired reads.
// --allocated-read checks live allocation provenance and the single-run read.
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const wire = join(here, '../../../tree/l4/flight-wire');
const args = process.argv.slice(2);
const modes = ['--handoff', '--import-key', '--parse-value', '--parse-phase',
  '--allocated-read', '--paired-allocated-read', '--post-parse', '--committed-pair', '--commit-phase'];
const mode = modes.includes(args[0]) ? args.shift() : undefined;
const parseValue = mode === '--parse-value';
const parsePhase = mode === '--parse-phase';
const commitPhase = mode === '--commit-phase';
const committedPair = mode === '--committed-pair';
const postParse = mode === '--post-parse';
const handoff = mode === '--handoff';
const importKey = mode === '--import-key';
const allocatedRead = mode === '--allocated-read';
const paired = mode === '--paired-allocated-read';
const pairedProof = 'RootAllocatedRead';
const tla = args.shift() ?? process.env.TLA_TS;
if (!tla || JSON.parse(readFileSync(join(tla, 'package.json'), 'utf8')).version !== '0.0.20') {
  throw new Error('Supply an installed tla-ts 0.0.20 package directory');
}
const cli = resolve(tla, 'dist/cli.js');
const decode = 'FlightScalarDecodeCompose';
const proof = 'RootFieldWrite';
const release = 'ReleaseValue';
const live = ['FlightScalarRunWake', 'FlightScalarIndependence', 'FlightScalarSchedule',
  'FlightScalarCallerCompose', 'FlightSymbolReserveRefine', decode, 'FlightRefRelease'];
const handoffProof = 'RootFieldHandoff';
const handoffDeps = ['RootAccount', 'RootRow', 'RootListProj'];
const importProofs = ['ImportKeyRead', 'RootImportKey'];
const allocated = 'ImportAllocatedRead';
const phase = 'RootParsePhase';
const committed = 'RootCommittedPair';
const bridge = 'RootCommitPhase';
const modules = commitPhase ? [bridge] : committedPair ? [committed] : postParse ? ['RootRow'] : paired ? ['RootAuthoredAllocation', 'RootLiveAllocation', pairedProof] : allocatedRead
  ? ['ImportAllocation', 'ImportQueueAllocation', 'ImportKeyRead', allocated]
  : parsePhase ? [phase] : parseValue ? ['RootParseValue'] : importKey ? importProofs : handoff ? [handoffProof] : [release, proof];
const staged = commitPhase
  ? [...handoffDeps, handoffProof, release, proof, 'RootAsyncValue', 'RootParseValue', phase, committed, bridge]
  : committedPair ? [...handoffDeps, release, proof, 'RootAsyncValue', committed] : postParse ? [...handoffDeps, release, proof] : (allocatedRead || paired)
  ? ['RootAccount', 'RootRow', 'IdpRootAccount', 'IdpClient', 'IdpProducer', 'IdpProvenance',
    'ImportAllocation', 'ImportQueueHead', 'ImportQueueAllocation', release,
    'ReleaseValueRun', 'ImportKeyRead', proof, allocated,
    ...(paired ? ['RootListProj', handoffProof, 'RootAuthoredAllocation', 'RootAsyncValue',
      'RootParseValue', phase, 'RootCapture', 'RootRowLive', 'RootTokenProvenance', 'RootLiveAllocation', pairedProof] : [])]
  : parseValue || parsePhase
  ? [...handoffDeps, handoffProof, release, proof, 'RootAsyncValue', 'RootParseValue',
    ...(parsePhase ? [phase] : [])]
  : importKey
  ? [...handoffDeps, handoffProof, release, proof, 'ReleaseValueRun', 'IdpRootAccount',
    'IdpClient', 'IdpProducer', 'IdpProvenance', ...importProofs]
  : handoff ? [...handoffDeps, handoffProof, release, proof] : [release, proof];
const controls = commitPhase ? [
  { name: 'first-flag-without-local-premises', file: bridge, module: bridge, theorem: 'BgFlagStep',
    find: "  ASSUME LP, PInv, B!Committed, [PNext]_pv", replace: "  ASSUME PInv, B!Committed, [PNext]_pv" },
  { name: 'second-end-without-phase', file: bridge, module: bridge, theorem: 'CarryExit',
    find: '  ASSUME LP, PInv, [PNext]_pv, PhaseBridge,', replace: '  ASSUME LP, PInv, [PNext]_pv,' },
] : committedPair ? [
  { name: 'follower-alone-done-return', file: 'RootListProj', module: committed, theorem: 'SmallReturnJoint',
    find: '  \\/ sdpc = "wake" /\\ srpc # "done"\nJOK', replace: '  \\/ sdpc = "wake"\nJOK' },
  { name: 'frame-with-done-return', file: committed, module: committed, theorem: 'NoReturnValue',
    find: '[PNext]_pv, VA, ~BgReturn\n', replace: '[PNext]_pv, VA\n' },
] : paired ? [
  { name: 'authored-without-row-origin', file: 'RootAuthoredAllocation', module: 'RootAuthoredAllocation',
    theorem: 'CapturedReadBinding', find: 'ReadOrigin == \\E r : prow = EncRowH(r) /\\ AuthoredRow(r,pi)',
    replace: 'ReadOrigin == \\E r : AuthoredRow(r,pi)' },
  { name: 'authored-without-kept-source-relation', file: pairedProof, module: pairedProof,
    theorem: 'PairedAuthoredAllocation', find: 'SA!InitGuard, KeptSources, ReadSources',
    replace: 'SA!InitGuard, ReadSources' },
  { name: 'authored-without-follower-source', file: pairedProof, module: pairedProof,
    theorem: 'PairedAuthoredAllocation', find: 'SA!InitGuard, KeptSources, ReadSources',
    replace: 'SA!InitGuard, KeptSources, BA!SourcePair(BA!A!Order[bpi], BA!FieldId)' },
  { name: 'without-follower-allocation', file: pairedProof, module: pairedProof,
    theorem: 'PairedFixedRead', find: ' /\\ SA!HasPair(sg[i],vr[k])', replace: '' },
  { name: 'without-text-renaming', file: pairedProof, module: pairedProof,
    theorem: 'PairedFixedRead', find: 'SA!HasPair(sg[i],vr[k])', replace: 'SA!HasPair(sg[i],k)' },
] : postParse ? [
  { name: 'read-restarts-blocked-root', file: decode, module: 'RootRow', theorem: 'CommittedClient',
    find: 'ELSE IF cs[rid] = "resolved"\n           THEN cpc\' = "P1344"',
    replace: 'ELSE IF cs[rid] \\in {"resolved", "blocked"}\n           THEN cpc\' = "P1344"' },
  { name: 'regular-advances-blocked-root', file: decode, module: 'RootRow', theorem: 'CommittedClient',
    find: 'cpc = "D1019" /\\ cs[rid] = "pending"',
    replace: 'cpc = "D1019" /\\ cs[rid] \\in {"pending", "blocked"}' },
] : allocatedRead ? [
  { name: 'delivery-without-queue-provenance', file: allocated, module: allocated,
    theorem: 'DeliveredPair', find: 'HI, QueueAllocation, Delivered(i)',
    replace: 'HI, StartMatch, Delivered(i)' },
  { name: 'installed-without-allocation-persistence', file: allocated, module: allocated,
    theorem: 'AllocatedKeyStep', find: "[Next]_vars, Allocation \\subseteq Allocation'",
    replace: '[Next]_vars' },
  { name: 'read-without-chunk-identity', file: allocated, module: allocated,
    theorem: 'FixedKeyWrite', find: 'ClientStep, dpc = "P2821", FieldId = i',
    replace: 'ClientStep, dpc = "P2821"' },
] : parsePhase ? [
  { name: 'phase-without-paired-read', file: phase, module: phase, theorem: 'ParsePhaseStep',
    find: 'Sm!RvVI, [PNext]_pv, PairedRead\n', replace: 'Sm!RvVI, [PNext]_pv\n' },
  { name: 'phase-spec-without-lp', file: phase, module: phase, theorem: 'ParsePhaseSpec',
    find: 'PROVE PSpec /\\ []LP /\\', replace: 'PROVE PSpec /\\' },
] : parseValue ? [
  { name: 'paired-write-without-key-read', file: 'RootParseValue', module: 'RootParseValue',
    theorem: 'SymbolStep', find: 'bdpc = "P2821", KeyRead,',
    replace: 'bdpc = "P2821",' },
  { name: 'removed-write-may-touch-kept', file: 'RootParseValue', module: 'RootParseValue',
    theorem: 'SkipValue', find: 'NEW n \\in Nat \\ kept,',
    replace: 'NEW n \\in Nat,' },
] : importKey ? [
  { name: 'import-entry-uses-id', file: 'FlightScalarRunWake', module: 'ImportKeyRead', theorem: 'KeyEntry',
    find: 'D!SymRowJ(Head(iq).key)', replace: 'D!SymRowJ(drid)' },
  { name: 'import-wake-uses-id', file: 'FlightScalarRunWake', module: release, theorem: 'RvRet',
    find: 'LET c == prow[1][2][2]', replace: 'LET c == drid' },
  { name: 'import-field-init-uses-id', file: decode, module: release, theorem: 'RvKeyP2695',
    find: 'SymV(crow[i][1][2][2])', replace: 'SymV(i)' },
  { name: 'import-read-no-key-identity', file: 'RootImportKey', module: 'RootImportKey',
    theorem: 'PairedImportRead', find: 'sh.key = bh.key, vr[bh.key] = bh.key,', replace: 'sh.key = bh.key,' },
] : handoff ? [
  { name: 'projected-class-not-exact', file: handoffProof, module: handoffProof, theorem: 'PairedWriteGuard',
    find: 'PInv, Joint, bdpc = "P2821", SmallInit', replace: 'PInv, Joint, bdpc = "P2821"' },
  { name: 'producer-may-lose-active-status', file: 'RootListProj', module: handoffProof, theorem: 'InterveningFrame',
    find: 'SProd == Sm!Producer /\\ UNCHANGED B!vars',
    replace: 'SProd == (Sm!Producer \\/ (UNCHANGED <<sdpc, sprow, spi>> /\\ scs\' = [i \\in Ids |-> "resolved"])) /\\ UNCHANGED B!vars' },
  // The product cites FieldStep. Mutate its live dependency and check FieldStep itself.
  { name: 'live-follower-skips-init', file: decode, module: 'RootRow', theorem: 'FieldStep',
    find: "cs' = [cs EXCEPT ![i] = \"init\"] /\\ crow' = [crow EXCEPT ![i] = <<>>]",
    replace: "cs' = cs /\\ crow' = [crow EXCEPT ![i] = <<>>]" },
] : [
  { name: 'resolved-not-initialized', file: decode, module: proof, theorem: 'InitAfter2695',
    find: 'cs\' = [cs EXCEPT ![i] = "init"] /\\ crow\' = [crow EXCEPT ![i] = <<>>]',
    replace: 'cs\' = cs /\\ crow\' = [crow EXCEPT ![i] = <<>>]' },
  { name: 'pending-enters-write', file: decode, module: proof, theorem: 'InitAfter2695',
    find: '[] cs[i] = "pending" -> cpc\' = "P2357"',
    replace: '[] cs[i] = "pending" -> cpc\' = "P2821"' },
  { name: 'class-compares-exact-status', file: proof, module: proof, theorem: 'ClassDoesNotGiveInit',
    find: 'StatusClass(x) == IF x = "init" THEN "resolved" ELSE x', replace: 'StatusClass(x) == x' },
  { name: 'frame-without-status', file: proof, module: proof, theorem: 'InitFrame',
    find: ',\n         dpc = "P2821" => cs\'[FieldId] = cs[FieldId]', replace: '' },
  { name: 'write-without-exact-init', file: proof, module: proof, theorem: 'KeptFieldWrite',
    find: 'dpc = "P2821", InitGuard, RvVI', replace: 'dpc = "P2821", RvVI' },
  // Check the boundary that reads the live action, not its unchanged downstream lemma.
  { name: 'p2821-writes-first-slot', file: decode, module: release, theorem: 'RvP2821',
    find: 'pv\' = [pv EXCEPT ![pi] = cval[prow[pi][2][2]]]',
    replace: 'pv\' = [pv EXCEPT ![1] = cval[prow[pi][2][2]]]' },
];

const scratch = mkdtempSync(join(tmpdir(), 'root-field-write-'));
const deadline = Date.now() + 600_000;
function run(dir, args) {
  if (Date.now() >= deadline) throw new Error('Audit exceeded 600 s');
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--stack-size=30000', cli, 'tlapm', '--threads', '4', ...args], {
      cwd: dir, env: { ...process.env, TLAPM_CACHE_DIR: join(dir, '.tlacache') }, detached: true,
    });
    let output = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try { process.kill(-child.pid, 'SIGKILL'); } catch {}
    }, Math.min(140_000, deadline - Date.now()));
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('error', reject);
    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) reject(new Error(`Timed out checking ${args.join(' ')}`));
      else resolve({ code, output });
    });
  });
}

function range(source, name) {
  const headers = [...source.matchAll(/^(?:LEMMA|THEOREM) (\w+) ==/gm)];
  const index = headers.findIndex((match) => match[1] === name);
  if (index < 0) throw new Error(`No theorem ${name}`);
  const line = (offset) => source.slice(0, offset).split('\n').length;
  return [line(headers[index].index), line(headers[index + 1]?.index ?? source.length) - 1];
}

function obligationStatuses(output) {
  const proved = new Set();
  const failed = [];
  for (const [, block] of output.matchAll(/@!!BEGIN\n([\s\S]*?)@!!END/g)) {
    if (!block.includes('@!!type:obligation\n')) continue;
    const id = /@!!id:(\d+)/.exec(block)?.[1];
    const line = Number(/@!!loc:(\d+)/.exec(block)?.[1]);
    const status = /@!!status:([a-z ]+)/.exec(block)?.[1];
    if (status === 'proved' || status === 'trivial') proved.add(id);
    if (status === 'failed') failed.push({ id, line });
  }
  return { proved, failed: failed.filter(({ id }) => !proved.has(id)) };
}

function failedLines(output, start, end) {
  const { failed } = obligationStatuses(output);
  return [...new Set(failed.map(({ line }) => line).filter((line) => line >= start && line <= end))];
}

try {
  const base = join(scratch, 'base');
  mkdirSync(base);
  for (const [dir, names] of [[wire, live], [here, staged]]) {
    for (const name of names) cpSync(join(dir, `${name}.tla`), join(base, `${name}.tla`));
  }
  for (const module of modules) {
    const started = Date.now();
    const targeted = postParse && module === 'RootRow';
    const file = `${module}.tla`;
    const source = readFileSync(join(base, file), 'utf8');
    const result = await run(base, [...(targeted
      ? ['--toolbox', String(range(source, 'CommitSeeds')[0]), String(source.split('\n').length)]
      : allocatedRead || paired || postParse || committedPair || commitPhase ? ['--toolbox', '0', '0'] : []), file]);
    const summary = targeted ? { code: 0, output: '' } : await run(base, ['--summary', file]);
    let proved, count;
    if (allocatedRead || paired || postParse || committedPair || commitPhase) {
      // The 0.0.20 summary can overcount PICK. Use the actual toolbox total.
      const statuses = obligationStatuses(result.output);
      proved = statuses.proved.size && !statuses.failed.length && String(statuses.proved.size);
      count = /@!!type:obligationsnumber\n@!!count:(\d+)/.exec(result.output)?.[1];
    } else {
      proved = /\[INFO\]: All (\d+) obligations? proved\./.exec(result.output)?.[1];
      count = /obligations_count = (\d+)/.exec(summary.output)?.[1];
    }
    const gaps = /(?:missing|omitted)_proofs_count = [1-9]/.test(summary.output);
    if (result.code !== 0 || summary.code !== 0 || !proved || proved !== count || gaps) {
      throw new Error(`FAIL ${module}\n${result.output}\n${summary.output}`);
    }
    console.log(`PASS ${module}${targeted ? ' (post-commit range)' : ''}: ${proved} obligations, ${((Date.now() - started) / 1000).toFixed(1)} s`);
  }
  const selected = args;
  if (selected.some((name) => !controls.some((control) => control.name === name))) {
    throw new Error('Unknown control');
  }
  for (const { name, file, module, theorem, find, replace } of controls) {
    if (selected.length && !selected.includes(name)) continue;
    const started = Date.now();
    const dir = join(scratch, name);
    cpSync(base, dir, { recursive: true, filter: (path) => !path.endsWith('/.tlacache') });
    const target = join(dir, `${file}.tla`);
    const source = readFileSync(target, 'utf8');
    if (source.split(find).length !== 2) throw new Error(`${name}: expected one source match`);
    writeFileSync(target, source.replace(find, () => replace));
    const moduleFile = `${module}.tla`;
    const [start, end] = range(readFileSync(join(dir, moduleFile), 'utf8'), theorem);
    const { output } = await run(dir, ['--toolbox', String(start), String(end), moduleFile]);
    const lines = failedLines(output, start, end);
    if (!lines.length) throw new Error(`FAIL ${name}: no failed ${theorem} obligation\n${output}`);
    console.log(`PASS ${name}: ${theorem} failed at ${lines.join(', ')}, ${((Date.now() - started) / 1000).toFixed(1)} s`);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
