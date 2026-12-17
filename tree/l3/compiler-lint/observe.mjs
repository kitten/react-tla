import {createRequire} from 'node:module';
import {join} from 'node:path';
import {profile, tool, packages} from './tool.mjs';

const {render, observe, finish} = profile('l3/compiler-lint/CompilerLint');
const {Linter} = createRequire(join(packages, 'eslint-plugin-react-compiler/package.json'))('eslint');
const linter = new Linter();
for (const [name, plugin] of [
  ['react-compiler', await tool('eslint-plugin-react-compiler')],
  ['react-hooks', (await tool('eslint-plugin-react-hooks')).default],
]) {
  for (const [key, rule] of Object.entries(plugin.rules)) linter.defineRule(name + '/' + key, rule);
  const config = {parserOptions: {ecmaVersion: 2022, sourceType: 'module', ecmaFeatures: {jsx: true}},
    rules: plugin.configs.recommended.rules};
  const rows = {};
  for (const [kind, body] of Object.entries({
    branch: 'if (x) React.useState(1); return <span>{x}</span>;',
    deps: 'React.useEffect(() => console.log(x), []); return <span>{x}</span>;',
    clock: 'const now = Date.now(); return <span>{now > 0 ? x : 0}</span>;',
    clean: 'React.useState(1); React.useEffect(() => console.log(x), [x]); return <span>{x}</span>;',
  })) {
    const code = 'export default function App({x}) { ' + body + ' }';
    rows[kind] = linter.verify(code, config, 'App.jsx').map(m => [m.ruleId, m.severity, m.column]);
    const html = render(code, {x: 7});
    if (html !== '<span>7</span>') throw Error(html);
    rows.html = html;
  }
  observe(name, rows, {clock: []});
}
finish();
