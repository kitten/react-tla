import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { deriveTraceTypes } from '../harness/trace/trace-types.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
  adapterSpawnTarget, areaWireMap, parseNdjsonEvent, protocolSchema, releaseWireLeaves, validateReadyShape,
  sequentialQueueAdapterPath,
} from './adapter-protocol.mjs';
import { adapterLeaves } from './replay/leaves.mjs';
import { adapterAreas, gradeFixture } from './reporting/report.mjs';
import { releaseAdapterLeaves, run } from './replay/run.mjs';
import { runCli } from '../src/cli/react-tla.mjs';
import { proofLookup } from '../src/reference/lookup/explain.mjs';
import { fixtures as queueFixtures } from '../tree/l0/update-queue/drive.mjs';

const binPath = fileURLToPath(new URL('../src/cli/react-tla.mjs', import.meta.url));
const variant = { source: 'release', mode: 'production', hostMode: 'mutation' };

test('custom queue adapters cannot reinterpret malformed commands as valid appends', async () => {
  const url = pathToFileURL(sequentialQueueAdapterPath);
  const expectedVersion = 'sequential-1';
  const update = { op: 'update', priority: 'sync', id: 1 };
  const fixture = { id: 'rebase', sourceTag: 'DERIVED', expected: ['', '1'], steps: [update, { op: 'drain' }] };
  const grade = step => gradeFixture(variant, { ...fixture, steps: [step, { op: 'drain' }] }, true, url, expectedVersion);
  expect((await grade(update))[0].status).toBe('PASS');
  for (const id of [undefined, null, '', 1, 'empty']) {
    const [result] = await gradeFixture(variant, { ...fixture, id }, true, url, expectedVersion);
    expect(result).toMatchObject({ status: 'FAIL', finding: 'Invalid queue fixture mount' });
  }
  await expect(run({ ...variant, expectedVersion, fixture, cases: [] }, url))
    .rejects.toThrow('Invalid queue fixture mount');
  for (const change of [{ kind: 'other' }, { kind: null }, { priority: 'low' }, { group: 'other' }, { extra: true }]) {
    const step = { ...update, ...change };
    expect((await grade(step))[0]).toMatchObject({ status: 'FAIL', finding: 'Invalid queue step' });
    await expect(run({ ...variant, expectedVersion, cases: [{ steps: [step], position: null }] }, url))
      .rejects.toThrow('Invalid queue step');
  }
  for (const position of [undefined, -1, 10, 0.5]) {
    await expect(run({ ...variant, expectedVersion, cases: [{ steps: [update], position }] }, url))
      .rejects.toThrow('Invalid queue case or transition counter position');
  }
});

