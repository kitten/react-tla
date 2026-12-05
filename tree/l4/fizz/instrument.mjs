import { readFileSync, writeFileSync } from 'node:fs';

const [file, mutant] = process.argv.slice(2);
let source = readFileSync(file, 'utf8');
for (const [name, op] of [
  ['writeStartPendingSuspenseBoundary', 'open'],
  ['writeCompletedBoundaryInstruction', 'publish'],
  ['writeClientRenderBoundaryInstruction', 'handoff'],
]) {
  const pattern = new RegExp(`(export function ${name}\\([\\s\\S]*?\\): boolean \\{)`, 'g');
  if ([...source.matchAll(pattern)].length !== 1) throw new Error(`Missing unique Fizz writer ${name}`);
  source = source.replace(pattern, (_match, header) => header +
    `\n  globalThis.__rtlaFizzProbe?.('${op}', id);\n` +
    (mutant && op === 'handoff' ? '  return true;\n' : ''));
}
writeFileSync(file, source);
