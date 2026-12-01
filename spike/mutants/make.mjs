// Generates the mutated reconciler builds used by run-mutant.cjs. Mutated
// builds are derived from the installed bundle on demand and never committed
// (decision Q14). Usage: node mutants/make.mjs
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const bundle = require.resolve("react-reconciler/cjs/react-reconciler.development.js");
const src = readFileSync(bundle, "utf8");
const mutants = [
  {
    // Compiled form of tla/updateQueue.mutants.mjs mutant 1: an applied update
    // after a skipped one is not cloned into the new base queue at NoLane.
    out: "drop-rebase-clone.development.cjs",
    find: "if (0 === revertLane)\n              null !== newBaseQueueLast &&",
    replace: "if (0 === revertLane)\n              false &&",
  },
];
for (const m of mutants) {
  const n = src.split(m.find).length - 1;
  if (n !== 1) throw new Error(`${m.out}: expected 1 match, found ${n}`);
  writeFileSync(new URL(m.out, import.meta.url), src.replace(m.find, m.replace));
  console.log(`wrote mutants/${m.out}`);
}
