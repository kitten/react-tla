import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

test('an extracted source archive uses public citations unless explicitly opted in', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const cwd = mkdtempSync(join(tmpdir(), 'react-tla-archive-'));
  try {
    execFileSync('git', ['archive', '--output', join(cwd, 'source.tar'), 'HEAD'], { cwd: root });
    execFileSync('tar', ['-xf', 'source.tar'], { cwd });
    symlinkSync(join(root, 'node_modules'), join(cwd, 'node_modules'), 'dir');
    const probe = `
      import { readFileSync } from 'node:fs';
      import { evaluateGate } from './kit/reporting/allowed.mjs';
      import { pinnedFlightFindings } from './kit/reporting/flight-wire-findings.mjs';
      import { reportDrift } from './kit/reporting/report-files.mjs';
      const sha = readFileSync('react.sha', 'utf8').trim();
      const variant = { source: 'main', mode: 'production', hostMode: 'mutation' };
      const checks = pinnedFlightFindings(variant, sha).slice(0, 2);
      const report = JSON.parse(readFileSync('conformance/reports/grey-box-' + sha.slice(0, 12) + '-production.json'));
      report.checks = checks;
      const result = await evaluateGate(checks, { reports: [report], variants: [variant] });
      const drift = await reportDrift([report], [variant], checks.map(c => c.id));
      console.log(JSON.stringify({ ...result, drift, citations: checks.map(c => c.ruling) }));
    `;
    for (const optIn of [false, true]) {
      const env = { ...process.env };
      if (optIn) env.REACT_TLA_PRIVATE_CITATIONS = '1';
      else delete env.REACT_TLA_PRIVATE_CITATIONS;
      const output = execFileSync(process.execPath, ['--input-type=module', '-e', probe], { cwd, env });
      expect(JSON.parse(output)).toEqual({
        unexpected: [], unused: [], drift: [],
        citations: optIn ? ['Q64', 'Q65'] : ['0130#b8', '0138#b6'],
      });
    }
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
});
