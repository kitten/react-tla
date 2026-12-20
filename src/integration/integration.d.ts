import type { CheckResult } from 'everystate';

export interface IntegrationStep {
  /** Predicate on the current state. */
  when?: string;
  /** Instance to advance and optional restriction on its configured transition. */
  advance?: Readonly<Record<string, true | string>>;
  /** Assignments to caller state. Omitted fields retain their values. */
  set?: Readonly<Record<string, string>>;
  /** Relation on the entire candidate transition. */
  where?: string;
  /** Observe named action predicates without restricting the step. */
  branches?: Readonly<Record<string, string>>;
  /** Assert each relation on every occurrence of the step, including stutters. */
  bindings?: Readonly<Record<string, string>>;
  /** Check nonstuttering availability whenever this predicate holds. */
  enabledWhen?: string;
  fair?: 'WF' | 'SF';
}

export interface IntegrationHandoff {
  pending: string;
  response: string;
  /** An alternative release, such as cancellation. */
  terminal?: string;
  /** Require at least one of these steps to be able to move all its participants. */
  service?: readonly string[];
  /** Check eventual response or release. Defaults to true. */
  progress?: boolean;
}

export interface Integration {
  /** At least two local instances. Use a module with a primary configuration or an exact profile path. */
  models: Readonly<Record<string, string>>;
  initial?: string;
  state?: Readonly<Record<string, string>>;
  steps: Readonly<Record<string, IntegrationStep>>;
  terminal?: string;
  invariants?: Readonly<Record<string, string>>;
  properties?: Readonly<Record<string, string>>;
  covers?: Readonly<Record<string, string>>;
  /** Ordered step:, branch: and cover: labels at distinct positions on one history. */
  sameHistory?: Readonly<Record<string, readonly string[]>>;
  handoffs?: Readonly<Record<string, IntegrationHandoff>>;
  /** Reachability of any named exhaustion predicate fails its obligation. */
  budgetStops?: Readonly<Record<string, string>>;
}

interface Profile {
  profile: string;
  module: string;
  properties: string[];
  specification?: string;
  init: string;
  next: string;
}

export type IntegrationCandidate = { touches: string[] } & (
  | (Profile & { variables: string[]; unsupported?: never })
  | (Pick<Profile, 'profile' | 'module' | 'properties'> & { unsupported: string })
);

interface InputIdentity {
  sources: Record<string, string>;
  configHash: string;
  sha256: string;
}

interface Obligation {
  kind: 'Budget' | 'Blocked' | 'Response';
  id: string;
  name: string;
  formula: string;
  section: 'INVARIANT' | 'PROPERTY';
  /** The checked configuration, shared across obligations after a seam or combined pass. */
  config: string;
}

interface IntegrationScope {
  profiles: Record<
    string,
    Profile & {
      dependencies: string[];
      bounds: string[];
      configuration: string;
      sections: Record<string, 'INVARIANT' | 'PROPERTY'>;
    }
  >;
  premises: Record<string, string>;
  claims: {
    section: 'INVARIANT' | 'PROPERTY' | 'BINDING';
    name: string;
    formula: string;
    premises: string[];
    assumedBy: string[];
  }[];
  evidence: {
    /** The configurations represented here. Builds describe the direct inputs. */
    execution: 'seam' | 'combined' | 'direct';
    /** Present only for a validated joint search over participant graphs. */
    seam?: {
      extractor: { engine: 'tla-ts'; version: string; sha256: string };
      root: InputIdentity;
      graphs: Record<string, { graph: InputIdentity; validation: InputIdentity[] }>;
    };
    checker: { engine: 'everystate'; runtime: 'wasm'; version: string; sha256: string };
    inputs: InputIdentity;
    selected: Record<string, string>;
    probes: Record<string, InputIdentity[]>;
    /** Configuration digest by obligation name. Seam and combined checks share inputs.configHash. */
    runs: Record<string, string>;
    sha256: string;
    request: Integration;
    config: string;
  };
  required: string[];
  /** Other callers spanning the selected model closures. Discovery only. */
  bridges: { profile: string; role: string; touches: string[]; properties: string[] }[];
  /** Related register entries, with their original scope and obligations. */
  pairs: {
    id: string;
    left: string;
    right: string;
    method: 'argument' | 'joint' | 'unresolved';
    owner: string;
    properties: string[];
    companions: string[];
    dependencies: string[];
    reason: string;
    bounds: string[];
  }[];
}

export interface BuiltIntegration extends IntegrationScope {
  root: 'Integration';
  modules: Record<string, string>;
  config: string;
  /** Separate configurations available for direct checking. */
  runs: Obligation[];
}

export interface IntegrationReport extends IntegrationScope {
  /** Scoped to the selected bounds, supplied premises and requested witnesses. */
  pass: boolean;
  deadlock: 'none' | 'deadlock' | 'inconclusive';
  coverage: {
    kind: 'existential';
    searchComplete: boolean;
    required: string[];
    reached: string[];
    missing: string[];
  };
  obligations: (Obligation & {
    status:
      | 'satisfied'
      | 'unwitnessed'
      | 'blocked'
      | 'non-completion'
      | 'budget-stop'
      | 'inconclusive';
    /** The shared search result or the separate result with its own counterexample. */
    result: CheckResult;
    variables: string[];
  })[];
  missing: string[];
  /** Seam counts describe joint locations after grouping and omit local validation searches. */
  result: CheckResult;
  /** Column names for result.trace[].state. */
  variables: string[];
}

/**
 * Find configurations whose module or dependencies match any key. Omit keys for all profiles.
 * List names with react-tla models. Use paths or unambiguous aliases from modelCatalogue() in @0no-co/react-tla/models.
 * Inspect touches for overlap and unsupported before choosing a profile for models.
 */
export function integrationProfiles(keys?: readonly string[]): IntegrationCandidate[];
export function buildIntegration(request: Integration): BuiltIntegration;
/**
 * Tries validated stateGraph composition first. Unsupported or inconclusive
 * searches retry compatible obligations together, then separately for
 * exact diagnostics. Bounds and requested witnesses apply to every path.
 */
export function checkIntegration(request: Integration): Promise<IntegrationReport>;
export function integrationExamples(): Record<
  'gestureFlight' | 'preemption' | 'streamTasks',
  Integration
>;
