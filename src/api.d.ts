export { checkModule, checkModuleAsync, checkerCommand } from './checker/checker.js';
export type { CheckModuleResult, CheckerCommand } from './checker/checker.js';
export { moduleIndex, moduleLibraries, readConfig } from './checker/specs.js';
export type { ParsedConfig, PropertySection } from './checker/specs.js';
export {
  consumerVerdict,
  modelVerdict,
  mutantVerdict,
  stageProfile,
  stateCounts,
} from './checker/check-report.js';
export type {
  CheckerRun,
  ConsumerClaim,
  ConsumerPropertySpec,
  ConsumerVerdictOptions,
  ConsumerVerdictResult,
  ConsumerWitnessSpec,
  StateCounts,
  VerdictResult,
} from './checker/check-report.js';
export {
  auditPublicBoundary,
  checkPublicBoundary,
  contracts,
  jointGroups,
  jointProfile,
  operatorPremises,
  environments,
  library,
  publicRoot,
  tree,
} from './contracts/public-contracts.js';
export type {
  AuditBoundaryResult,
  AuditPublicBoundaryOptions,
  BoundaryNotice,
  BoundaryResult,
  ContractEntry,
  PublicContractName,
  RequiredPremise,
  StandardEnvironmentName,
} from './contracts/public-contracts.js';
export { listRulings, proofLookup } from './reference/lookup/explain.js';
export type {
  ProofLookupFn,
  ProofLookupOptions,
  Ruling,
  RulingCategory,
  RulingStatus,
} from './reference/lookup/explain.js';
export {
  completedModelCheck,
  reactTlaRevision,
  replayJsonSync,
  replayLibraryTrace,
  replayWordTrace,
  tlaTraceValue,
  withScratch,
} from '../kit/host-replay.js';
export type {
  ObservationRow,
  ReplayLibraryTraceOptions,
  ReplayLibraryTraceResult,
  ReplayWordTraceOptions,
  ReplayWordTraceResult,
} from '../kit/host-replay.js';
export {
  areaWireMap,
  protocolSchema,
  protocolSchemaPath,
  sequentialQueueAdapterPath,
  releaseWireLeaves,
} from '../kit/adapter-protocol.js';
export type { AreaWireEntry } from '../kit/adapter-protocol.js';
export { releaseAdapterLeaves, run } from '../kit/replay/run.js';
export type { RunOptions, RunResult, TraceEvent } from '../kit/replay/run.js';
export { evaluateAllowList, evaluateGate } from '../kit/reporting/allowed.js';
export type {
  AllowListEntry,
  CheckRow,
  GateEvaluationOptions,
  GateEvaluationResult,
  Variant,
} from '../kit/reporting/allowed.js';
export {
  adapterAreas,
  adjustmentCheck,
  allAreas,
  formatReportSummary,
  gradeFixture,
  report,
  runReport,
  summarizeReport,
} from '../kit/reporting/report.js';
export type {
  QueueFixture,
  ReportEntry,
  ReportOptions,
  ReportResult,
  ReportSummary,
  RunReportOptions,
  RunReportResult,
} from '../kit/reporting/report.js';

export interface QueueWitness {
  sequence: readonly string[];
  position: number | null;
}

export function positionsFor(sequence: readonly string[]): IterableIterator<QueueWitness>;
export function replay(
  variant: import('../kit/reporting/allowed.js').Variant,
  inputs: Iterable<QueueWitness>,
  width?: number,
  options?: URL | { adapter?: URL; expectedVersion?: string },
): AsyncGenerator<QueueWitness & { events: import('../kit/replay/run.js').TraceEvent[] }>;
export { replayStoreTrace } from '../kit/store-replay.js';
export {
  captureReleaseTrace,
  captureReleaseTraceAsync,
  checkCaptureEvents,
  checkHookOrder,
} from '../kit/release-capture.js';
export type {
  CaptureOptions,
  CaptureSteps,
  HostChild,
  ReleaseReact,
} from '../kit/release-capture.js';
export { replaySuspenseOutcomes } from '../kit/outcome-replay.js';
export type { SuspenseOutcome } from '../kit/outcome-replay.js';
export { tagWord, traceCodecVersion, traceValues } from '../kit/trace-tags.js';
export type { TraceCodec, TraceValuesOptions } from '../kit/trace-tags.js';
export type {
  AsyncCaptureSteps,
  CaptureEventKind,
  CaptureEvent,
  CaptureRow,
  CaptureResult,
  CaptureRequirements,
} from '../kit/release-capture.js';
export type { JointGroupName, JointProfile } from './contracts/public-contracts.js';
export { loadReact } from './loader.js';
export type {
  ReleaseBuild,
  ReleaseReact as LoaderReact,
  ReleaseConstants,
  ReleaseScheduler,
} from './loader.js';
