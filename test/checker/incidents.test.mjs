import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { gradeIncident, replayLadder, reproduceIncident } from '../../src/models/catalogue.mjs';
import { root } from '../../src/models/assets.mjs';

test('each incident names its source and separates the recorded result from a paired control', () => {
  const rows = replayLadder();
  const index = readFileSync(join(root, 'llp/0003-sources-and-rulings.explainer.md'), 'utf8');
  const bugs = index.split('### REACT-BUG\n')[1].split('\n### ')[0];
  const ids = [...bugs.matchAll(/\[(R-\d+)\]/g)].map(match => match[1]);
  expect(rows.map(row => row.id).sort()).toEqual([...new Set([...ids, '0130#b8', '0138#b6'])].sort());
  for (const { id, evidence, runner, capture, release, main } of rows) {
    expect(existsSync(join(root, evidence.split('#')[0])), id).toBe(true);
    expect(existsSync(join(root, runner)), id).toBe(true);
    expect(main.command, id).toContain('pnpm');
    if (release) expect(release.command, id).toContain('pnpm');
    expect(capture.observed).not.toEqual(capture.control);
    expect(gradeIncident(id, capture)).toMatchObject({ matched: true, origin: 'offline' });
    expect(gradeIncident(id, { ...capture, observed: capture.control }).matched).toBe(false);
    expect(gradeIncident(id, { ...capture, control: [] }).matched).toBe(false);
  }
  expect(() => gradeIncident('constructor')).toThrow('Unknown incident');
});

test('installed incident commands use the public API and declare their inputs', () => {
  const cases = replayLadder();
  for (const entry of cases) {
    for (const route of [entry.release, entry.main].filter(Boolean)) {
      if (route.installed) {
        expect(route.command).toContain("from 'react-tla/models'");
        expect(route.command).toContain("reproduceIncident('" + entry.id + "'");
        expect(route.command).toContain("mode:'" + entry.mode + "'");
        expect(route.command).not.toMatch(/vitest|pnpm flight/);
      } else expect(route.availability).toBe('source checkout only');
    }
  }
  const wire = cases.find(row => row.id === 'R-092');
  expect(wire.release.dependencies).toEqual({react:'19.3.1','react-dom':'19.3.1','react-server-dom-webpack':'19.3.1'});
  expect(wire.main.installed).toBe(false);
  expect(cases.find(row => row.id === 'R-158').reports.every(r => r.availability === 'source checkout only')).toBe(true);
});

test('six queue report fingerprints retain the distinct build, mode and host rows', () => {
  const { reports } = replayLadder().find(row => row.id === 'R-158');
  expect(reports).toHaveLength(6);
  for (const { path, sha256, rows } of reports) {
    const bytes = readFileSync(join(root, path));
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(sha256);
    const selected = JSON.parse(bytes).checks.filter(row => row.id.startsWith('update-queue/generated/'));
    expect(selected).toMatchObject(rows);
    expect(rows).toHaveLength(2);
  }
});

test('missing dependencies and unavailable source routes cannot receive replay credit', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'react-tla-missing-'));
  try {
    await expect(reproduceIncident('R-100', { manifest: join(dir, 'package.json') })).rejects.toThrow(/requires .*@19\.3\.1/);
    await expect(reproduceIncident('R-039')).rejects.toThrow('prepared checkout');
    await expect(reproduceIncident('R-096', { mode: 'development' })).rejects.toThrow('production mode');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the wire replay needs only the three advertised application packages', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'react-tla-wire-'));
  try {
    const modules = join(dir, 'node_modules');
    mkdirSync(modules);
    for (const name of ['react', 'react-dom', 'react-server-dom-webpack']) {
      symlinkSync(join(root, 'harness/node_modules', name), join(modules, name), 'junction');
    }
    const result = await reproduceIncident('R-092', {manifest:join(dir, 'package.json')});
    expect(result).toMatchObject({origin:'fresh', matched:true, source:'release', mode:'production'});
  } finally {
    rmSync(dir, {recursive:true, force:true});
  }
});

test('external pinned artifacts need no second pin file in the application', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'react-tla-wire-'));
  try {
    const artifacts = join(dir, '.react');
    symlinkSync(join(root, '.react'), artifacts, 'junction');
    expect(existsSync(join(dir, 'react.sha'))).toBe(false);
    const result = await reproduceIncident('R-100', {source:'main', artifacts});
    expect(result).toMatchObject({origin:'fresh', matched:true, source:'main', mode:'production'});
  } finally {
    rmSync(dir, {recursive:true, force:true});
  }
});

test('symlinked isolated peers reproduce R-100 with the adjacent cuts and copied byte', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'react-tla-peer-'));
  try {
    symlinkSync(join(root, 'harness'), join(dir, 'consumer'), 'junction');
    const result = await reproduceIncident('R-100', { manifest: join(dir, 'consumer/package.json') });
    expect(result).toMatchObject({
      origin: 'fresh', matched: true, source: 'release',
      observed: { cut: 30, retained: [], detached: true },
      control: [{ cut: 29, retained: [65] }, { cut: 31, retained: [65] }, { cut: 30, copy: true, retained: [65] }],
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 15000);
