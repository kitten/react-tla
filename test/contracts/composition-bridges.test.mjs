import { spawnSync } from 'node:child_process';
import { lstatSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { withScratch } from '../../kit/host-replay.mjs';
import { checkModule } from '../../src/checker/checker.mjs';
import { moduleImports, moduleIndex, moduleLibraries, read } from '../../src/checker/specs.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const tree = join(root, 'tree');

const bridges = [
  {
    name: 'ActivityReconcilerComposition',
    tla: 'l2/reconciler/ActivityReconcilerComposition.tla',
    cfgs: [
      ['l2/reconciler/ActivityReconcilerComposition.cfg', 1393, 957],
      ['l2/reconciler/ActivityReconcilerComposition.alt.cfg', 6375, 4017],
    ],
    imports: ['ActivityContract', 'RenderCommitContract', 'ReconcilerContract'],
    anchor: '0022#b7',
    sampleProp: 'tree/l2/reconciler/ActivityReconcilerComposition.tla#ActivityContractAgrees',
  },
  {
    name: 'ErrorBoundariesReconcilerComposition',
    tla: 'l2/reconciler/ErrorBoundariesReconcilerComposition.tla',
    cfgs: [
      ['l2/reconciler/ErrorBoundariesReconcilerComposition.cfg', 10801, 6589],
      ['l2/reconciler/ErrorBoundariesReconcilerComposition.alt.cfg', 121237, 67213],
    ],
    imports: ['ErrorBoundariesContract', 'RenderCommitContract', 'ReconcilerContract'],
    anchor: '0023#b6',
    sampleProp: 'tree/l2/reconciler/ErrorBoundariesReconcilerComposition.tla#ErrorBoundaryContractAgrees',
  },
  {
    name: 'StrictModeReconcilerComposition',
    tla: 'l2/reconciler/StrictModeReconcilerComposition.tla',
    cfgs: [
      ['l2/reconciler/StrictModeReconcilerComposition.cfg', 248, 183],
      ['l2/reconciler/StrictModeReconcilerComposition.alt.cfg', 11160, 7672],
    ],
    imports: ['StrictModeContract', 'RenderCommitContract', 'ReconcilerContract'],
    anchor: '0024#b4',
    sampleProp: 'tree/l2/reconciler/StrictModeReconcilerComposition.tla#StrictModeContractAgrees',
  },
  {
    name: 'RootScheduleWorkLoopComposition',
    tla: 'l1/lanes-scheduler-work-loop/RootScheduleWorkLoopComposition.tla',
    cfgs: [
      ['l1/lanes-scheduler-work-loop/RootScheduleWorkLoopComposition.cfg', 3559, 2534],
      ['l1/lanes-scheduler-work-loop/RootScheduleWorkLoopComposition.alt.cfg', 6660, 3596],
    ],
    imports: [
      'RootScheduleContract',
      'LaneSelection',
      'SchedulerContract',
      'ConcurrentUpdatesContract',
      'StarvationBoundary',
      'StarvationContract',
      'ReconcilerContract',
    ],
    anchor: '0013#b9',
    sampleProp: 'tree/l1/lanes-scheduler-work-loop/RootScheduleWorkLoopComposition.tla#SyncPreemptsInFlightYield',
  },
  {
    name: 'HostConfigContract',
    tla: 'l3/host-config/HostConfigContract.tla',
    cfgs: [
      ['l3/host-config/HostConfigContract.cfg', 246, 110],
      ['l3/host-config/HostConfigContract.alt.cfg', 1097, 419],
    ],
    imports: [],
    anchor: '0070#b4',
    sampleProp: 'tree/l3/host-config/HostConfigContract.tla#CapabilityBoundary',
  },
  {
    name: 'ReconcilerHostBridge',
    tla: 'l3/host-config/ReconcilerHostBridge.tla',
    cfgs: [
      ['l3/host-config/ReconcilerHostBridge.cfg', 321, 269],
      ['l3/host-config/ReconcilerHostBridge.alt.cfg', 843, 641],
    ],
    imports: [
      'ReconcilerContract',
      'RenderCommitContract',
      'HostConfigContract',
      'NoopContract',
      'TestHostContract',
      'DOMHostContract',
      'FabricSurfaceContract',
    ],
    anchor: '0070#b5',
    sampleProp: 'tree/l3/host-config/ReconcilerHostBridge.tla#WindowAligned',
  },
  {
    name: 'FlightSuspenseBridge',
    tla: 'l4/flight-client/FlightSuspenseBridge.tla',
    cfgs: [
      ['l4/flight-client/FlightSuspenseBridge.cfg', 322, 195],
      ['l4/flight-client/FlightSuspenseBridge.alt.cfg', 2979, 1365],
    ],
    imports: [
      'FlightClientContract',
      'SuspenseContract',
      'SuspenseTransitionsContract',
      'ErrorBoundariesContract',
    ],
    anchor: '0092#b6',
    sampleProp: 'tree/l4/flight-client/FlightSuspenseBridge.tla#NoRevealWithoutFulfilledRow',
  },
];

describe('upward compositions and bridges', () => {
  test('new modules use library resolution with no symlinks and link the expected contracts', () => {
    const index = moduleIndex(tree);
    for (const item of bridges) {
      const file = join(tree, item.tla);
      expect(lstatSync(file).isSymbolicLink(), item.tla).toBe(false);
      const imported = moduleImports(read(file));
      for (const dep of item.imports) {
        expect(imported, `${item.name} should import ${dep}`).toContain(dep);
      }
      const files = [];
      const libs = moduleLibraries(tree, index, file, files);
      if (item.imports.length > 0) expect(libs.length).toBeGreaterThan(0);
      expect(files.map(f => lstatSync(f).isSymbolicLink())).not.toContain(true);
    }
  });

  test('new composition and bridge profiles exhaust with expected state counts', () => {
    const index = moduleIndex(tree);
    for (const item of bridges) {
      const file = join(tree, item.tla);
      const libs = moduleLibraries(tree, index, file);
      for (const [relCfg, generated, distinct] of item.cfgs) {
        const cfg = join(tree, relCfg);
        const result = checkModule(file, cfg, root, 1, libs);
        expect(result.status, `${relCfg}\n${result.output}`).toBe(0);
        expect(result.output).toContain('No error has been found');
        expect(result.output).toMatch(
          new RegExp(`^${generated} states generated, ${distinct} distinct states found, 0 states left on queue\\.$`, 'm'),
        );
      }
    }
  }, 60_000);

  // A yielded transition, another transition and default work can leave
  // both classes queued on the successor callback. Exercise all third offers.
  test.each([
    ['RootScheduleWorkLoopComposition.cfg', 94830, 61950],
    ['RootScheduleWorkLoopComposition.alt.cfg', 241793, 116968],
  ])('checks three offers through layout with %s', (profile, generated, distinct) => {
    const node = join(tree, 'l1/lanes-scheduler-work-loop');
    const file = join(node, 'RootScheduleWorkLoopComposition.tla');
    const libs = moduleLibraries(tree, moduleIndex(tree), file);
    const result = withScratch('root-schedule-', dir => {
      const cfg = join(dir, profile);
      writeFileSync(cfg, read(join(node, profile)).replace('MaxOffers = 2', 'MaxOffers = 3'));
      return checkModule(file, cfg, dir, 1, libs);
    });
    expect(result.status, result.output).toBe(0);
    expect(result.output).toContain(`${generated} states generated, ${distinct} distinct states found, 0 states left on queue.`);
  }, 60_000);

  test.each(bridges)('pnpm check explain resolves the LLP anchor and property for $name', item => {
    for (const key of [item.anchor, item.sampleProp]) {
      const result = spawnSync(process.execPath, [join(root, 'scripts/check/run.mjs'), 'explain', key], {
        cwd: root,
        encoding: 'utf8',
      });
      expect(result.status, `${key}: ${result.stderr}`).toBe(0);
      expect(result.stdout).not.toContain('Unknown proof');
      expect(result.stdout).toContain(item.name);
    }
  }, 30_000);
});
