export type PublicContractName =
  | 'DOMHostContract'
  | 'DOMDispatchContract'
  | 'DOMEventPriorityContract'
  | 'FizzStreamContract'
  | 'FabricSurfaceContract'
  | 'FlightTransportContract'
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
  | 'CacheObservationEnvironment'
  | 'SchedulerEnvironment'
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
  id:
    | 'settledDOMContainer'
    | 'suppliedDispatchPath'
    | 'isolatedDOMRequest'
    | 'logicalNodeStream'
    | 'directSurfaceChildren'
    | 'flightIndependentStrings'
    | 'flightRowDelivery'
    | 'flightDemandProgress'
    | 'noReplayWindowWrites'
    | 'noRenderAdjustments'
    | 'noFinishedIdentityNoops'
    | 'drainedProjectionOnly'
    | 'cacheStableInputs'
    | 'comparatorPureTotal'
    | 'comparatorFault'
    | 'schedulerRootInputs'
    | 'schedulerLedger'
    | 'schedulerCut'
    | 'schedulerCancellation'
    | 'schedulerClock'
    | 'schedulerWeakFairness'
    | 'schedulerFiniteArrivals'
    | 'schedulerDelivery'
    | 'schedulerSettlement'
    | 'callerChosenClassSets'
    | 'callerChosenReservation';
  operator: string;
  modules: string[];
  contracts: string[];
  rule: string;
  ref: string;
  reason: string;
}

export interface BoundaryNotice {
  groups?: JointGroupName[];
  missing?: string[];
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

export type JointGroupName =
  | 'StoreTransitionTicket'
  | 'CommitTicket'
  | 'HydrationOwnership'
  | 'StoreAttempts'
  | 'LifetimeHistory'
  | 'QueueSearch';
export interface JointProfile {
  module: string;
  source: string;
  config: string;
  variables: string[];
  operators: string[];
  premises: readonly string[];
  bound: string;
  path: string;
}
export const jointGroups: Readonly<
  Record<
    JointGroupName,
    {
      readonly directory: string;
      readonly actions: readonly string[];
      readonly premises: readonly string[];
      readonly observer: string;
    }
  >
>;
export function jointProfile(name: JointGroupName, alternate?: boolean): JointProfile;
export interface AuditBoundaryResult extends BoundaryResult {
  joint?: { group: JointGroupName; bound: string; premises: readonly string[] };
  requiredPremises: RequiredPremise[];
  declaredPremises: string[];
  notices: BoundaryNotice[];
}

export const operatorPremises: Readonly<Record<string, Readonly<Record<string, string>>>>;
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
