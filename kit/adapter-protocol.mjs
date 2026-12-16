import { accessSync, constants, readFileSync, statSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const sequentialQueueAdapterPath = fileURLToPath(new URL('./sequential-queue.mjs', import.meta.url));
export const protocolSchemaPath = fileURLToPath(new URL('./adapter-protocol.schema.json', import.meta.url));
export const protocolSchema = Object.freeze(JSON.parse(readFileSync(protocolSchemaPath, 'utf8')));
export const releaseWireLeaves = Object.freeze([...protocolSchema.$defs.wireLeaf.enum]);
export const areaWireMap = Object.freeze(
  Object.fromEntries(
    Object.entries(protocolSchema['x-area-wire-map']).map(([area, entry]) => [area, Object.freeze({ ...entry })]),
  ),
);

const jsExtensions = new Set(['.mjs', '.cjs', '.js']);

export function adapterSpawnTarget(entry) {
  let isFile = false;
  try { isFile = statSync(entry).isFile(); } catch { isFile = false; }
  if (!isFile) {
    throw new Error('Local adapter must be a .mjs/.cjs/.js module or an executable file');
  }
  if (jsExtensions.has(extname(entry))) {
    return { command: process.execPath, argsPrefix: [entry] };
  }
  try {
    accessSync(entry, constants.X_OK);
  } catch {
    throw new Error('Local adapter must be a .mjs/.cjs/.js module or an executable file');
  }
  return { command: entry, argsPrefix: [] };
}

export function validateReadyShape(message, allowNdjson) {
  if (message === null || typeof message !== 'object' || Array.isArray(message) || message.op !== 'ready') {
    return null;
  }
  const keys = Object.keys(message);
  if (keys.length === 6) return { ndjson: false };
  if (allowNdjson && keys.length === 7 && Object.hasOwn(message, 'events') && message.events === 'ndjson') {
    return { ndjson: true };
  }
  return null;
}

const eventKeys = new Set(['op', 'event', 'seq', 'fields']);

export function parseNdjsonEvent(message, expectedSeq) {
  if (message === null || typeof message !== 'object' || Array.isArray(message) || message.op !== 'event') {
    throw new Error('Invalid adapter observation');
  }
  for (const key of Object.keys(message)) {
    if (!eventKeys.has(key)) throw new Error('Invalid adapter observation');
  }
  const { event, seq, fields = {} } = message;
  if (typeof event !== 'string' || !/^(host|react):.+/.test(event)) {
    throw new Error('Invalid adapter observation');
  }
  if (event.startsWith('react:')) {
    throw new Error('Unexpected internal events in release trace');
  }
  if (seq !== expectedSeq) {
    throw new Error('Invalid trace sequence');
  }
  if (fields === null || typeof fields !== 'object' || Array.isArray(fields) ||
      Object.hasOwn(fields, 'event') || Object.hasOwn(fields, 'seq')) {
    throw new Error('Invalid adapter observation');
  }
  return { event, seq, ...fields };
}
