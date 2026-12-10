// Checks K4 cut admission, root close, delivery and active-slot lemmas
// with tla-ts 0.0.20, the TLC probes of WireCutMC, and negative controls.
// WireProj, WireAlign and WireMatch are checked by wire-proj.mjs. A proof
// passes when tlapm proves every obligation (see prove). A probe passes when the named
// invariant is violated. Each control edits one file once and must leave
// an obligation of the named theorem unproved. Each command runs in its
// own process group, killed at --limit seconds.
//
//   node wire-cut.mjs [--tla <tla-ts dir>] [--jobs N] [--limit S] [--only name]
//
// --tla defaults to $TLA_TS, then to the tla-ts package of the repo.
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values: options } = parseArgs({
  options: {
    tla: { type: 'string' },
    jobs: { type: 'string', default: '4' },
    limit: { type: 'string', default: '170' },
    only: { type: 'string', multiple: true, default: [] },
  },
});
const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '../../..');
const tla = options.tla ?? process.env.TLA_TS
  ?? dirname(createRequire(join(repo, 'package.json')).resolve('tla-ts/package.json'));
const cli = join(tla, 'dist/cli.js');
const version = JSON.parse(readFileSync(join(tla, 'package.json'), 'utf8')).version;
if (version !== '0.0.20') throw new Error(`tla-ts ${version}; expected 0.0.20`);
const jobs = Number(options.jobs);
const limit = Number(options.limit);
if (!Number.isInteger(jobs) || jobs < 1) throw new Error('--jobs takes a positive integer');
if (!(limit > 0)) throw new Error('--limit takes a positive number of seconds');

const live = ['FlightScalarRunWake', 'FlightScalarIndependence', 'FlightScalarSchedule',
  'FlightScalarCallerCompose', 'FlightSymbolReserveRefine', 'FlightScalarDecodeCompose',
  'FlightRefRelease'].map((name) => join(repo, 'tree/l4/flight-wire', `${name}.tla`));
const own = ['WireProjDef.tla', 'WireProj.tla', 'WireAlign.tla', 'WireMatch.tla', 'WakeKeys.tla', 'WireCount.tla',
  'WireCut.tla', 'WireCutOwe.tla', 'WireFlushFollow.tla', 'WireFlushSuccessor.tla', 'WireFlushEntry.tla', 'FlushEntryGuards.tla', 'FlowEntryStep.tla',
  'RetryEntryStep.tla', 'WireRetryEntry.tla', 'RetryExitStep.tla', 'WireRetryExit.tla', 'ImportFlushLatch.tla', 'WireCutMC.tla', 'WireCutMC.cfg',
  'RootCloseProj.tla', 'RootCloseCount.tla', 'RootCloseSync.tla', 'RootCallerPending.tla', 'RootPendingRun.tla', 'RootClosePair.tla', 'DeliveryDebt.tla', 'RootDeliveryProj.tla',
  'IdpProvenance.tla', 'IdpProducer.tla', 'IdpClient.tla', 'ImportAllocation.tla', 'ImportQueueHead.tla', 'ImportQueueAllocation.tla'].map((name) => join(here, name));
const modules = ['WireCount', 'WireCut', 'WireCutOwe', 'WireFlushFollow', 'WireFlushSuccessor', 'WireFlushEntry', 'FlushEntryGuards',
  'FlowEntryStep', 'RetryEntryStep', 'WireRetryEntry', 'RetryExitStep', 'WireRetryExit', 'ImportFlushLatch', 'RootCloseCount', 'RootCloseProj', 'RootCallerPending', 'RootPendingRun', 'RootClosePair',
  'DeliveryDebt', 'RootDeliveryProj', 'ImportAllocation', 'ImportQueueHead', 'ImportQueueAllocation'];
// WireAlign is normally checked by wire-proj.mjs. Allow a capped standalone check.
if (options.only.includes('WireAlign')) modules.push('WireAlign');

// Positive reachability probes on one live H run.
const probes = [
  { name: 'probe-k4-cut', spec: 'WireCutMC', cfg: 'WireCutMC.cfg', probe: 'NoK4Cut' },
  { name: 'probe-cut-write', spec: 'WireCutMC', cfg: 'WireCutMC.cfg', probe: 'NoCutWrite' },
];

