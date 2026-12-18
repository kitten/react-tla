# The JavaScript compiler still emits a cache with noEmit enabled

Local draft for [R-348](../../llp/0440-plugin-entry.explainer.md#r-348). Unfiled.

At `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`, after building the
compiler workspace, run this in the repository root.

```sh
pnpm exec node <<'JS'
const load = require('node:module').createRequire(process.cwd() + '/.react/source/compiler/package.json');
for (const options of [{noEmit:true}, {outputMode:'lint'}]) {
  console.log(load('@babel/core').transformSync('function Card({x}) {"use memo";return [x+1]}', {
    configFile:false, babelrc:false, filename:'case.js',
    plugins:[[load('babel-plugin-react-compiler').default,options]],
  }).code);
}
JS
```

Both options should suppress code generation per Entrypoint/Options.ts.
The first output imports c and uses memo slots. The second has no import.
Entrypoint/Program.ts computes a local output mode but later tests
programContext.opts.outputMode when deciding whether to insert the result.
