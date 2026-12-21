import {compileText} from './responses.mjs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {setTimeout as pause} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {assertPinnedReactHead} from '../../../src/models/replay/check-observations.mjs';
import {packages, profile} from '../compiler-lint/tool.mjs';

assertPinnedReactHead();
const {observe, render, finish} = profile('l3/compiler-tools/CompilerTools');
const server = fileURLToPath(new URL('./server.mjs', import.meta.url));
const app = 'export default function App({x}) { return <span>{x}</span>; }';

async function lenses() {
  const lsp = createRequire(join(packages, 'react-forgive/server/package.json'))('vscode-jsonrpc/node');
  const child = spawn(process.execPath, [join(packages, 'react-forgive/dist/server.js'), '--stdio'], {stdio: ['pipe', 'pipe', 'inherit']});
  const rpc = lsp.createMessageConnection(new lsp.StreamMessageReader(child.stdout),
    new lsp.StreamMessageWriter(child.stdin));
  let compiled;
  rpc.onNotification('window/logMessage', ({message}) => {
    if (message.includes('react/compiler-runtime')) compiled = message;
  });
  rpc.listen();
  try {
    const {capabilities} = await rpc.sendRequest('initialize', {processId: process.pid, rootUri: null, capabilities: {}});
    await rpc.sendNotification('initialized', {});
    const uri = 'file:///App.jsx';
    const request = () => rpc.sendRequest('textDocument/codeLens', {textDocument: {uri}});
    await rpc.sendNotification('textDocument/didOpen', {
      textDocument: {uri, languageId: 'javascriptreact', version: 1, text: app},
    });
    let lens;
    for (let i = 0; i < 150; i++) {
      lens = (await request())?.[0];
      if (lens?.command) break;
      await pause(20);
    }
    assert(lens?.command);
    const resolved = await rpc.sendRequest('codeLens/resolve', lens);
    assert.deepEqual(lens, resolved);
    const html = render(compiled, {x: 7});
    await rpc.sendNotification('workspace/didChangeWatchedFiles', {changes: [{uri, type: 2}]});
    const cleared = await request();
    assert.equal(capabilities.textDocumentSync, 1);
    assert(capabilities.codeLensProvider.resolveProvider);
    observe('lenses', {start: lens.range.start, point: lens.range.start.line === lens.range.end.line &&
      lens.range.start.character === lens.range.end.character, title: lens.command.title,
      command: lens.command.command, cleared: cleared === null, html}, {cleared: false});
  } finally {
    rpc.dispose();
    child.kill();
  }
}

async function compile(aligned) {
  const load = createRequire(join(packages, 'react-mcp-server/package.json'));
  const {Client} = load('@modelcontextprotocol/sdk/client/index.js');
  const {StdioClientTransport} = load('@modelcontextprotocol/sdk/client/stdio.js');
  const client = new Client({name: 'react-tla', version: '0'});
  const transport = new StdioClientTransport({
    command: process.execPath, stderr: 'ignore',
    args: [aligned ? server : join(packages, 'react-mcp-server/dist/index.js')],
    env: {NODE_ENV: process.env.NODE_ENV},
  });
  try {
    await client.connect(transport);
    const {tools} = await client.listTools();
    assert(tools.some(tool => tool.name === 'compile'));
    const call = text => client.callTool({name: 'compile', arguments: {text}});
    if (!aligned) {
      const failure = await call(app).then(() => null, error => error);
      assert.match(failure.message, /keyValidator\._parse/);
      observe('locked', {listed: tools.some(t => t.name === 'compile'), code: String(failure.code)}, {code: '0'});
      return;
    }
    const good = await call(app);
    const bad = await call('export default function App({x}) { if (x) React.useState(0); return <b>{x}</b>; }');
    const parse = await call('function Break(');
    const compiled = compileText(good, false);
    const diagnostic = compileText(bad, false);
    assert.match(compiled, /react\/compiler-runtime/);
    assert.match(compileText(parse, true), /^Error: SyntaxError/);
    observe('aligned', {html: render(compiled, {x: 7}),
      bailout: diagnostic.startsWith('React Compiler bailed out:') && diagnostic.includes('Hooks must always'),
      syntaxError: parse.isError}, {bailout: false});
  } finally {
    await client.close();
  }
}
await lenses();
await compile(false);
await compile(true);
finish();
