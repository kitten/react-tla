// Load the probed production build in place of the published production one (run with NODE_ENV=production) (spike).
const Module = require('module'); const path = require('path');
const real = require.resolve('react-reconciler/cjs/react-reconciler.production.js');
const probed = path.resolve(__dirname, 'probes/reconciler.prod.probed.cjs');
const orig = Module._resolveFilename;
Module._resolveFilename = function (req, ...rest) { const r = orig.call(this, req, ...rest); return r === real ? probed : r; };
require('./trace-probes.cjs');
