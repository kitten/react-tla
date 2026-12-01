import { createInterface } from 'node:readline';
import { flushEventLogger } from '2g';
import { loadReact } from './load-react.mjs';
import { makeHost } from './host.mjs';
import { observe } from './observation.mjs';

const [source, mode, hostMode] = process.argv.slice(2);
if (!['main', 'release'].includes(source) ||
    !['development', 'production'].includes(mode) ||
    !['mutation', 'persistence'].includes(hostMode) || process.env.NODE_ENV !== mode) {
  throw new Error('Invalid adapter build or host mode');
}
const emit = observe(source);
const reply = (message) => process.stdout.write(JSON.stringify(message) + '\n');
const raise = (error) => { throw error; };
let host, build, mounted;

for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  const request = JSON.parse(line);
  switch (request.op) {
    case 'hello': {
      if (build || request.protocol !== 1) throw new Error('Invalid handshake');
      build = loadReact(source, mode, (react, constants) => {
        host = makeHost(react, constants, emit, hostMode);
        return host.config;
      });
      if (source === 'main') build.reconciler.injectIntoDevTools();
      reply({ op: 'ready', protocol: 1, source, mode, hostMode, version: build.react.version });
      break;
    }
    case 'mount': {
      if (!build || mounted || request.fixture !== 'empty') throw new Error('Invalid mount');
      const { react, reconciler, constants } = build;
      const root = reconciler.createContainer(
        host.container, constants.ConcurrentRoot, null, false, null, '', raise, raise, raise, () => {}, null,
      );
      reconciler.updateContainer(react.createElement(react.Fragment), root, null, null);
      mounted = true;
      reply({ op: 'mounted' });
      break;
    }
    case 'flush': {
      if (!mounted) throw new Error('Mount before flushing');
      host.drainMicrotasks();
      build.scheduler.unstable_flushAllWithoutAsserting();
      host.drainMicrotasks();
      await flushEventLogger();
      reply({ op: 'idle', childCount: host.container.children.length });
      break;
    }
    default:
      throw new Error(`Unknown adapter operation: ${request.op}`);
  }
}
