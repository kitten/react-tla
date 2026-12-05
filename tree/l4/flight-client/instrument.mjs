import { readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2];
let source = readFileSync(file, 'utf8');
const probes = [
  [/export function createResponse\([\s\S]*?\): WeakResponse \{/, "'create'"],
  [/export function getRoot<T>\(weakResponse: WeakResponse\): Thenable<T> \{/, "'root'"],
  [/const chunk = getChunk\(response, 0\);/,
    "'stages', (id: number) => response._chunks.get(id)?.status ?? 'absent'"],
  [/export function processBinaryChunk\([\s\S]*?\): void \{/, "'binary', chunk.length"],
  [/export function processStringChunk\([\s\S]*?\): void \{/, "'string', chunk.length"],
  [/function processFullStringRow\([\s\S]*?\): void \{/, "'row', id, tag, row"],
  [/function resolveModel\([\s\S]*?\): void \{/, "'resolve', id, response._chunks.get(id)?.status ?? 'absent'"],
  [/function initializeModelChunk<T>\(chunk: ResolvedModelChunk<T>\): void \{/, "'initialize', chunk.status, chunk.value"],
  [/function parseModelString\([\s\S]*?\): any \{/, "'revive', value"],
  [/export function close\(weakResponse: WeakResponse\): void \{/, "'close'"],
];
for (const [pattern, args] of probes) {
  if ([...source.matchAll(new RegExp(pattern.source, 'g'))].length !== 1) {
    throw new Error(`Non-unique client probe anchor: ${pattern}`);
  }
  source = source.replace(pattern, match => `${match}\n  globalThis.__rtlaFlightClient?.(${args});`);
}
writeFileSync(file, source);
