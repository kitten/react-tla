import assert from 'node:assert/strict';
import {compileFunction} from 'node:vm';
import {tools, load, R, compatibility, session} from './runtime.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';
const babel = tools('@babel/core');
const config = {filename:'fixture.js', configFile:false, babelrc:false};
const options = [{}, {}, {}, {compilationMode:'annotation'}, {compilationMode:'all'},
  {}, {panicThreshold:'all_errors'}, {target:'18'}, {noEmit:true}, {target:'30'}, {outputMode:'lint'}];

function run(render, inputs = [1,1,2]) {
  const publish = session();
  const values = [], reused = [];
  let last;
  function View({x}) {
    return R.createElement('row', {result: render({x})});
  }
  for (const x of inputs) {
    const {result} = publish(R.createElement(View, {x}));
    values.push(result[0]);
    if (last) reused.push(result === last);
    last = result;
  }
  publish(null);
  return {values, reused};
}

function sample(plugin, opts, step) {
  const directive = [2,8,9,11].includes(step) ? '"use memo";' : step === 3 ? '"use no memo";' : '';
  const guard = [6,7].includes(step) ? 'if (x) useState(1);' : '';
  const source = 'function Card({x}) {' + directive + guard + ' return [x+1]; }';
  const events = [];
  const logger = {logEvent(file, event) { events.push(event.kind); }};
  let code, outcome = 'rendered';
  try {
    code = babel.transformSync(source, {...config, plugins:[[plugin, {...opts, logger}]]}).code;
  } catch (error) {
    if (/Hooks must always be called/.test(String(error))) outcome = 'hooks';
    else {
      assert.match(String(error), /Not a valid target/);
      outcome = 'target';
    }
  }
  assert(events.length <= 1);
  const event = events[0] ?? 'none';
  let emitted = 'none', size = 0;
  if (!code) return {step, event, emitted, size, outcome, values:[], reused:[], falsy:[]};
  const cjs = babel.transformSync(code, {...config, plugins:[tools('@babel/plugin-transform-modules-commonjs')]}).code;
  let calls = 0;
  function useState(initial) {
    calls++;
    return R.useState(initial);
  }
  const render = compileFunction(cjs + '\nreturn Card;', ['require','useState'])(name => {
    assert(['react/compiler-runtime','react-compiler-runtime'].includes(name));
    emitted = name === 'react/compiler-runtime' ? 'native' : 'compat';
    size = Number(/_c\((\d+)\)/.exec(code)[1]);
    return emitted === 'native' ? load(name) : compatibility();
  }, useState);
  // Use a fresh root so the truthy sequence keeps its original Hook order.
  const falsy = [];
  if (step === 6) {
    const {values} = run(render, [0, false]);
    falsy.push(...values, calls);
  }
  return {step, event, emitted, size, outcome, falsy, ...run(render)};
}

function checkPlugin(rust) {
  const name = 'babel-plugin-react-compiler' + (rust ? '-rust' : '');
  const plugin = tools(name).default;
  let binding = 'js';
  if (rust) {
    const native = tools('./packages/' + name + '/native');
    assert.throws(() => native.compile('{','{}','{}'), /Failed to parse AST JSON/);
    binding = 'parse-error';
  }
  return [{state:{rust,dev:process.env.NODE_ENV === 'development',step:0,binding}}, ...options.map((opts,i) => ({state:sample(plugin,opts,i+1)}))];
}
const traces = [checkPlugin(false),checkPlugin(true)];
const rejects = structuredClone(traces);
rejects[0][6].state.event = 'none';
rejects[1][9].state.reused[0] = true;
const calledOnFalse = structuredClone(traces[0]);
calledOnFalse[6].state.falsy[2] = 1;
checkObservations('l0/compiler-tools/PluginEntry', traces, {rejects: [...rejects, calledOnFalse]});
console.log(JSON.stringify(traces));
