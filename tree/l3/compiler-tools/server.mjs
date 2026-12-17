import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {compileHostBundle} from '../../../kit/host-replay.mjs';
import {packages} from '../compiler-lint/tool.mjs';

// Compatibility control only. Leave every compiler schema on Zod 4 and
// use the installed SDK's own Zod for the server's tool declarations.
const file = join(packages, 'react-mcp-server/dist/index.js');
const sdk = createRequire(file).resolve('@modelcontextprotocol/sdk/server/mcp.js');
const validator = createRequire(sdk).resolve('zod');
const code = readFileSync(file, 'utf8');
const entry = /(@modelcontextprotocol\/sdk\/server\/stdio\.js"\);\s*var \w+ = require\()"zod\/v4"/;
assert(entry.test(code));
compileHostBundle(file, code.replace(entry, (_, prefix) => prefix + JSON.stringify(validator)));
