import type { CheckModuleResult } from '../checker/checker.js';

export type ModelRole = 'ordinary' | 'addon' | 'helper' | 'trace' | 'manual' | 'experiment' |
  'collection' | 'generated' | 'bounded' | 'joint' | 'diagnostic' | 'proof';
export interface FixtureDescriptor {
  kind: 'witness' | 'literal' | 'session' | 'joint' | 'module' | 'bounded';
  runner: string;
  search?: { generated: number; distinct: number };
  word?: { rows: number; cursor?: string; cursorStart?: 0 | 1; hidden?: boolean };
  inputs: string[];
  sha256: string;
  source: string;
  mode?: string;
  expected: string;
}
export interface ModelAsset {
  path: string;
  name: string;
  aliases: string[];
  role: ModelRole;
  module: string;
  profiles: string[];
  llps: string[];
  imports: string[];
  callers: string[];
  dependencies: string[];
  inputs: string[];
  bounds: string[];
  specifier?: string;
  expected: string;
  fixture?: FixtureDescriptor;
  properties: string[];
  admitted: boolean;
  relations: string[];
  exclusions: string[];
  proof?: {
    adjacent: string;
    libraries: string[];
    obligations: string[];
    provenance: string;
    verification: 'source only';
  };
}
export interface ModelFixture extends FixtureDescriptor {
  path: string;
  schema: { model: string; kind: FixtureDescriptor['kind']; shape: string; items?: string[] };
  observations: unknown;
}
export interface ModelOptions {
  profile?: string;
  collection?: 'actual' | 'identity' | 'registered';
  /** Fixed-shape JSON replacement for witness and joint routes only. */
  observations?: unknown;
}
export interface ModelGrade extends CheckModuleResult {
  matched: boolean;
  verdict: 'unexpected' | 'passed' | 'engine-diagnostic' | 'witness' | 'expected-violation';
  expected: string;
  violation?: string;
  states?: number;
}
export interface ModelResult extends ModelGrade {
  module: string;
  profile: string;
  properties: string[];
  origin: 'supplied' | 'fixture' | 'model';
  fixture?: string;
}
export function modelCatalogue(): ModelAsset[];
export function findModels(key: string): ModelAsset[];
export function resolveModel(key: string): string;
export function modelFixture(key: string): ModelFixture;
export function gradeModel(result: CheckModuleResult, expected: string, search?: FixtureDescriptor['search']): ModelGrade;
export function runModel(key: string, options?: ModelOptions): Promise<ModelResult>;

export interface IncidentCapture {
  input: unknown;
  observed: unknown;
  control: unknown;
}
export interface IncidentRoute {
  installed: boolean;
  availability: 'installed' | 'source checkout only';
  checkoutCommand: string;
  source: 'release' | 'main';
  mode: 'development' | 'production';
  dependencies: Record<string, string>;
  command: string;
  requires: string;
}
export interface Incident {
  id: string;
  evidence: string;
  runner: string;
  runnerAvailability: 'installed' | 'source checkout only';
  mode: string;
  source: string;
  capture: IncidentCapture;
  reports?: Array<{ path: string; availability: 'source checkout only'; queueSha256: string; sha256: string; rows: Array<{ id: string; bound: number; runs: number; mismatches: number }> }>;
  offline: 'normalized observations';
  release: IncidentRoute | null;
  main: IncidentRoute;
}
export function replayLadder(): Incident[];
export function gradeIncident(id: string, capture?: IncidentCapture): {
  id: string; origin: 'offline'; observed: boolean; control: boolean; matched: boolean;
};
export function reproduceIncident(id: string, options?: {
  source?: 'main' | 'release';
  mode?: 'development' | 'production';
  manifest?: string;
  artifacts?: string;
}): Promise<{
  id: string; origin: 'fresh'; source: 'main' | 'release'; mode: 'production' | 'development';
  matched: boolean; observed: unknown; control?: unknown;
}>;
