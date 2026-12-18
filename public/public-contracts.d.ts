export type PublicContractName =
  | 'ExternalStoresContract'
  | 'EffectsRefsContract'
  | 'ContextPropagationContract'
  | 'CommitPhaseContract'
  | 'ChildrenContract'
  | 'RenderPhaseContract'
  | 'HydrationContract'
  | 'ErrorBoundariesContract'
  | 'RefsContract'
  | 'EffectsContract'
  | 'ContextContract'
  | 'ChildReconcileContract'
  | 'ActivityContract'
  | 'MemoContract'
  | 'UseReducerContract'
  | 'ExternalStoreContract'
  | 'SuspenseContract'
  | 'TransitionsContract'
  | 'SuspenseTransitionsContract'
  | 'UpdateQueueContract'
  | 'StrictModeContract'
  | 'RenderCommitContract'
  | 'ReconcilerContract';

export type StandardEnvironmentName =
  | 'ResourceAttemptEnvironment'
  | 'HookObservationEnvironment'
  | 'LifetimeEnvironment'
  | 'CommitObservationEnvironment'
  | 'ActionQueueEnvironment'
  | 'StoreAttemptEnvironment'
  | 'TransitionSchedule'
  | 'StoreBoundaryEnvironment'
  | 'ExternalStoreEnvironment'
  | 'UpdateQueueEnvironment'
  | 'UpdateQueueClassSelection'
  | 'SuspenseEnvironment'
  | 'SuspenseTransitionsEnvironment'
  | 'RootEnvironment';

export type ContractEntry = readonly [directory: string, relations: readonly string[]];

export interface BoundaryResult {
  modules: number;
  assumptions: string[];
}

export interface RequiredPremise {
  id: 'noReplayWindowWrites' | 'noRenderAdjustments' | 'noFinishedIdentityNoops' | 'drainedProjectionOnly'
    | 'callerChosenClassSets' | 'callerChosenReservation';
  operator: string;
  modules: string[];
  contracts: string[];
  rule: string;
  ref: string;
  reason: string;
}

export interface BoundaryNotice {
  id: string;
  contracts: string[];
  declared: boolean;
  reason: string;
}

export interface AuditPublicBoundaryOptions {
  declaredPremises?:
    | readonly string[]
    | ReadonlySet<string>
    | Readonly<Record<string, boolean | string>>;
}

export interface AuditBoundaryResult extends BoundaryResult {
  requiredPremises: RequiredPremise[];
  declaredPremises: string[];
  notices: BoundaryNotice[];
}

export const publicRoot: string;
export const library: string;
export const tree: string;
export const contracts: Readonly<Record<PublicContractName, ContractEntry>>;
export const environments: Readonly<Record<StandardEnvironmentName, ContractEntry>>;

export function checkPublicBoundary(target?: string | readonly string[]): BoundaryResult;
export function auditPublicBoundary(
  target?: string | readonly string[],
  options?: AuditPublicBoundaryOptions,
): AuditBoundaryResult;