// Proof controls: the generic count, the cut and owe predicates, the
// witness premise and three live texts.
const controls = [
  { name: 'flush-successor-no-dequeue', file: 'WireFlushSuccessor.tla', module: 'WireFlushSuccessor',
    theorem: 'FlushImpEquations', find: "simp' = Tail(simp)", replace: "simp' = simp" },
  { name: 'flush-successor-no-skip', file: 'WireFlushSuccessor.tla', module: 'WireFlushSuccessor',
    theorem: 'FlushImpEquations', find: 'IF keep THEN sskip ELSE {Tail(simp)[k].id : k \\in DOMAIN Tail(simp)}',
    replace: 'sskip' },
  { name: 'flush-successor-no-iq-append', file: 'WireFlushSuccessor.tla', module: 'WireFlushSuccessor',
    theorem: 'FlushImpSuccessorExact', find: 'Sm!dstate, ImpIQ, srq', replace: 'Sm!dstate, siq, srq' },
  { name: 'retry-exit-keeps-skip', file: 'RetryExitStep.tla', module: 'RetryExitStep',
    theorem: 'FlushEndSuccessor', find: "fd' = FALSE /\\ skip' = {}", replace: "fd' = FALSE /\\ UNCHANGED skip" },
  { name: 'retry-exit-always-admits-flow', file: 'WireRetryExit.tla', module: 'WireRetryExit',
    theorem: 'KeptAtLocalFlowGuard', find: `<=> sst = "closed")`, replace: '<=> FALSE)' },
  { name: 'retry-keeps-flow-origin', file: 'RetryEntryStep.tla', module: 'RetryEntryStep',
    theorem: 'RetryShell', find: `flowBy' = "job"`, replace: "flowBy' = flowBy" },
  { name: 'retry-follower-always-attached', file: 'WireRetryEntry.tla', module: 'WireRetryEntry',
    theorem: 'ReadyAfterFollowerRetry', find: `/\\ SImportReady' <=> sdest`, replace: "/\\ SImportReady'" },
  { name: 'flow-no-capacity-reset', file: 'FlightScalarRunWake.tla', module: 'FlowEntryStep',
    theorem: 'FlowShell', find: "ncap' = IF FlushStart THEN TRUE ELSE ncap", replace: "ncap' = ncap" },
  { name: 'flow-drain-keeps-held', file: 'FlowEntryStep.tla', module: 'FlowEntryStep',
    theorem: 'FlowShell',
    find: `held' = IF piped THEN dpc = "idle" /\\ cs[Root] = "blocked" /\\ fn[Root] ELSE held`,
    replace: "held' = held" },
  { name: 'follower-ready-without-flow', file: 'WireFlushEntry.tla', module: 'WireFlushEntry',
    theorem: 'ReadyAfterFollowerFlow', find: ', Sm!S!Pipe \\/ Sm!S!Drain\n  PROVE',
    replace: '\n  PROVE' },
  { name: 'entry-pipe-no-idle-caller', file: 'FlushEntryGuards.tla', module: 'FlushEntryGuards',
    theorem: 'PipeEntryGuard',
    find: 'PipeGuard == ph # "imp" /\\ cpc = "idle" /\\ ',
    replace: 'PipeGuard == ph # "imp" /\\ ' },
  { name: 'entry-drain-no-detach', file: 'FlushEntryGuards.tla', module: 'FlushEntryGuards',
    theorem: 'DrainEntryGuard',
    find: 'piped /\\ ~dest /\\ st # "closed"', replace: 'piped /\\ st # "closed"' },
  { name: 'entry-retry-no-dest-sample', file: 'FlightScalarSchedule.tla', module: 'FlushEntryGuards',
    theorem: 'RetryEntryGuard',
    find: "ph' = \"imp\" /\\ fd' = dest", replace: "ph' = \"imp\" /\\ fd' = TRUE" },
  { name: 'entry-schedule-with-active-caller', file: 'FlightScalarRunWake.tla', module: 'FlushEntryGuards',
    theorem: 'ImportCallerIdleStep',
    find: 'Sched ==\n  /\\ cpc = "idle"\n', replace: 'Sched ==\n' },
  { name: 'follow-without-projection', file: 'WireFlushFollow.tla', module: 'WireFlushFollow',
    theorem: 'KeptImportHead',
    find: 'THEOREM KeptImportHead ==\n  ASSUME Ty, WRelP,',
    replace: 'THEOREM KeptImportHead ==\n  ASSUME Ty,' },
  { name: 'follow-without-phase', file: 'WireFlushFollow.tla', module: 'WireFlushFollow',
    theorem: 'SynchronizedImportPhase', find: 'ASSUME PhL, B!FlushImp', replace: 'ASSUME B!FlushImp' },
  { name: 'follow-without-capacity', file: 'WireFlushFollow.tla', module: 'WireFlushFollow',
    theorem: 'KeptImportAdmission',
    find: 'SImportPhase, sph = "imp" => sncap = TRUE', replace: 'SImportPhase' },
  { name: 'follow-without-reset', file: 'FlightScalarRunWake.tla', module: 'ImportFlushLatch',
    theorem: 'ImportCapacityStep',
    find: "ncap' = IF FlushStart THEN TRUE ELSE ncap", replace: "ncap' = ncap" },
  { name: 'allocation-append-no-prefix', file: 'ImportQueueAllocation.tla', module: 'ImportQueueAllocation',
    theorem: 'ProducerAppend', find: 'ASSUME HI, Rank, ProducerAllocated, CallerStep',
    replace: 'ASSUME HI, Rank, CallerStep' },
  { name: 'allocation-flush-wrong-key', file: 'FlightScalarRunWake.tla', module: 'ImportQueueAllocation',
    theorem: 'FlushTransfers',
    find: 'ImpRow(r) == A!Row("imp", r.id, {}, r.ref[2])',
    replace: 'ImpRow(r) == A!Row("imp", r.id, {}, 0)' },
  { name: 'allocation-entry-wrong-id', file: 'FlightScalarRunWake.tla', module: 'ImportQueueAllocation',
    theorem: 'QueueAllocationStep', find: "drid' = chead'.id", replace: "drid' = 0" },
  { name: 'import-head-keeps-queue', file: 'FlightScalarRunWake.tla', module: 'ImportQueueHead',
    theorem: 'ImportHeadTail', find: `iq' = IF dlab = "imp" THEN Tail(iq) ELSE iq`, replace: "iq' = iq" },
  { name: 'import-head-missing-match', file: 'ImportQueueHead.tla', module: 'ImportQueueHead',
    theorem: 'ImportHeadTail', find: 'iq # <<>>, chead = Head(iq), drid = chead.id,',
    replace: 'iq # <<>>, drid = chead.id,' },
  { name: 'import-head-unframed-allocation', file: 'FlightScalarRunWake.tla', module: 'ImportQueueHead',
    theorem: 'ImportHeadTail', find: `/\\ UNCHANGED <<callerV, schedV, joinV, ghostV>>\nEndClient ==`,
    replace: `/\\ UNCHANGED <<schedV, joinV, ghostV>>\nEndClient ==` },
  { name: 'allocation-reuses-symbol-id', file: 'FlightSymbolReserveRefine.tla', module: 'ImportAllocation',
    theorem: 'CallerAllocation', find: "sid' = nci\n", replace: "sid' = 1\n" },
  { name: 'cover-entry-no-kept-id', file: 'RootDeliveryProj.tla', module: 'RootDeliveryProj',
    theorem: 'CoverAtPairedEntry',
    find: 'ASSUME Ty, WRel, WRelP, IKq, IKp, B!BeginRow, Sm!BeginRow, KeptW(Head(bwire))',
    replace: 'ASSUME Ty, WRel, WRelP, IKp, B!BeginRow, Sm!BeginRow, KeptW(Head(bwire))' },
  { name: 'cover-no-retirement-order', file: 'RootDeliveryProj.tla', module: 'RootDeliveryProj',
    theorem: 'CoverNonEntry', find: "PROVE ActiveCover' <=> RetirementOrder",
    replace: "PROVE ActiveCover'" },
  { name: 'cover-parse-changes-slot-id', file: 'FlightScalarRunWake.tla', module: 'WireAlign',
    theorem: 'ClientKeepsSlot',
    find: 'UNCHANGED <<dlab, fe, cval, obj, refs, fn, hval, hdeps, iq, rq, drid, own, prow, cap,\n                 after, da0, dwake>>',
    replace: "drid' = 0 /\\ UNCHANGED <<dlab, fe, cval, obj, refs, fn, hval, hdeps, iq, rq, own, prow, cap,\n                 after, da0, dwake>>" },

  { name: 'lag-without-follower-return', file: 'RootDeliveryProj.tla', module: 'RootDeliveryProj',
    theorem: 'DriverCreatesRetirementLag',
    find: 'ActiveCover, SRow, sdpc = "ret", B!EndClient, UNCHANGED Sm!vars',
    replace: 'ActiveCover, SRow, B!EndClient, UNCHANGED Sm!vars' },
  { name: 'lag-end-needs-empty-wire', file: 'FlightScalarRunWake.tla', module: 'RootDeliveryProj',
    theorem: 'FollowerEndGuard',
    find: 'EndClient ==\n  /\\ dpc = "ret"',
    replace: 'EndClient ==\n  /\\ wire = <<>> /\\ dpc = "ret"' },
  { name: 'lag-end-rewrites-object', file: 'FlightScalarRunWake.tla', module: 'RootDeliveryProj',
    theorem: 'FollowerClearsRetirementLag',
    find: 'UNCHANGED <<callerV, schedV, dstate, iq, rq, joinV, ghostV>>',
    replace: "obj' = D!ObjNone /\\ UNCHANGED <<callerV, schedV, fe, cs, crow, cval, refs, fn, hval, hdeps, iq, rq, joinV, ghostV>>" },

  { name: 'delivery-no-wire-projection', file: 'RootDeliveryProj.tla', module: 'RootDeliveryProj',
    theorem: 'EmptyKeptDelivery', find: 'ASSUME Ty, WRel, ActiveCover, BNoKeptDelivery',
    replace: 'ASSUME Ty, ActiveCover, BNoKeptDelivery' },
  { name: 'delivery-no-active-cover', file: 'RootDeliveryProj.tla', module: 'RootDeliveryProj',
    theorem: 'EmptyKeptDelivery', find: 'ASSUME Ty, WRel, ActiveCover, BNoKeptDelivery',
    replace: 'ASSUME Ty, WRel, BNoKeptDelivery' },
  { name: 'delivery-begin-keeps-head', file: 'FlightScalarRunWake.tla', module: 'DeliveryDebt',
    theorem: 'RowReadTransfers', find: "wire' = Tail(wire)", replace: "wire' = wire" },
  { name: 'delivery-end-keeps-slot', file: 'FlightScalarRunWake.tla', module: 'DeliveryDebt',
    theorem: 'EndClientRetires', find: "dpc' = \"idle\" /\\ dlab' = \"none\" /\\ drid' = 0",
    replace: "dpc' = dpc /\\ dlab' = dlab /\\ drid' = 0" },
  { name: 'live-close-with-debt', file: 'FlightScalarSchedule.tla', module: 'RootCloseProj',
    theorem: 'DriverClose', find: 'IF pend = 0 /\\ dest', replace: 'IF dest' },
  { name: 'close-no-producer-projection', file: 'RootCloseProj.tla', module: 'RootCloseProj',
    theorem: 'DriverClose', find: 'ASSUME Ty, WRelP, B!Sched', replace: 'ASSUME Ty, B!Sched' },
  { name: 'schedule-drops-regular-queue', file: 'FlightScalarRunWake.tla', module: 'RootCloseCount',
    theorem: 'ScheduleIdleCount',
    find: 'SR == LET q == K(reg, "reg") IN [i \\in 1 .. Len(q) |-> IF q[i].obj THEN 0 ELSE 1]',
    replace: 'SR == <<>>' },
  { name: 'end-walk-loses-root-commit', file: 'FlightScalarRunWake.tla', module: 'RootCloseCount',
    theorem: 'EndWalkSync', find: 'THEN rs\' = "done" /\\ ph\' = "retry"',
    replace: 'THEN rs\' = rs /\\ ph\' = "retry"' },
  { name: 'pending-run-stale-snapshot', file: 'FlightScalarRunWake.tla', module: 'RootPendingRun',
    theorem: 'BeginPending', find: "ck' = Snap /\\ a0' = C!AbsC", replace: "ck' = ck /\\ a0' = C!AbsC" },
  { name: 'pending-run-done-at-start', file: 'FlightScalarSchedule.tla', module: 'RootPendingRun',
    theorem: 'PendingInit', find: '/\\ rs = "pending" /\\ cur = 1', replace: '/\\ rs = "done" /\\ cur = 1' },
  { name: 'pending-run-read-loses-snapshot', file: 'FlightScalarRunWake.tla', module: 'RootPendingRun',
    theorem: 'PendingFrame', find: 'dwake, ck, chead, wire, craw, ghostV>>',
    replace: 'dwake, chead, wire, craw, ghostV>>' },
  { name: 'pending-run-close-with-debt', file: 'FlightScalarSchedule.tla', module: 'RootPendingRun',
    theorem: 'CloseAccounting', find: 'IF pend = 0 /\\ dest', replace: 'IF dest' },
  { name: 'paired-close-no-producer-projection', file: 'RootClosePair.tla', module: 'RootClosePair',
    theorem: 'ProjectAccountedClose',
    find: 'ASSUME BP!FreshFlushClose, BP!ProducerCloseAccounted, Ty, WRelP',
    replace: 'ASSUME BP!FreshFlushClose, BP!ProducerCloseAccounted, Ty' },
  { name: 'paired-close-no-follower-root', file: 'RootClosePair.tla', module: 'RootClosePair',
    theorem: 'FollowerWitness',
    find: 'sdest /\\ sst # "closed" /\\ srdone', replace: 'sdest /\\ sst # "closed"' },
  { name: 'paired-close-uses-local-fd', file: 'RootClosePair.tla', module: 'RootClosePair',
    theorem: 'FollowerWitness',
    find: 'sdest /\\ sst # "closed" /\\ srdone', replace: 'sfd /\\ sst # "closed" /\\ srdone' },
  { name: 'caller-pending-misses-reservation', file: 'RootCallerPending.tla', module: 'RootCallerPending',
    theorem: 'SymbolPending', find: 'pc \\in {"L5370", "L5371"}', replace: 'pc \\in {"L5371"}' },
  { name: 'caller-pending-omits-root-append', file: 'FlightScalarCallerCompose.tla', module: 'RootCallerPending',
    theorem: 'RootEnqueuePending', find: "reg' = Append(reg, ObjRow(rid, rtoks))", replace: "reg' = reg" },
  { name: 'caller-pending-keeps-saved-queues', file: 'FlightScalarRunWake.tla', module: 'RootCallerPending',
    theorem: 'ReturnPending', find: 'K(x, f) == IF cpc = "idle" THEN x ELSE ck[f]',
    replace: 'K(x, f) == IF cpc = "idle" /\\ f \\notin {"imp", "reg"} THEN x ELSE ck[f]' },
  { name: 'close-count-no-root-sync', file: 'RootCloseCount.tla', module: 'RootCloseCount',
    theorem: 'LiveCloseIdleCount', find: 'ASSUME Sq(imp), Sq(reg), SchedulePending, rdone <=> rs = "done",',
    replace: 'ASSUME Sq(imp), Sq(reg), SchedulePending,' },
  { name: 'close-count-no-pending-guard', file: 'FlightScalarSchedule.tla', module: 'RootCloseCount',
    theorem: 'LiveCloseIdleCount', find: 'IF pend = 0 /\\ dest', replace: 'IF dest' },
  { name: 'import-flush-keeps-head', file: 'FlightScalarRunWake.tla', module: 'RootCloseCount',
    theorem: 'FlushImpPendingDelta', find: "imp' = Tail(imp)", replace: "imp' = imp" },
  { name: 'regular-flush-keeps-head', file: 'FlightScalarRunWake.tla', module: 'RootCloseCount',
    theorem: 'FlushRegPendingDelta', find: "reg' = Tail(reg)", replace: "reg' = reg" },
  { name: 'flush-keeps-pending', file: 'FlightScalarRunWake.tla', module: 'RootCloseCount',
    theorem: 'FlushImpPendingDelta', find: "pend' = pend - 1", replace: "pend' = pend" },
  { name: 'retry-root-completes-task', file: 'FlightScalarSchedule.tla', module: 'RootCloseSync',
    theorem: 'SchedStatus', find: 'rs\' = "walking" /\\ ph\' = "walk"',
    replace: 'rs\' = "done" /\\ ph\' = "walk"' },
  { name: 'projection-range-subset', file: 'WireProjDef.tla', module: 'WireCount', theorem: 'WRCard',
    find: '{f[j] : j \\in Idx(sq)} = KIdx(bq)', replace: '{f[j] : j \\in Idx(sq)} \\subseteq KIdx(bq)' },
  { name: 'projection-unordered', file: 'WireProjDef.tla', module: 'WireCount', theorem: 'WRAppLast',
    find: '  /\\ Inc(f, Len(sq))\n', replace: '' },
  { name: 'k4cut-kept-head', file: 'WireCut.tla', module: 'WireCut', theorem: 'K4CutEnter',
    find: '  /\\ Head(bimp).ref[2] \\notin KK /\\ KeptIn(Tail(bimp))\n', replace: '  /\\ KeptIn(Tail(bimp))\n' },
  { name: 'k4cut-no-kept-left', file: 'WireCut.tla', module: 'WireCut', theorem: 'K4CutEnter',
    find: '  /\\ Head(bimp).ref[2] \\notin KK /\\ KeptIn(Tail(bimp))\n', replace: '  /\\ Head(bimp).ref[2] \\notin KK\n' },
  { name: 'k4cut-any-result', file: 'WireCut.tla', module: 'WireCut', theorem: 'K4CutEnter',
    find: "  /\\ B!FlushImp /\\ bncap' = FALSE\n", replace: '  /\\ B!FlushImp\n' },
  { name: 'cut-skip-not-renamed', file: 'WireCut.tla', module: 'WireCut', theorem: 'K4CutEnter',
    find: "\\E x \\in bskip' \\cap KI : Head(simp').id = sg[x]", replace: "\\E x \\in bskip' \\cap KI : Head(simp').id = x" },
  { name: 'witness-without-k4', file: 'WireCut.tla', module: 'WireCut', theorem: 'K4Witness',
    find: 'IKq, IKp, K4W, B!FlushImp', replace: 'IKq, IKp, B!FlushImp' },
  { name: 'live-latch-free', file: 'FlightScalarRunWake.tla', module: 'WireCut', theorem: 'LatchOneReg',
    find: 'Results == IF ncap THEN BOOLEAN ELSE {FALSE}', replace: 'Results == BOOLEAN' },
  { name: 'owes-any-phase', file: 'WireCut.tla', module: 'WireCutOwe', theorem: 'K4MustCut',
    find: 'SOwes == scpc = "idle" /\\ sph = "imp" /\\ ', replace: 'SOwes == scpc = "idle" /\\ ' },
  { name: 'owes-no-job', file: 'WireCut.tla', module: 'WireCutOwe', theorem: 'SOwesKeep',
    find: 'sfd /\\ sjob # "none" /\\ simp', replace: 'sfd /\\ simp' },
  { name: 'owes-not-flushing', file: 'WireCut.tla', module: 'WireCutOwe', theorem: 'SOwesKeep',
    find: 'sph = "imp" /\\ sfd /\\ sjob', replace: 'sph = "imp" /\\ sjob' },
  { name: 'live-impdone-ignores-fd', file: 'FlightScalarSchedule.tla', module: 'WireCutOwe', theorem: 'SOwesKeep',
    find: 'ph = "imp" /\\ (imp = 0 \\/ ~fd)', replace: 'ph = "imp"' },
  { name: 'live-endclient-moves-wire', file: 'FlightScalarRunWake.tla', module: 'WireCut', theorem: 'SmWire',
    find: 'UNCHANGED <<callerV, schedV, dstate, iq, rq, joinV, ghostV>>',
    replace: 'UNCHANGED <<callerV, schedV, dstate, iq, rq, ghostV>>' },
  { name: 'alone-with-kept-entry', file: 'WireCutOwe.tla', module: 'WireCutOwe', theorem: 'SmAloneBreaks',
    find: "\\E e : ~KeptW(e) /\\ bwire' = Append(bwire, e)\n         \\/ B!BeginRow",
    replace: "\\E e : bwire' = Append(bwire, e)\n         \\/ B!BeginRow" },
  { name: 'must-cut-without-owes', file: 'WireCutOwe.tla', module: 'WireCutOwe', theorem: 'K4MustCut',
    find: 'ASSUME Ty, WRel, SOwes, B!FlushReg', replace: 'ASSUME Ty, WRel, B!FlushReg' },
];