async function withTempDir(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'rtla-boundary-'));
  try {
    return await fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// A pure POSIX /bin/sh executable speaking the language-neutral NDJSON protocol
// with zero Node.js or 2g dependency.
function writeShellAdapter(dir, name, {
  version = '19.3.1',
  declareNdjson = true,
  badSeq = false,
  emitInternal = false,
} = {}) {
  const file = join(dir, name);
  const readyExtra = declareNdjson ? ',"events":"ndjson"' : '';
  const commitEvent = emitInternal ? 'react:commit' : 'host:commit-start';
  const secondSeq = badSeq ? 5 : 1;
  const script = `#!/bin/sh
set -eu
SOURCE="$1"
MODE="$2"
HOST_MODE="$3"
SEQ=0
MOUNTED=""
emit() {
  if [ -n "$2" ]; then
    printf '{"op":"event","event":"%s","seq":%d,"fields":{%s}}\\n' "$1" "$SEQ" "$2"
  else
    printf '{"op":"event","event":"%s","seq":%d}\\n' "$1" "$SEQ"
  fi
  SEQ=$((SEQ + 1))
}
while IFS= read -r line; do
  case "$line" in
    *'"op":"hello"'*)
      printf '{"op":"ready","protocol":1,"source":"%s","mode":"%s","hostMode":"%s","version":"%s"%s}\\n' "$SOURCE" "$MODE" "$HOST_MODE" "${version}" '${readyExtra}'
      ;;
    *'"op":"mount","fixture":"empty"'*)
      MOUNTED="empty"
      printf '{"op":"mounted"}\\n'
      ;;
    *'"op":"flush"'*)
      printf '{"op":"event","event":"${commitEvent}","seq":0}\\n'
      printf '{"op":"event","event":"host:commit-phase","seq":${secondSeq},"fields":{"phase":"prepare"}}\\n'
      printf '{"op":"event","event":"host:commit-phase","seq":2,"fields":{"phase":"reset"}}\\n'
      printf '{"op":"event","event":"host:commit-end","seq":3,"fields":{"childCount":0}}\\n'
      printf '{"op":"idle","childCount":0}\\n'
      ;;
    *'"op":"mount","fixture":"rebase"'*)
      MOUNTED="rebase"
      printf '{"op":"mounted"}\\n'
      ;;
    *'"op":"drain"'*)
      if [ "$MOUNTED" = "rebase" ]; then
        if [ "$SEQ" -eq 0 ]; then
          emit "host:queue-run" ""
          emit "host:queue-publication" '"value":""'
          emit "host:queue-drain" '"value":""'
        else
          emit "host:queue-run" ""
          emit "host:queue-publication" '"value":"13"'
          emit "host:queue-publication" '"value":"1234"'
          emit "host:queue-drain" '"value":"1234"'
        fi
      fi
      printf '{"op":"stepped"}\\n'
      ;;
    *'"op":"update","id":1'*)
      emit "host:queue-request" '"id":1,"label":1,"priority":"sync","kind":"append"'
      printf '{"op":"stepped"}\\n'
      ;;
    *'"op":"update","id":2'*)
      emit "host:queue-request" '"id":2,"label":2,"priority":"transition","kind":"append"'
      printf '{"op":"stepped"}\\n'
      ;;
    *'"op":"update","id":3'*)
      emit "host:queue-request" '"id":3,"label":3,"priority":"sync","kind":"append"'
      printf '{"op":"stepped"}\\n'
      ;;
    *'"op":"update","id":4'*)
      emit "host:queue-request" '"id":4,"label":4,"priority":"transition","kind":"append"'
      printf '{"op":"stepped"}\\n'
      ;;
    *'"op":"leaf-mount","leaf":"external-store"'*)
      MOUNTED="external-store"
      printf '{"op":"mounted"}\\n'
      ;;
    *'"op":"leaf-step"'*)
      emit "host:external-store" '"op":"read","reader":0,"version":0,"value":0'
      printf '{"op":"stepped"}\\n'
      ;;
    *)
      echo "unexpected request: $line" >&2
      exit 2
      ;;
  esac
done
`;
  writeFileSync(file, script, 'utf8');
  chmodSync(file, 0o755);
  return file;
}

describe('NDJSON adapter protocol schema and mapping', () => {
  test('schema names the 20 wire leaf values, 21 leaf names, and 23 areas with external-stores mapped to external-store', () => {
    expect(protocolSchema['x-counts']).toEqual({ wireLeaves: 20, leafNames: 21, areas: 23 });
    expect(releaseWireLeaves).toEqual([...releaseAdapterLeaves]);
    expect(releaseWireLeaves).toHaveLength(20);
    expect(releaseWireLeaves).not.toContain('lanes');

    expect(protocolSchema.$defs.leafName.enum).toEqual([...adapterLeaves]);
    expect(protocolSchema.$defs.leafName.enum).toHaveLength(21);
    expect(protocolSchema.$defs.leafName.enum).not.toContain('lanes');

    expect(protocolSchema.$defs.area.enum).toEqual([...adapterAreas]);
    expect(protocolSchema.$defs.area.enum).toHaveLength(23);
    expect(protocolSchema['x-excluded-leaves']).toEqual(['lanes']);

    expect(Object.keys(areaWireMap)).toEqual([...adapterAreas]);
    expect(areaWireMap['empty-root']).toEqual({ route: 'empty-root', wireLeaf: null });
    expect(areaWireMap['update-queue']).toEqual({ route: 'update-queue', wireLeaf: null });
    expect(areaWireMap['external-stores']).toEqual({ route: 'leaf', wireLeaf: 'external-store' });
    for (const leaf of releaseWireLeaves) {
      expect(areaWireMap[leaf]).toEqual({ route: 'leaf', wireLeaf: leaf });
    }
  });
});

describe('language-neutral NDJSON adapter execution and version match rule', () => {
  test('runs a non-Node POSIX sh executable adapter for empty-root, update-queue rebase, and external-store', async () => {
    await withTempDir(async (dir) => {
      const adapterFile = writeShellAdapter(dir, 'adapter.sh');
      const url = pathToFileURL(adapterFile);

      const empty = await run(variant, url);
      expect(empty).toEqual({
        version: '19.3.1',
        trace: [
          { event: 'host:commit-start', seq: 0 },
          { event: 'host:commit-phase', seq: 1, phase: 'prepare' },
          { event: 'host:commit-phase', seq: 2, phase: 'reset' },
          { event: 'host:commit-end', seq: 3, childCount: 0 },
        ],
      });

      const rebase = queueFixtures.find(f => f.id === 'rebase');
      const [row] = await gradeFixture(variant, rebase, true, url);
      expect(row.status).toBe('PASS');
      expect(row.version).toBe('19.3.1');
      expect(row.publications).toEqual(['', '13', '1234']);

      const ext = await run({ ...variant, leaf: 'external-store', fixture: { steps: [{ op: 'mount' }] } }, url);
      expect(ext.version).toBe('19.3.1');
      expect(ext.trace).toEqual([{ event: 'host:external-store', seq: 0, op: 'read', reader: 0, version: 0, value: 0 }]);
    });
  });

  test('a valid queue trace must arrive in the replies to the corresponding commands', async () => {
    await withTempDir(async dir => {
      const fixture = queueFixtures.find(f => f.id === 'render-adjustment');
      const work = value => [['run'], ['publication', { value }], ['drain', { value }]];
      const adjusted = work('1');
      adjusted.splice(1, 0, ['adjustment', { id: 1, label: 1 }]);
      const request = [['request', { id: 2, label: 2, priority: 'sync', kind: 'append' }]];
      const replies = [[], work(''), [], adjusted, request, work('12')];
      const assess = async windows => {
        const file = join(dir, 'windows.mjs');
        writeFileSync(file, `
          import { createInterface } from 'node:readline';
          const [source, mode, hostMode] = process.argv.slice(2);
          const windows = ${JSON.stringify(windows)};
          const send = value => console.log(JSON.stringify(value));
          let seq = 0;
          for await (const line of createInterface({ input: process.stdin })) {
            const { op } = JSON.parse(line);
            if (op === 'hello') {
              send({ op: 'ready', protocol: 1, source, mode, hostMode, version: '19.3.1', events: 'ndjson' });
              continue;
            }
            for (const [name, fields] of windows.shift()) {
              send({ op: 'event', event: 'host:queue-' + name, seq: seq++, fields });
            }
            send({ op: op === 'mount' ? 'mounted' : 'stepped' });
          }
        `);
        return (await gradeFixture(variant, fixture, true, pathToFileURL(file)))[0];
      };
      expect((await assess(replies)).status).toBe('PASS');
      for (const index of [1, 3, 5]) {
        const missingRun = replies.with(index, replies[index].slice(1));
        expect(await assess(missingRun)).toMatchObject({
          status: 'FAIL', finding: expect.stringContaining('Unexpected queue observations for drain reply'),
        });
      }
      for (const windows of [
        [replies.flat(), [], [], [], [], []],
        [[], work(''), [], [...adjusted, ...request], [], work('12')],
        [[], work(''), [], adjusted, [], [...request, ...work('12')]],
        [[], [...work(''), ...adjusted], [], [], request, work('12')],
      ]) {
        expect(windows.flat()).toEqual(replies.flat());
        expect(await assess(windows)).toMatchObject({
          status: 'FAIL', finding: expect.stringContaining('Unexpected queue observations'),
        });
      }
    });
  });

  test('keeps the exact React version match rule and --adapter-version / expectedVersion', async () => {
    await withTempDir(async (dir) => {
      const customFile = writeShellAdapter(dir, 'custom.sh', { version: '19.4.0' });
      const url = pathToFileURL(customFile);

      // Different React version without expectedVersion is rejected.
      await expect(run(variant, url)).rejects.toThrow('Adapter handshake did not identify the requested build');

      // Mismatched expectedVersion is rejected.
      await expect(run({ ...variant, expectedVersion: '19.3.1' }, url))
        .rejects.toThrow('Adapter handshake did not identify the requested build');

      // Matching expectedVersion is accepted and preserves the reported version.
      const ok = await run({ ...variant, expectedVersion: '19.4.0' }, url);
      expect(ok.version).toBe('19.4.0');

      const rebase = queueFixtures.find(f => f.id === 'rebase');
      const [mismatchRow] = await gradeFixture(variant, rebase, true, url);
      expect(mismatchRow.status).toBe('FAIL');
      const [matchRow] = await gradeFixture(variant, rebase, true, url, '19.4.0');
      expect(matchRow.status).toBe('PASS');
      expect(matchRow.version).toBe('19.4.0');
    });
  });

  test('rejects react:* events, non-contiguous seq, undeclared events, mixed channels, non-executable files, and lanes', async () => {
    await withTempDir(async (dir) => {
      const internalUrl = pathToFileURL(writeShellAdapter(dir, 'internal.sh', { emitInternal: true }));
      await expect(run(variant, internalUrl)).rejects.toThrow('Unexpected internal events in release trace');

      const badSeqUrl = pathToFileURL(writeShellAdapter(dir, 'badseq.sh', { badSeq: true }));
      await expect(run(variant, badSeqUrl)).rejects.toThrow('Invalid trace sequence');

      const undeclaredUrl = pathToFileURL(writeShellAdapter(dir, 'undeclared.sh', { declareNdjson: false }));
      await expect(run(variant, undeclaredUrl)).rejects.toThrow('Expected idle');

      const nonExec = join(dir, 'not-exec.sh');
      writeFileSync(nonExec, '#!/bin/sh\nexit 0\n');
      chmodSync(nonExec, 0o644);
      await expect(run(variant, pathToFileURL(nonExec)))
        .rejects.toThrow('Local adapter must be a .mjs/.cjs/.js module or an executable file');
      expect(() => adapterSpawnTarget(dir))
        .toThrow('Local adapter must be a .mjs/.cjs/.js module or an executable file');

      const readyBase = { op: 'ready', protocol: 1, source: 'release', mode: 'production', hostMode: 'mutation', version: '19.3.1' };
      expect(validateReadyShape({ ...readyBase, events: 'ndjson' }, false)).toBeNull();
      expect(validateReadyShape({ ...readyBase, events: 'other' }, true)).toBeNull();
      expect(validateReadyShape({ ...readyBase, events: 'ndjson' }, true)).toEqual({ ndjson: true });

      expect(() => parseNdjsonEvent({ op: 'event', event: 'host:x', seq: 0, extra: 1 }, 0))
        .toThrow('Invalid adapter observation');
      expect(() => parseNdjsonEvent({ op: 'event', event: 'host:x', seq: 0, fields: { event: 'host:y' } }, 0))
        .toThrow('Invalid adapter observation');
      expect(() => parseNdjsonEvent({ op: 'event', event: 'host:x', seq: 0, fields: { seq: 1 } }, 0))
        .toThrow('Invalid adapter observation');
      expect(() => parseNdjsonEvent({ op: 'event', event: 'host:x', seq: 0, fields: [] }, 0))
        .toThrow('Invalid adapter observation');

      const goodUrl = pathToFileURL(writeShellAdapter(dir, 'good.sh'));
      await expect(run({ ...variant, leaf: 'lanes', fixture: { steps: [] } }, goodUrl))
        .rejects.toThrow('Local adapter does not support leaf: lanes');

      // A JS adapter that declares events:"ndjson" AND emits via 2g must be rejected.
      const mixed = join(dir, 'mixed.mjs');
      const twoG = import.meta.resolve('2g');
      writeFileSync(mixed, `
        import { createInterface } from 'node:readline';
        import { events, installEventLogger, flushEventLogger } from ${JSON.stringify(twoG)};
        installEventLogger();
        const log = events('host');
        const [source, mode, hostMode] = process.argv.slice(2);
        const send = m => process.stdout.write(JSON.stringify(m) + '\\n');
        for await (const line of createInterface({ input: process.stdin })) {
          const req = JSON.parse(line);
          if (req.op === 'hello') send({ op: 'ready', protocol: 1, source, mode, hostMode, version: '19.3.1', events: 'ndjson' });
          else if (req.op === 'mount') send({ op: 'mounted' });
          else if (req.op === 'flush') {
            log('commit-start', { seq: 0 });
            await flushEventLogger();
            send({ op: 'event', event: 'host:commit-start', seq: 0 });
            send({ op: 'event', event: 'host:commit-phase', seq: 1, fields: { phase: 'prepare' } });
            send({ op: 'event', event: 'host:commit-phase', seq: 2, fields: { phase: 'reset' } });
            send({ op: 'event', event: 'host:commit-end', seq: 3, fields: { childCount: 0 } });
            send({ op: 'idle', childCount: 0 });
          }
        }
      `);
      await expect(run(variant, pathToFileURL(mixed)))
        .rejects.toThrow('Adapter cannot mix ndjson and 2g event channels');
    });
  });
});

describe('react-tla CLI binary', () => {
  test('explain gives installed users a follow-up lookup and identifies workspace replays', () => {
    const result = spawnSync(binPath, ['explain', 'G61'], { encoding: 'utf8' });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('Browse  react-tla explain coverage/devtools');
    expect(result.stdout).toContain('Replay  Source checkout only · node scripts/check/run.mjs devtools-backend');
    expect(result.stdout).toContain('Replay  Source checkout only · node scripts/check/run.mjs devtools-socket');
  });

  test.each([
    ['useState', 'API  useState'],
    ['R-001', 'Ruling  R-001'],
    ['UpdateQueueContract#Publish', 'Operator  UpdateQueueContract#Publish'],
  ])('explains %s through the installed command', (key, expected) => {
    const result = spawnSync(binPath, ['explain', key], { encoding: 'utf8' });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain(expected);
  }, 20_000);

  test('supports --help, explain, check --list, and rejects unknown commands', () => {
    const help = spawnSync(binPath, ['--help'], { encoding: 'utf8' });
    expect(help.status, help.stderr).toBe(0);
    expect(help.stdout).toContain('react-tla conformance');
    expect(help.stdout).toContain('react-tla explain <key>');
    expect(help.stdout).toContain('bounded TLA+ models');
    expect(help.stdout).toContain('./node_modules/.bin/react-tla');
    expect(help.stdout).not.toMatch(/pnpx|\.tgz/);
    expect(help.stdout).not.toContain('pnpm check');
    expect(help.stdout).toContain('react-tla check');

    const checkHelp = spawnSync(binPath, ['check', '--help'], { encoding: 'utf8' });
    expect(checkHelp.status, checkHelp.stderr).toBe(0);
    const explainHelp = spawnSync(binPath, ['explain', '--help'], { encoding: 'utf8' });
    expect(explainHelp.status, explainHelp.stderr).toBe(0);
    expect(explainHelp.stdout).toContain('API name');
    for (const page of [help, explainHelp]) {
      expect(page.stdout).toContain('react-tla find [query] [--area <id>] [--json]');
      expect(page.stdout).toContain('react-tla explain <key> --walk [--reverse] [--json]');
    }
    const cliExplainSpec = explainHelp.stdout.match(/react-tla explain (<[^>]+>)/)?.[1];
    expect(cliExplainSpec).toBe(
      '<NNNN#bN|Module#Property|path/Module.tla#Property|Module#Operator|PublicModule|Flight-case-ID|conformance-check-ID|API|R-NNN|rulings|category|coverage|coverage/group|GNN|package>',
    );
    expect(checkHelp.stdout).toContain('react-tla explain <key>');
    expect(checkHelp.stdout).not.toContain('pnpm check');

    const explain = spawnSync(binPath, ['explain', '0010#b9'], { encoding: 'utf8' });
    expect(explain.status, explain.stderr).toBe(0);
    expect(explain.stdout).toContain('LLP 0010#b9');

    const extraArg = spawnSync(binPath, ['explain', '--api', 'useState'], { encoding: 'utf8' });
    expect(extraArg.status).toBe(1);
    expect(extraArg.stdout).toBe('');
    expect(extraArg.stderr).toBe('explain takes exactly one proof key.\n');

    const list = spawnSync(binPath, ['check', '--list'], { encoding: 'utf8' });
    expect(list.status, list.stderr).toBe(0);
    expect(list.stdout).toContain('UpdateQueueClassSelectionCheck');
    for (const name of ['UpdateQueuePublishAnyCheck', 'UpdateQueueReserveAnyCheck']) {
      expect(list.stdout).toContain(name + '.cfg');
      expect(list.stdout).toContain(name + '.alt.cfg');
    }

    const bad = spawnSync(binPath, ['bogus'], { encoding: 'utf8' });
    expect(bad.status).toBe(1);
    expect(bad.stderr).toContain('Unknown react-tla command: bogus');

    const confHelp = spawnSync(binPath, ['conformance', '--help'], { encoding: 'utf8' });
    expect(confHelp.status, confHelp.stderr).toBe(0);
    expect(confHelp.stdout).toContain('--projection drained');
    expect(confHelp.stdout).toContain('--adapter-version');

    const badFlag = spawnSync(binPath, ['conformance', '--unknown-flag'], { encoding: 'utf8' });
    expect(badFlag.status).toBe(1);
    expect(badFlag.stdout).toBe('');
    expect(badFlag.stderr).toContain("Unknown option '--unknown-flag'");
    expect(badFlag.stderr).not.toContain('    at ');

    const missingAdapter = spawnSync(binPath, ['conformance', '--adapter', './missing-adapter.sh'], { encoding: 'utf8' });
    expect(missingAdapter.status).toBe(1);
    expect(missingAdapter.stdout).toBe('');
    expect(missingAdapter.stderr).toBe('Local adapter not found: ./missing-adapter.sh\n');
  }, 20_000);

  test('resolves --timings-json relative to caller cwd and derives TraceTypes matching generated output', async () => {
    await withTempDir((dir) => {
      const timings = spawnSync(
        binPath,
        ['check', '--only', 'l5/library-contracts/SelectorStore.alt.cfg', '--timings-json', './timings.json'],
        { cwd: dir, encoding: 'utf8' },
      );
      expect(timings.status, timings.stderr).toBe(0);
      expect(existsSync(join(dir, 'timings.json'))).toBe(true);
      const parsed = JSON.parse(readFileSync(join(dir, 'timings.json'), 'utf8'));
      expect(Array.isArray(parsed.cases ?? parsed.items ?? parsed)).toBe(true);
    });

    const derived = deriveTraceTypes();
    expect(derived.tla).toContain('---- MODULE TraceTypes ----');
    expect(derived.json['host:queue-publication']).toEqual({ seq: 'number', value: 'string' });
    const genTla = fileURLToPath(new URL('../harness/trace/generated/TraceTypes.tla', import.meta.url));
    const genJson = fileURLToPath(new URL('../harness/trace/generated/TraceTypes.json', import.meta.url));
    if (existsSync(genTla) && existsSync(genJson)) {
      expect(derived.tla).toBe(readFileSync(genTla, 'utf8'));
      expect(derived.json).toEqual(JSON.parse(readFileSync(genJson, 'utf8')));
    }
  }, 20_000);

  test('prints a single-line error with no stack trace when react-tla explain hits an ambiguous key', async () => {
    const cataloguePath = fileURLToPath(new URL('../public/contract-catalogue.json', import.meta.url));
    const baseCatalogue = JSON.parse(readFileSync(cataloguePath, 'utf8'));
    const collidingCatalogue = {
      ...baseCatalogue,
      contracts: baseCatalogue.contracts.map(entry =>
        entry.module === 'ExternalStoreContract'
          ? { ...entry, callableRelations: [...entry.callableRelations, 'PublicRead'] }
          : entry,
      ),
    };
    const stdout = [];
    const stderr = [];
    const code = await runCli(['explain', 'ExternalStoreContract#PublicRead'], {
      stdout: line => stdout.push(line),
      stderr: line => stderr.push(line),
      proofLookup: () => proofLookup({ catalogue: collidingCatalogue }),
    });
    expect(code).toBe(1);
    expect(stdout).toEqual([]);
    expect(stderr).toEqual(['Ambiguous proof key: ExternalStoreContract#PublicRead (matches property, operator)']);
    expect(stderr[0]).not.toContain('\n');
    expect(stderr[0]).not.toContain('    at ');
  });

  test('runs conformance with a relative non-Node NDJSON adapter, respects --adapter-version, and rejects lanes', async () => {
    await withTempDir((dir) => {
      writeShellAdapter(dir, 'my-adapter.sh');
      const ok = spawnSync(
        binPath,
        ['conformance', '--adapter', './my-adapter.sh', '--leaf', 'empty-root', '--report', './out.json'],
        { cwd: dir, encoding: 'utf8' },
      );
      expect(ok.status, ok.stderr).toBe(0);
      const summary = JSON.parse(ok.stdout);
      expect(summary).toMatchObject({ checks: 1, passed: 1, failed: 0, clean: true });
      const saved = JSON.parse(readFileSync(join(dir, 'out.json'), 'utf8'));
      expect(saved.reports[0].checks[0]).toMatchObject({
        id: 'empty-root/release/development/mutation',
        status: 'PASS',
        version: '19.3.1',
      });

      writeShellAdapter(dir, 'v1940.sh', { version: '19.4.0' });
      const mismatch = spawnSync(
        binPath,
        ['conformance', '--adapter', './v1940.sh', '--leaf', 'empty-root'],
        { cwd: dir, encoding: 'utf8' },
      );
      expect(mismatch.status).toBe(1);
      const mismatchReport = JSON.parse(mismatch.stdout);
      expect(mismatchReport.reports[0].checks[0].status).toBe('FAIL');

      const matched = spawnSync(
        binPath,
        ['conformance', '--adapter', './v1940.sh', '--adapter-version', '19.4.0', '--leaf', 'empty-root'],
        { cwd: dir, encoding: 'utf8' },
      );
      expect(matched.status, matched.stderr).toBe(0);
      const matchedReport = JSON.parse(matched.stdout);
      expect(matchedReport.reports[0].checks[0]).toMatchObject({ status: 'PASS', version: '19.4.0' });

      const lanes = spawnSync(
        binPath,
        ['conformance', '--adapter', './my-adapter.sh', '--leaf', 'lanes'],
        { cwd: dir, encoding: 'utf8' },
      );
      expect(lanes.status).toBe(1);
      expect(lanes.stderr).toContain('Local adapter does not support leaf: lanes');
    });
  });
});

test.each([
  ['every frame', 24, 11, 13],
  ['drained', 23, 22, 1],
])('grades the sequential queue example by %s', async (projection, checks, passed, failed) => {
  await withTempDir(dir => {
    const extra = projection === 'drained' ? ['--projection', 'drained'] : [];
    const result = spawnSync(binPath, [
      'conformance', '--adapter', sequentialQueueAdapterPath, '--adapter-version', 'sequential-1',
      '--leaf', 'update-queue', '--strict', '--mode', 'production', '--host', 'mutation',
      ...extra, '--report', 'report.json',
    ], { cwd: dir, encoding: 'utf8' });
    expect(result.status, result.stderr).toBe(1);
    expect(JSON.parse(result.stdout)).toMatchObject({ checks, passed, failed, unexpectedFails: failed });
    const [report] = JSON.parse(readFileSync(join(dir, 'report.json'))).reports;
    expect(result.stderr).toContain("FAIL  update-queue/discard-render-adjustment/release/production/mutation · LLP 0010 · react-tla explain '0010#b4'");
    expect(report.checks.find(c => c.id.startsWith('update-queue/discard-render-adjustment/')).proof)
      .toEqual({ llp: '0010', key: '0010#b4' });
    expect(report.checks.find(c => c.id.startsWith('update-queue/rebase/'))).toMatchObject({
      version: 'sequential-1', publications: ['', '1234'], status: extra.length ? 'PASS' : 'FAIL',
    });
    expect(report.checks.find(c => c.id.startsWith('update-queue/discard-render-adjustment/')))
      .toMatchObject({ status: 'FAIL', expectedDrained: '1', observedDrained: '12' });
  });
}, 30_000);

test('a sequential yield without work misses the four inherited adjustments', async () => {
  await withTempDir(dir => {
    const adapter = join(dir, 'no-work.mjs');
    const source = readFileSync(sequentialQueueAdapterPath, 'utf8');
    writeFileSync(adapter, source.replace("case 'yield':", "case 'yield': emit('run'); emit('yield'); break;"));
    const result = spawnSync(binPath, [
      'conformance', '--adapter', adapter, '--adapter-version', 'sequential-1',
      '--leaf', 'update-queue', '--strict', '--mode', 'production', '--host', 'mutation',
      '--projection', 'drained', '--report', 'report.json',
    ], { cwd: dir, encoding: 'utf8' });
    expect(result.status, result.stderr).toBe(1);
    expect(JSON.parse(result.stdout)).toMatchObject({ checks: 23, passed: 19, failed: 4 });
    const [report] = JSON.parse(readFileSync(join(dir, 'report.json'))).reports;
    const failures = report.checks.filter(c => c.status === 'FAIL');
    expect(failures.map(c => [c.id.split('/')[1], c.expectedDrained, c.observedDrained])).toEqual([
      ['eager-after-yield', '12', '21'],
      ['eager-after-discard', '12', '2'],
      ['eager-with-base-identity', '23', '32'],
      ['separate-deferred-classes', '123', '231'],
    ]);
  });
}, 30_000);
