import { readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2];
let source = readFileSync(file, 'utf8');
const probes = [
  [/function createTaskWithID\([\s\S]*?\): Task \{/, "'new', id"],
  [/function pingTask\(request: Request, task: Task\): void \{/, "'ping', task.id"],
  [/function retryTaskWithRequest\(request: Request, task: Task\): void \{/, "'attempt', task.id"],
  [/task\.thenableState = getThenableStateAfterSuspending\(\);\n        const ping = task\.ping;/, "'suspend', task.id"],
  [/request\.status = ABORTING;/, "'abort', null"],
  [/function finishAbortedTask\([\s\S]*?if \(task\.status !== ABORTED\) \{\n    return;\n  \}/, "'cancel', task.id, errorId"],
  [/function pushModelChunk\(request: Request, id: number, json: string\): string \{/, "'model', id, json"],
  [/function emitErrorChunk\([\s\S]*?\): void \{/, "'error', id, digest"],
];
for (const [pattern, args] of probes) {
  if ([...source.matchAll(new RegExp(pattern.source, 'g'))].length !== 1) {
    throw new Error(`Non-unique probe anchor: ${pattern}`);
  }
  source = source.replace(pattern, match => `${match}\n  globalThis.__rtlaFlight?.(${args});`);
}
writeFileSync(file, source);
