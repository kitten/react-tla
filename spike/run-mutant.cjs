// Load a mutated copy of react-reconciler's dev build in place of the real one,
// then run a scenario. Usage: node run-mutant.cjs <mutant-file> <scenario.cjs>
const Module = require('module'); const path = require('path');
const real = require.resolve('react-reconciler/cjs/react-reconciler.development.js');
const mutant = path.resolve(process.argv[2]);
const orig = Module._resolveFilename;
Module._resolveFilename = function (req, ...rest) { const r = orig.call(this, req, ...rest); return r === real ? mutant : r; };
require(path.resolve(process.argv[3]));