const header = /^(?:THEOREM|LEMMA)\s+(\w+)\s*==/;
function theoremLines(source, name) {
  const starts = source.split('\n').flatMap((line, index) => {
    const match = header.exec(line);
    return match ? [{ name: match[1], start: index + 1 }] : [];
  });
  const at = starts.findIndex((entry) => entry.name === name);
  if (at < 0) return undefined;
  return { start: starts[at].start, end: (starts[at + 1]?.start ?? source.split('\n').length + 1) - 1 };
}

function statuses(output) {
  const done = new Set();
  const tried = new Set();
  for (const [, block] of output.matchAll(/@!!BEGIN\n([\s\S]*?)@!!END/g)) {
    if (!block.includes('@!!type:obligation\n')) continue;
    const id = /@!!id:(\d+)/.exec(block)?.[1];
    const status = /@!!status:([a-z ]+)/.exec(block)?.[1];
    if (status === 'proved' || status === 'trivial') done.add(id);
    if (status === 'failed') tried.add(`${id}@${/@!!loc:(\d+)/.exec(block)?.[1]}`);
  }
  return { done, failed: [...new Set([...tried].filter((key) => !done.has(key.split('@')[0])).map((key) => key.split('@')[1]))] };
}

// One command in its own process group; the group is killed at the limit.
function run(dir, args) {
  return new Promise((done) => {
    const child = spawn(process.execPath, ['--stack-size=30000', cli, ...args], {
      cwd: dir, detached: true, env: { ...process.env, TLAPM_CACHE_DIR: join(dir, '.tlacache') },
    });
    let output = '';
    let killed = false;
    const timer = setTimeout(() => {
      killed = true;
      try { process.kill(-child.pid, 'SIGKILL'); } catch {}
    }, limit * 1000);
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('close', (status) => {
      clearTimeout(timer);
      try { process.kill(-child.pid, 'SIGKILL'); } catch {}
      done({ status, killed, output });
    });
  });
}

