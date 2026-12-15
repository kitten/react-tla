import { Worker } from 'node:worker_threads';
import { engine } from '../specs.mjs';

// The in-process model check of the tree modules. It takes the options of
// the tla-ts `check` API that the tree uses (source, config, loadModule,
// workers, seed) and returns the fields of the tla-ts result they read:
// status, violation.name, violation.trace[i].state, failure.message and
// the state counts. It runs everystate, or tla-ts 0.0.10 with
// REACT_TLA_ENGINE=legacy.
//
// everystate explores exhaustively in breadth-first order and has no seed;
// `seed` only reaches the legacy engine. `workers` is ignored by
// everystate's JavaScript API, which checks on one thread.
//
// `legacy` names an everystate limit that the model hits. The check then
// runs on tla-ts 0.0.10 under both engines.
export async function check({ legacy, ...options }) {
  if (legacy !== undefined && (typeof legacy !== 'string' || !legacy)) throw new Error('legacy takes a reason');
  if (engine === 'legacy' || legacy) {
    const { check: legacyCheck } = await import('tla-ts-legacy');
    return legacyCheck(options);
  }
  return checkEverystate(options);
}

const statuses = {
  ok: 'success',
  invariant: 'invariant-violation',
  'invariant-init': 'invariant-violation',
  'action-property': 'property-violation',
  'implied-init': 'property-violation',
  liveness: 'liveness-violation',
  deadlock: 'deadlock',
  assumption: 'assumption-violation',
};

const referenced = (text) => [
  ...[...text.matchAll(/\bEXTENDS\s+(\w+(?:\s*,\s*\w+)*)/g)].flatMap((match) => match[1].split(/\s*,\s*/)),
  ...[...text.matchAll(/\bINSTANCE\s+(\w+)/g)].map((match) => match[1]),
];

// everystate takes every module up front. Collect those the root reaches
// through EXTENDS and INSTANCE that loadModule supplies; the rest are its
// standard modules.
function collectModules(source, loadModule) {
  const root = source.match(/-{4,}\s*MODULE\s+(\w+)/)?.[1];
  if (!root) throw new Error('Model source has no MODULE header');
  const modules = { [root]: source };
  const pending = referenced(source);
  while (pending.length) {
    const name = pending.pop();
    if (Object.hasOwn(modules, name)) continue;
    const text = loadModule?.(name);
    if (typeof text !== 'string') continue;
    modules[name] = text;
    pending.push(...referenced(text));
  }
  return { root, modules };
}

// everystate's checkAsync starts a thread per call, which costs more than
// most tree checks. One worker with checkAsync's 256 MB stack serves every
// call in turn instead. It holds the process open only while a call waits.
let worker;
const waiting = new Map();
let nextId = 0;

function everystate(input) {
  if (!worker) {
    const current = new Worker(new URL('./everystate-worker.mjs', import.meta.url), { resourceLimits: { stackSizeMb: 256 } });
    worker = current;
    const settle = (error) => {
      if (worker !== current) return;
      for (const { reject } of waiting.values()) reject(error);
      waiting.clear();
      worker = undefined;
    };
    current.on('message', ({ id, out, error }) => {
      const call = waiting.get(id);
      if (!call) return;
      waiting.delete(id);
      if (!waiting.size) current.unref();
      if (error) call.resolve({ error });
      else call.resolve({ out });
    });
    current.on('error', settle);
    current.on('exit', (code) => settle(new Error(`everystate worker exited with status ${code}`)));
  }
  const id = nextId++;
  worker.ref();
  worker.postMessage({ id, input });
  return new Promise((resolve, reject) => waiting.set(id, { resolve, reject }));
}

async function checkEverystate({ source, config, loadModule }) {
  if (typeof config !== 'string') throw new Error('everystate takes the configuration as text');
  const { root, modules } = collectModules(source, loadModule);
  const { out: output, error } = await everystate({ root, modules, config });
  // A module or configuration that does not parse throws, as in tla-ts.
  if (error) throw new Error(error.kind === undefined ? error.message : `everystate ${error.kind}: ${error.message}`);
  const { result, model } = output;
  const status = statuses[result.status] ?? 'error';
  const counts = {
    generatedStates: result.generated, distinctStates: result.distinct,
    queuedStates: result.queue, depth: result.depth,
  };
  if (status === 'error') {
    return { ...failed([result.status, result.name, result.message].filter(Boolean).join(': '), result.code), ...counts };
  }
  const names = model.vars.map(({ name }) => name);
  const violation = status === 'success' ? undefined : {
    name: result.name,
    message: result.message,
    trace: (result.trace ?? []).map((step) => ({ action: step.action?.name, state: lazyState(names, step.state) })),
    loopStart: result.loopTo === undefined || result.loopTo < 0 ? undefined : result.loopTo,
  };
  return { status, violation, failure: undefined, ...counts };
}

