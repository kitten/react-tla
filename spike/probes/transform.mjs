// Spike: name-based probe injection into a built react-reconciler bundle
// (published release or a build of a pinned main SHA). Each probe adds one
// call `globalThis.__rtlaProbe?.(event, {args})` as the first statement of the
// named function. A required probe whose function is missing (renamed or
// inlined by the build) fails the transform, so drift is loud.
// Usage: node probes/transform.mjs <in.js> <out.cjs>
import { readFileSync, writeFileSync } from "node:fs";
const [input, output] = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(new URL("./manifest.json", import.meta.url)));
let src = readFileSync(input, "utf8");
const report = [];
for (const p of manifest) {
  const head = new RegExp(`function ${p.fn}\\(([^)]*)\\)\\s*\\{`);
  const m = head.exec(src);
  if (!m) { report.push(`${p.fn}: MISSING${p.optional ? " (optional)" : ""}`); if (!p.optional) process.exitCode = 1; continue; }
  const params = m[1].split(",").map((s) => s.trim()).filter(Boolean);
  const missing = p.args.filter((a) => !params.includes(a));
  if (missing.length) { report.push(`${p.fn}: params changed, missing ${missing}`); process.exitCode = 1; continue; }
  const call = `globalThis.__rtlaProbe && globalThis.__rtlaProbe(${JSON.stringify(p.event)}, {${p.args.join(", ")}});`;
  src = src.slice(0, m.index + m[0].length) + call + src.slice(m.index + m[0].length);
  report.push(`${p.fn}: ok`);
}
writeFileSync(output, src);
console.error(report.join("\n"));