function proofArgs(module) {
  return ['tlapm', ...(['FlushEntryGuards', 'WireFlushEntry'].includes(module) ? ['--threads', '4'] : [])];
}

// The verdict is read per obligation in toolbox mode, as in wire-proj.mjs.
async function prove(dir, module) {
  const started = Date.now();
  const proof = await run(dir, [...proofArgs(module), '--toolbox', '0', '0', `${module}.tla`]);
  const summary = await run(dir, ['tlapm', '--summary', `${module}.tla`]);
  const total = /@!!type:obligationsnumber\n@!!count:(\d+)/.exec(proof.output)?.[1];
  const { done, failed: open } = statuses(proof.output);
  const gaps = [...summary.output.matchAll(/(missing|omitted)_proofs_count = (\d+)/g)].filter(([, , n]) => n !== '0');
  const ok = !proof.killed && proof.status === 0 && total && String(done.size) === total && !open.length
    && !summary.killed && summary.status === 0 && !gaps.length;
  return { ok, killed: proof.killed, seconds: Math.round((Date.now() - started) / 1000), proved: done.size,
    count: total, open, output: proof.output.slice(-3000) + summary.output };
}

async function tlc(dir, { spec, cfg, probe }) {
  const config = `probe-${probe}.cfg`;
  writeFileSync(join(dir, config), readFileSync(join(dir, cfg), 'utf8').replace(/INVARIANTS .*/, `INVARIANTS ${probe}`));
  const started = Date.now();
  const result = await run(dir, ['-workers', '4', '-config', config, `${spec}.tla`]);
  const states = /(\d+) distinct states found/.exec(result.output)?.[1];
  const violated = new RegExp(`Invariant ${probe} is violated`).test(result.output);
  return { violated, states, seconds: Math.round((Date.now() - started) / 1000), tail: result.output.slice(-1500) };
}