function failed(message, code) {
  return {
    status: 'error', violation: undefined, failure: { code, message, toolMessage: message },
    generatedStates: 0, distinctStates: 0, queuedStates: 0, depth: 0,
  };
}

// everystate prints each variable as TLA+ text. Parse one on first read, so
// a value the parser does not cover fails only where it is consumed.
function lazyState(names, texts) {
  const state = {};
  names.forEach((name, index) => {
    let value;
    let parsed = false;
    Object.defineProperty(state, name, {
      enumerable: true,
      get() {
        if (!parsed) {
          value = parseValue(texts[index]);
          parsed = true;
        }
        return value;
      },
    });
  });
  return state;
}

const fn = (domain, range, functionClass) => ({ kind: 'Function', domain, range, functionClass });

// Parse TLC's printed form of a value into the shape tla-ts reports:
// integers as numbers, strings, booleans, sets as {kind: 'Set', elements},
// sequences and records as {kind: 'Function', domain, range}. Model values
// become {kind: 'ModelValue', name}.
export function parseValue(text) {
  let at = 0;
  const space = () => { while (/\s/.test(text[at] ?? '')) at++; };
  const eat = (token) => {
    space();
    if (!text.startsWith(token, at)) return false;
    at += token.length;
    return true;
  };
  const expect = (token) => {
    if (!eat(token)) throw new Error(`Cannot parse TLA+ value at ${at}: ${text}`);
  };
  const list = (close, item) => {
    const items = [];
    if (eat(close)) return items;
    do items.push(item()); while (eat(','));
    expect(close);
    return items;
  };
  const value = () => {
    space();
    if (eat('<<')) {
      const range = list('>>', primary);
      return fn(range.map((_, index) => index + 1), range, 'tuple');
    }
    if (eat('{')) return { kind: 'Set', elements: list('}', primary) };
    if (eat('[')) {
      const pairs = list(']', () => {
        const key = identifier();
        expect('|->');
        return [key, primary()];
      }).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      return fn(pairs.map(([key]) => key), pairs.map(([, item]) => item), 'record');
    }
    if (eat('(')) {
      const inner = primary();
      expect(')');
      return inner;
    }
    if (text[at] === '"') {
      let end = at + 1;
      let string = '';
      while (text[end] !== '"') {
        if (end >= text.length) throw new Error(`Unclosed string in TLA+ value: ${text}`);
        if (text[end] === '\\') end++;
        string += text[end++];
      }
      at = end + 1;
      return string;
    }
    const number = /^-?\d+/.exec(text.slice(at));
    if (number) {
      at += number[0].length;
      return Number(number[0]);
    }
    const name = identifier();
    if (name === 'TRUE') return true;
    if (name === 'FALSE') return false;
    return { kind: 'ModelValue', name };
  };
  // A function written as (k :> v @@ ...) is parenthesized; a bare one is not.
  const primary = () => {
    const start = at;
    const item = value();
    space();
    if (!text.startsWith(':>', at) || text.startsWith(':>', start)) return item;
    at = start;
    const pairs = [];
    do {
      const key = value();
      expect(':>');
      pairs.push([key, value()]);
    } while (eat('@@'));
    return fn(pairs.map(([key]) => key), pairs.map(([, entry]) => entry));
  };
  const identifier = () => {
    space();
    const match = /^[A-Za-z_][\w]*/.exec(text.slice(at));
    if (!match) throw new Error(`Cannot parse TLA+ value at ${at}: ${text}`);
    at += match[0].length;
    return match[0];
  };
  const result = primary();
  space();
  if (at !== text.length) throw new Error(`Trailing text in TLA+ value at ${at}: ${text}`);
  return result;
}
