import type { CheckModuleResult } from '../checker.js';

export type ModelRole = 'ordinary' | 'addon' | 'helper' | 'trace' | 'manual' | 'experiment' |
  'collection' | 'generated' | 'bounded' | 'joint' | 'diagnostic' | 'proof';
export interface FixtureDescriptor {
  kind: 'witness' | 'literal' | 'session' | 'joint' | 'module' | 'bounded';
  runner: string;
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
export function gradeModel(result: CheckModuleResult, expected: string): ModelGrade;
export function runModel(key: string, options?: ModelOptions): Promise<ModelResult>;
