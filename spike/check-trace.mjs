// Stand-in for the TLA+ trace check: reads a harness trace (NDJSON) of the
// rebase scenario and asks, for each commit, whether SOME lane set R the
// renderer could have rendered makes the screen equal the reference of
// tla/updateQueue.ts. Lanes are hidden from a black-box harness, so the check
// is existential, like graphql-tla accepting any allowed response.
import { readFileSync } from "node:fs";
const updates = [ // the scenario in trace-rebase.cjs, insertion order
  { id: "A", lane: "sync" }, { id: "B", lane: "transition" },
  { id: "C", lane: "sync" }, { id: "D", lane: "transition" } ];
const plans = [["sync"], ["transition"], ["sync", "transition"]];
const lines = readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => JSON.parse(l));
let enqueued = false, shown = new Set(), ok = true;
for (const e of lines) {
  if (e.ev === "step" && e.label === "enqueue") enqueued = true;
  if (e.ev !== "commit-end" || !enqueued) continue;
  const screen = JSON.parse(e.screen)[0];
  const match = plans.find((R) => updates.filter((u) => shown.has(u.id) || R.includes(u.lane)).map((u) => u.id).join("") === screen);
  if (!match) { ok = false; console.log(`commit "${screen}": no lane set allows it`); continue; }
  console.log(`commit "${screen}": allowed with R=${match.join("+")}`);
  for (const u of updates) if (match.includes(u.lane)) shown.add(u.id);
}
const all = updates.map((u) => u.id).join("");
const last = JSON.parse(lines.filter((e) => e.ev === "commit-end").at(-1).screen)[0];
if (last !== all) { ok = false; console.log(`final screen "${last}" is not "${all}" (convergence)`); }
console.log(ok ? "PASS" : "FAIL"); process.exitCode = ok ? 0 : 1;
