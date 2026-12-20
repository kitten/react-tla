import assert from 'node:assert/strict';
import Module from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { classHost } from '../../../harness/adapter/class-host.mjs';

const checkout = new URL('../../../', import.meta.url);
const pin = 'bd1b10d8245dafb4aa78bd459ea546464fd0faa0';
const read = path => readFileSync(new URL(path, checkout), 'utf8').trim();

export function loadHost(source, profile, fail) {
  const cache = Module._cache;
  const hook = globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__;
  const env = process.env.NODE_ENV;
  try {
    Module._cache = Object.create(null);
    process.env.NODE_ENV = 'development';
    if (source === 'main') {
      assert.equal(read('react.sha'), pin);
      assert.equal(read('.react/built.sha'), pin);
      const head = execFileSync('git', ['rev-parse', 'HEAD'], {
        cwd: fileURLToPath(new URL('.react/source/', checkout)), encoding: 'utf8',
      });
      assert.equal(head.trim(), pin);
      globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
        supportsFiber: true,
        inject(internals) {
          assert.equal(typeof internals.injectProfilingHooks, 'function');
          internals.injectProfilingHooks(profile);
          return 1;
        },
        onCommitFiberRoot() {},
      };
    } else {
      delete globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__;
    }
    const build = classHost({ source, mode: 'development', hostMode: 'mutation', instrumentMain: false }, fail);
    if (source === 'main') build.reconciler.injectIntoDevTools();
    return build;
  } finally {
    Module._cache = cache;
    if (hook === undefined) delete globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__;
    else globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__ = hook;
    if (env === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = env;
  }
}
