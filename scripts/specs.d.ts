export type PropertySection = 'INVARIANT' | 'PROPERTY';

export interface ParsedConfig {
  properties: Map<string, PropertySection>;
  rest: string[];
}

export interface ConfiguredSpec extends ParsedConfig {
  cfg: string;
  tla: string;
  alternate: boolean;
  trace: boolean;
  source: string;
  name: string;
}

export const engine: 'everystate';
/** @deprecated The generator package directory, retained for callers of the specs API. */
export const legacyPackage: string;
export const everystatePackage: string;

export function read(file: string | URL): string;
export function filesUnder(root: string, exclude?: string): string[];
export function readConfig(text: string): ParsedConfig;
export function isManualConfig(file: string): boolean;
export function publicDir(tree: string): string | null;
export function configuredSpecs(tree: string, files?: string[]): ConfiguredSpec[];
export function annotation(file: string, property: string): string;
export function moduleImports(text: string): string[];
export function moduleIndex(tree: string, files?: string[]): Map<string, string[]>;
export function moduleLibraries(
  root: string,
  index: Map<string, string[]>,
  moduleFile: string,
  files?: string[],
): string[];