async function pool(items, width, task) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await task(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(width, items.length) }, () => worker()));
  return results;
}

function edit(dir, { file, find, replace }) {
  const target = join(dir, file);
  const source = readFileSync(target, 'utf8');
  if (source.split(find).length !== 2) return 'expected one source match';
  writeFileSync(target, source.replace(find, () => replace));
  return undefined;
}

const scratch = mkdtempSync(join(tmpdir(), 'wire-cut-'));
let failed = false;
const only = (name) => !options.only.length || options.only.includes(name);
const began = Date.now();
try {
  const base = join(scratch, 'base');
  mkdirSync(base);
  for (const file of [...live, ...own]) cpSync(file, join(base, file.split('/').pop()));
  for (const check of probes.filter(({ name }) => only(name))) {
    const result = await tlc(base, check);
    if (!result.violated) failed = true;
    console[result.violated ? 'log' : 'error'](`${result.violated ? 'PASS' : 'FAIL'} ${check.name}: ${
      result.violated ? `${check.probe} violated after ${result.states} distinct states` : result.tail}, ${result.seconds} s`);
  }
  const proofs = await pool(modules.filter((name) => only(name)), jobs, async (module) => {
    const dir = join(scratch, `prove-${module}`);
    cpSync(base, dir, { recursive: true });
    return { module, ...(await prove(dir, module)) };
  });
  for (const result of proofs) {
    if (!result.ok) {
      failed = true;
      console.error(`FAIL ${result.module}${result.killed ? ' (killed at limit)' : ''}, ${result.proved}/${result.count}, open lines ${result.open.join(', ')}\n${result.output.slice(-4000)}`);
    } else {
      console.log(`PASS ${result.module}: ${result.proved} of ${result.count} obligations proved, ${result.seconds} s`);
    }
  }
  const results = await pool(controls.filter(({ name }) => only(name)), jobs, async (control) => {
    const dir = join(scratch, control.name);
    cpSync(base, dir, { recursive: true });
    const error = edit(dir, control);
    if (error) return { control, error };
    const range = theoremLines(readFileSync(join(dir, `${control.module}.tla`), 'utf8'), control.theorem);
    if (!range) return { control, error: `no theorem ${control.theorem}` };
    const started = Date.now();
    const result = await run(dir, [...proofArgs(control.module), '--toolbox', String(range.start), String(range.end),
      `${control.module}.tla`]);
    const { done, failed: open } = statuses(result.output);
    return { control, done: done.size, failed: open, killed: result.killed, tail: result.output.slice(-1500),
      seconds: Math.round((Date.now() - started) / 1000) };
  });
  for (const { control, error, done, failed: open, killed, tail, seconds } of results) {
    if (error) {
      failed = true;
      console.error(`FAIL ${control.name}: ${error}`);
    } else if (killed) {
      failed = true;
      console.error(`FAIL ${control.name}: killed at ${limit} s`);
    } else if (!open.length) {
      failed = true;
      console.error(`FAIL ${control.name}: ${control.module}!${control.theorem} still proves (${done} obligations), ${seconds} s\n${tail}`);
    } else {
      console.log(`PASS ${control.name} breaks ${control.module}!${control.theorem} at line ${open.join(', ')}, ${done} proved, ${seconds} s`);
    }
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
console.log(`whole run ${Math.round((Date.now() - began) / 1000)} s`);
if (failed) process.exitCode = 1;
